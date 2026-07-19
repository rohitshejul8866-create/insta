import { Inject, Injectable } from '@nestjs/common';
import Redis from 'ioredis';
import { REDIS_CLIENT } from './redis.module';

@Injectable()
export class RedisService {
  constructor(@Inject(REDIS_CLIENT) private readonly redis: Redis) {}

  // ── Feed cache ────────────────────────────────────────────
  async setFeedCache(userId: string, postIds: string[], ttlSeconds = 300): Promise<void> {
    const key = `feed:${userId}`;
    await this.redis.del(key);
    if (postIds.length > 0) {
      await this.redis.rpush(key, ...postIds);
      await this.redis.expire(key, ttlSeconds);
    }
  }

  async getFeedCache(userId: string, offset = 0, limit = 20): Promise<string[]> {
    return this.redis.lrange(`feed:${userId}`, offset, offset + limit - 1);
  }

  async invalidateFeedCache(userId: string): Promise<void> {
    await this.redis.del(`feed:${userId}`);
  }

  // ── Session tokens ────────────────────────────────────────
  async setRefreshToken(userId: string, token: string, ttlSeconds = 2592000): Promise<void> {
    await this.redis.set(`refresh:${userId}`, token, 'EX', ttlSeconds);
  }

  async getRefreshToken(userId: string): Promise<string | null> {
    return this.redis.get(`refresh:${userId}`);
  }

  async deleteRefreshToken(userId: string): Promise<void> {
    await this.redis.del(`refresh:${userId}`);
  }

  // ── Rate limiting ─────────────────────────────────────────
  async incrementRateLimit(key: string, windowSeconds = 60): Promise<number> {
    const count = await this.redis.incr(`rl:${key}`);
    if (count === 1) await this.redis.expire(`rl:${key}`, windowSeconds);
    return count;
  }

  // ── Online presence ───────────────────────────────────────
  async setOnline(userId: string): Promise<void> {
    await this.redis.set(`online:${userId}`, '1', 'EX', 120);
  }

  async isOnline(userId: string): Promise<boolean> {
    return (await this.redis.exists(`online:${userId}`)) === 1;
  }

  // ── Location (Friends Map) ────────────────────────────────
  async setUserLocation(userId: string, lat: number, lng: number): Promise<void> {
    await this.redis.geoadd('user:locations', lng, lat, userId);
    await this.redis.set(`loc:${userId}`, JSON.stringify({ lat, lng, ts: Date.now() }), 'EX', 3600);
  }

  async getNearbyUsers(lat: number, lng: number, radiusKm = 50): Promise<string[]> {
    return this.redis.georadius('user:locations', lng, lat, radiusKm, 'km', 'ASC', 'COUNT', 200) as Promise<string[]>;
  }

  // ── Generic ───────────────────────────────────────────────
  async get(key: string): Promise<string | null> {
    return this.redis.get(key);
  }

  async set(key: string, value: string, ttlSeconds?: number): Promise<void> {
    if (ttlSeconds) {
      await this.redis.set(key, value, 'EX', ttlSeconds);
    } else {
      await this.redis.set(key, value);
    }
  }

  async del(key: string): Promise<void> {
    await this.redis.del(key);
  }
}
