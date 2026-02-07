import Redis from 'ioredis';
import { config } from '../config/index.js';

class RedisClient {
  private static instance: Redis | null = null;

  static getInstance(): Redis {
    if (!RedisClient.instance) {
      RedisClient.instance = new Redis(config.redis.url, {
        maxRetriesPerRequest: 3,
        retryStrategy(times) {
          const delay = Math.min(times * 50, 2000);
          return delay;
        },
      });

      RedisClient.instance.on('connect', () => {
        console.log('Redis connected');
      });

      RedisClient.instance.on('error', (err) => {
        console.error('Redis error:', err);
      });
    }
    return RedisClient.instance;
  }

  static async disconnect(): Promise<void> {
    if (RedisClient.instance) {
      await RedisClient.instance.quit();
      RedisClient.instance = null;
    }
  }
}

export const redis = RedisClient.getInstance();

// Token 黑名单操作
export const tokenBlacklist = {
  async add(token: string, expiresInSeconds: number): Promise<void> {
    await redis.setex(`blacklist:${token}`, expiresInSeconds, '1');
  },

  async isBlacklisted(token: string): Promise<boolean> {
    const result = await redis.get(`blacklist:${token}`);
    return result === '1';
  },
};

// 缓存操作
export const cache = {
  async get<T>(key: string): Promise<T | null> {
    const data = await redis.get(key);
    if (!data) return null;
    return JSON.parse(data) as T;
  },

  async set(key: string, value: unknown, expiresInSeconds?: number): Promise<void> {
    const data = JSON.stringify(value);
    if (expiresInSeconds) {
      await redis.setex(key, expiresInSeconds, data);
    } else {
      await redis.set(key, data);
    }
  },

  async del(key: string): Promise<void> {
    await redis.del(key);
  },

  async delPattern(pattern: string): Promise<void> {
    const keys = await redis.keys(pattern);
    if (keys.length > 0) {
      await redis.del(...keys);
    }
  },
};
