import { createClient, RedisClientType } from 'redis';
import RedisStore from 'rate-limit-redis';
import logger from '../config/logger.js';

export default class RedisClient {
  private static instance: RedisClient;
  public readonly client: RedisClientType;

  private constructor() {
    const redisUrl = this.buildRedisUrl();

    this.client = createClient({
      url: redisUrl,
    });

    this.registerEvents();
  }

  /**
   * @description singleton instance
   */
  static getInstance() {
    if (!RedisClient.instance) {
      RedisClient.instance = new RedisClient();
    }

    return RedisClient.instance;
  }

  /**
   * @description connect to Redis
   */
  async connect() {
    if (this.client.isOpen) {
      return;
    }

    try {
      await this.client.connect();
      logger.info('[Redis] Connected');
    } catch (err) {
      logger.error({ err }, '[Redis] Connection failed');
      throw err;
    }
  }

  /**
   * @description disconnect Redis
   */
  async disconnect() {
    if (!this.client.isOpen) {
      return;
    }

    await this.client.quit();
    logger.info('[Redis] Disconnected');
  }

  /**
   * @description create a RedisStore for express-rate-limit
   */
  createStore(prefix: string) {
    const sendCommand = async (...args: unknown[]) => {
      if (!this.client.isOpen) {
        await this.connect().catch(() => undefined);
      }

      if (!this.client.isOpen) {
        throw new Error('Redis is unavailable');
      }

      const result = await this.client.sendCommand(args as [string, ...string[]]);
      return result as never;
    };

    return new RedisStore({
      sendCommand,
      prefix: `${prefix}:`,
    });
  }

  /**
   * @description set string value
   */
  public async set(key: string, value: string, ttlSeconds?: number): Promise<void> {
    if (ttlSeconds) {
      await this.client.set(key, value, {
        EX: ttlSeconds,
      });
    } else {
      await this.client.set(key, value);
    }
  }

  /**
   * @description get string value
   */
  public async get(key: string): Promise<string | null> {
    return await this.client.get(key);
  }

  /**
   * @description set JSON object
   */
  async setJson<T>(key: string, value: T, ttlSeconds?: number) {
    await this.set(key, JSON.stringify(value), ttlSeconds);
  }

  /**
   * @description get JSON object
   */
  async getJson<T>(key: string) {
    const value = await this.get(key);

    if (!value) {
      return null;
    }

    return JSON.parse(value) as T;
  }

  /**
   * @description build Redis URL
   */
  private buildRedisUrl() {
    const url = process.env.REDIS_URL;

    if (!url) {
      throw new Error('REDIS_URL environment variable is missing.');
    }

    return url.startsWith('redis://') || url.startsWith('rediss://')
      ? url
      : `redis://${url}`;
  }

  /**
   * @description register Redis events
   */
  private registerEvents() {
    this.client.on('connect', () => {
      logger.info('[Redis] connecting...');
    });

    this.client.on('ready', () => {
      logger.info('[Redis] ready');
    });

    this.client.on('reconnecting', () => {
      logger.warn('[Redis] reconnecting...');
    });

    this.client.on('error', (err) => {
      logger.error({ err }, '[Redis] error');
    });

    this.client.on('end', () => {
      logger.warn('[Redis] connection closed');
    });
  }
}