import { Injectable, Logger } from '@nestjs/common';
import { PrismaService } from '../common/prisma/prisma.service';
import { RedisService } from '../common/redis/redis.service';

export interface FriendLocation {
  userId: string;
  username: string;
  avatarUrl: string | null;
  latitude: number;
  longitude: number;
  lastUpdated: number;
}

@Injectable()
export class FriendsMapService {
  private readonly logger = new Logger(FriendsMapService.name);

  constructor(
    private prisma: PrismaService,
    private redis: RedisService,
  ) {}

  /**
   * Update user's real-time location (called from WebSocket gateway on GPS update).
   * Only runs if user has locationEnabled = true.
   */
  async updateLocation(userId: string, lat: number, lng: number): Promise<void> {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: { locationEnabled: true },
    });

    if (!user?.locationEnabled) return;

    // Store in Redis GEO + update DB
    await Promise.all([
      this.redis.setUserLocation(userId, lat, lng),
      this.prisma.user.update({
        where: { id: userId },
        data: { lastLatitude: lat, lastLongitude: lng, lastLocationAt: new Date() },
      }),
    ]);
  }

  /**
   * Get live locations of mutual friends who opted in.
   * "Mutual" = both users follow each other.
   */
  async getMutualFriendsLocations(userId: string): Promise<FriendLocation[]> {
    // Get mutual follows
    const [following, followers] = await Promise.all([
      this.prisma.follow.findMany({ where: { followerId: userId }, select: { followingId: true } }),
      this.prisma.follow.findMany({ where: { followingId: userId }, select: { followerId: true } }),
    ]);

    const followingSet = new Set(following.map((f) => f.followingId));
    const followerSet = new Set(followers.map((f) => f.followerId));
    const mutualIds = [...followingSet].filter((id) => followerSet.has(id));

    if (mutualIds.length === 0) return [];

    // Fetch users who have location enabled
    const users = await this.prisma.user.findMany({
      where: {
        id: { in: mutualIds },
        locationEnabled: true,
        lastLocationAt: { gte: new Date(Date.now() - 3600 * 1000) }, // active in last hour
      },
      select: { id: true, username: true, avatarUrl: true, lastLatitude: true, lastLongitude: true, lastLocationAt: true },
    });

    return users
      .filter((u) => u.lastLatitude !== null && u.lastLongitude !== null)
      .map((u) => ({
        userId: u.id,
        username: u.username,
        avatarUrl: u.avatarUrl,
        latitude: u.lastLatitude!,
        longitude: u.lastLongitude!,
        lastUpdated: u.lastLocationAt!.getTime(),
      }));
  }

  async toggleLocationSharing(userId: string, enabled: boolean): Promise<void> {
    await this.prisma.user.update({
      where: { id: userId },
      data: {
        locationEnabled: enabled,
        // Clear location when disabling
        lastLatitude: enabled ? undefined : null,
        lastLongitude: enabled ? undefined : null,
      },
    });

    if (!enabled) {
      // Remove from Redis GEO index
      await this.redis.del(`loc:${userId}`);
    }
  }
}
