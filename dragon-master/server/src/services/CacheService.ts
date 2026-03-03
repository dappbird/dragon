import redis from '../config/redis';

export class CacheService {
  private static readonly DEFAULT_TTL = 3600; // 1 hour in seconds
  private static readonly USER_PREFIX = 'user:';
  private static readonly DRAGON_PREFIX = 'dragon:';
  private static readonly SESSION_PREFIX = 'session:';

  // Generic cache operations
  static async get<T>(key: string): Promise<T | null> {
    try {
      const data = await redis.get(key);
      if (!data) return null;
      return JSON.parse(data) as T;
    } catch (error) {
      console.error('Cache get error:', error);
      return null;
    }
  }

  static async set(key: string, value: any, ttl: number = this.DEFAULT_TTL): Promise<boolean> {
    try {
      await redis.setex(key, ttl, JSON.stringify(value));
      return true;
    } catch (error) {
      console.error('Cache set error:', error);
      return false;
    }
  }

  static async delete(key: string): Promise<boolean> {
    try {
      await redis.del(key);
      return true;
    } catch (error) {
      console.error('Cache delete error:', error);
      return false;
    }
  }

  static async exists(key: string): Promise<boolean> {
    try {
      const result = await redis.exists(key);
      return result === 1;
    } catch (error) {
      console.error('Cache exists error:', error);
      return false;
    }
  }

  // User cache operations
  static async getUser(userId: string): Promise<any | null> {
    return await this.get(`${this.USER_PREFIX}${userId}`);
  }

  static async setUser(userId: string, userData: any, ttl: number = this.DEFAULT_TTL): Promise<boolean> {
    return await this.set(`${this.USER_PREFIX}${userId}`, userData, ttl);
  }

  static async deleteUserCache(userId: string): Promise<boolean> {
    return await this.delete(`${this.USER_PREFIX}${userId}`);
  }

  // Dragon cache operations
  static async getDragon(dragonId: string): Promise<any | null> {
    return await this.get(`${this.DRAGON_PREFIX}${dragonId}`);
  }

  static async setDragon(dragonId: string, dragonData: any, ttl: number = this.DEFAULT_TTL): Promise<boolean> {
    return await this.set(`${this.DRAGON_PREFIX}${dragonId}`, dragonData, ttl);
  }

  static async deleteDragonCache(dragonId: string): Promise<boolean> {
    return await this.delete(`${this.DRAGON_PREFIX}${dragonId}`);
  }

  // Session cache operations
  static async getSession(sessionId: string): Promise<any | null> {
    return await this.get(`${this.SESSION_PREFIX}${sessionId}`);
  }

  static async setSession(sessionId: string, sessionData: any, ttl: number = 86400): Promise<boolean> {
    return await this.set(`${this.SESSION_PREFIX}${sessionId}`, sessionData, ttl);
  }

  static async deleteSession(sessionId: string): Promise<boolean> {
    return await this.delete(`${this.SESSION_PREFIX}${sessionId}`);
  }

  // Invalidate all user-related cache
  static async invalidateUserCache(userId: string): Promise<void> {
    const pattern = `${this.USER_PREFIX}${userId}:*`;
    const keys = await redis.keys(pattern);
    if (keys.length > 0) {
      await redis.del(...keys);
    }
    await this.delete(`${this.USER_PREFIX}${userId}`);
  }

  // Clear all cache (use with caution)
  static async clearAll(): Promise<void> {
    try {
      await redis.flushall();
      console.log('Cache cleared');
    } catch (error) {
      console.error('Cache clear error:', error);
    }
  }
}

export default CacheService;
