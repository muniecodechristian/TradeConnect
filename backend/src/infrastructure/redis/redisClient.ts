import Redis, { RedisOptions } from 'ioredis';
import { env } from '../../config/env';
import { logger } from '../web/middlewares/logger';

class RedisManager {
  private static instance: RedisManager;
  private client: Redis | null = null;
  private isConnected = false;
  private readonly disabled: boolean;

  private constructor() {
    this.disabled = !env.redisEnabled || !env.redisUrl;
  }

  public static getInstance(): RedisManager {
    if (!RedisManager.instance) {
      RedisManager.instance = new RedisManager();
    }
    return RedisManager.instance;
  }

  public getClient(): Redis | null {
    if (this.disabled) return null;
    if (!this.client) {
      this.initClient();
    }
    return this.client;
  }

  public isReady(): boolean {
    return !this.disabled && this.isConnected && this.client?.status === 'ready';
  }

  private initClient(): void {
    if (this.disabled) {
      logger.warn('[REDIS] Redis is disabled. Falling back to in-memory mode.');
      return;
    }

    const options: RedisOptions = {
      lazyConnect: false,
      enableOfflineQueue: false,
      maxRetriesPerRequest: 2,
      retryStrategy: (times: number) => {
        if (times > 5) {
          logger.warn(`[REDIS] Maximum connection attempts (${times}) reached. Operating in offline/degraded mode.`);
          return null; // Stop retrying so process does not hang
        }
        const delay = Math.min(times * 200, 2000);
        logger.warn(`[REDIS] Connection attempt ${times} failed. Retrying in ${delay}ms...`);
        return delay;
      },
      reconnectOnError: (err) => {
        const targetError = 'READONLY';
        if (err.message.includes(targetError)) {
          return true; // Reconnect when receiving READONLY error (failover)
        }
        return false;
      },
    };

    try {
      this.client = new Redis(env.redisUrl, options);

      this.client.on('connect', () => {
        logger.info('[REDIS] Socket connected successfully to ' + env.redisUrl.replace(/:\/\/.*@/, '://***@'));
      });

      this.client.on('ready', () => {
        this.isConnected = true;
        logger.info('[REDIS] Ready to accept commands.');
      });

      this.client.on('error', (err: Error) => {
        this.isConnected = false;
        logger.warn(`[REDIS] Error encountered: ${err.message}`);
      });

      this.client.on('close', () => {
        this.isConnected = false;
        logger.warn('[REDIS] Connection closed.');
      });

      this.client.on('reconnecting', (time: number) => {
        logger.info(`[REDIS] Reconnecting in ${time}ms...`);
      });
    } catch (err) {
      logger.error('[REDIS:INIT_ERROR] Failed to instantiate Redis client:', err);
    }
  }

  public async ping(): Promise<boolean> {
    if (!this.client) return false;
    try {
      const pong = await this.client.ping();
      return pong === 'PONG';
    } catch {
      return false;
    }
  }

  public async shutdown(): Promise<void> {
    if (this.client) {
      try {
        await this.client.quit();
        logger.info('[REDIS] Gracefully disconnected.');
      } catch (err) {
        logger.warn('[REDIS] Forcing disconnect after error:', err);
        this.client.disconnect();
      }
    }
  }
}

export const redisManager = RedisManager.getInstance();
export const redisClient = redisManager.getClient();
