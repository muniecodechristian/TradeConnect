import rateLimit from 'express-rate-limit';
import { RedisStore } from 'rate-limit-redis';
import { redisClient } from '../services/cache/redisClient';
import { logger } from './logger';

/**
 * Factory creating a Redis-backed rate limiter store with graceful in-memory fallback.
 */
function createStore(prefix: string) {
  const client = redisClient;
  if (!client) {
    logger.warn(`[RATE_LIMIT] Redis is disabled for prefix "${prefix}". Using memory store.`);
    return undefined;
  }

  try {
    return new RedisStore({
      sendCommand: (...args: string[]) => client.call(args[0], ...args.slice(1)) as Promise<any>,
      prefix: `rl:${prefix}:`,
    });
  } catch (err) {
    logger.warn(`[RATE_LIMIT] Could not initialize Redis store for prefix "${prefix}". Using memory store:`, err);
    return undefined;
  }
}

export const apiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 300, // max 300 requests per window
  standardHeaders: true,
  legacyHeaders: false,
  store: createStore('api'),
  message: {
    error: 'Too Many Requests',
    message: 'Too many requests from this IP, please try again after 15 minutes.',
  },
  passOnStoreError: true, // If Redis blips, do not block users
});

export const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 30, // max 30 login/register attempts per window
  standardHeaders: true,
  legacyHeaders: false,
  store: createStore('auth'),
  message: {
    error: 'Too Many Requests',
    message: 'Too many authentication attempts, please try again later.',
  },
  passOnStoreError: true,
});
