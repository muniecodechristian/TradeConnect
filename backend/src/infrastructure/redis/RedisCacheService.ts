import { redisClient, redisManager } from './redisClient';
import { logger } from '../web/middlewares/logger';
import { retryWithLog } from '../../utils/retryWithLog';

export class RedisCacheService {
  private readonly defaultTtlSeconds: number;

  constructor(defaultTtlSeconds = 300) {
    this.defaultTtlSeconds = defaultTtlSeconds;
  }

  public isAvailable(): boolean {
    return redisManager.isReady();
  }

  /**
   * Retrieve a parsed JSON item from Redis cache.
   */
  public async get<T>(key: string): Promise<T | null> {
    if (!this.isAvailable() || !redisClient) return null;

    try {
      const data = await redisClient.get(key);
      if (!data) return null;
      return JSON.parse(data) as T;
    } catch (err) {
      logger.warn(`[CACHE:GET_ERROR] Failed to read key "${key}":`, err);
      return null;
    }
  }

  /**
   * Store a serializable value in Redis cache with TTL in seconds.
   */
  public async set(key: string, value: unknown, ttlSeconds?: number): Promise<void> {
    if (!this.isAvailable() || !redisClient) return;

    const ttl = ttlSeconds ?? this.defaultTtlSeconds;
    try {
      const serialized = JSON.stringify(value);
      if (ttl > 0) {
        await redisClient.set(key, serialized, 'EX', ttl);
      } else {
        await redisClient.set(key, serialized);
      }
    } catch (err) {
      logger.warn(`[CACHE:SET_ERROR] Failed to write key "${key}":`, err);
    }
  }

  /**
   * Senior Cache-Aside pattern: returns cached item or executes fetcher, caches it, and returns it.
   */
  public async getOrSet<T>(
    key: string,
    fetcher: () => Promise<T>,
    ttlSeconds?: number,
  ): Promise<T> {
    const cached = await this.get<T>(key);
    if (cached !== null) {
      return cached;
    }

    // Fetch fresh data with retry logic
    const fresh = await retryWithLog(fetcher, {
      taskName: `CacheMiss:${key}`,
      maxAttempts: 2,
      context: { cacheKey: key },
    });

    if (fresh !== undefined && fresh !== null) {
      await this.set(key, fresh, ttlSeconds);
    }

    return fresh;
  }

  /**
   * Delete an item by exact key.
   */
  public async del(key: string): Promise<void> {
    if (!this.isAvailable() || !redisClient) return;

    try {
      await redisClient.del(key);
    } catch (err) {
      logger.warn(`[CACHE:DEL_ERROR] Failed to delete key "${key}":`, err);
    }
  }

  /**
   * Invalidate multiple keys matching a pattern (e.g. "candles:EURUSD:*").
   */
  public async delPattern(pattern: string): Promise<number> {
    if (!this.isAvailable() || !redisClient) return 0;

    try {
      let cursor = '0';
      let totalDeleted = 0;

      do {
        const [nextCursor, keys] = await redisClient.scan(cursor, 'MATCH', pattern, 'COUNT', 100);
        cursor = nextCursor;

        if (keys.length > 0) {
          const deleted = await redisClient.del(...keys);
          totalDeleted += deleted;
        }
      } while (cursor !== '0');

      return totalDeleted;
    } catch (err) {
      logger.warn(`[CACHE:DEL_PATTERN_ERROR] Failed pattern "${pattern}":`, err);
      return 0;
    }
  }

  /**
   * Atomic SET NX EX - Ideal for distributed locks and webhook nonce deduplication.
   * Returns true if the key was set (i.e. did not previously exist), false otherwise.
   */
  public async setIfNotExists(key: string, value: string, ttlSeconds: number): Promise<boolean> {
    if (!this.isAvailable() || !redisClient) {
      return true; // Fallback gracefully if Redis is not configured or down
    }

    try {
      const result = await redisClient.set(key, value, 'EX', ttlSeconds, 'NX');
      return result === 'OK';
    } catch (err) {
      logger.warn(`[CACHE:SET_NX_ERROR] Failed atomic SETNX on "${key}":`, err);
      return true; // Fallback
    }
  }
}

export const redisCacheService = new RedisCacheService();

