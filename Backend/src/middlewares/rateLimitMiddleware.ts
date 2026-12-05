import rateLimit, { type Options } from 'express-rate-limit';
import RedisClient from '../providers/redis.js';

const redis = RedisClient.getInstance();

function createLimiter(options: Partial<Options>) {
  const store = redis.createStore('rate-limit');

  return rateLimit({
    ...options,
    store,
  });
}

export default class RedisRateLimiter {
  private static authLimiter = createLimiter({
    windowMs: 15 * 60 * 1000,
    limit: 100,
    standardHeaders: true,
    legacyHeaders: false,
  });

  private static uploadLimiter = createLimiter({
    windowMs: 60 * 60 * 1000,
    limit: 10,
    standardHeaders: true,
    legacyHeaders: false,
  });

  private static commentLimiter = createLimiter({
    windowMs: 60 * 1000,
    limit: 5,
    standardHeaders: true,
    legacyHeaders: false,
  });

  getAuthLimiter() {
    return RedisRateLimiter.authLimiter;
  }

  getUploadLimiter() {
    return RedisRateLimiter.uploadLimiter;
  }

  getCommentLimiter() {
    return RedisRateLimiter.commentLimiter;
  }
}