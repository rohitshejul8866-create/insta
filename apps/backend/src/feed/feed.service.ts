import { Injectable, Logger } from '@nestjs/common';
import { PrismaService } from '../common/prisma/prisma.service';
import { RedisService } from '../common/redis/redis.service';

interface FeedPost {
  id: string;
  score: number;
  reason: 'following' | 'topic_match' | 'trending' | 'discovery';
}

@Injectable()
export class FeedService {
  private readonly logger = new Logger(FeedService.name);

  constructor(
    private prisma: PrismaService,
    private redis: RedisService,
  ) {}

  /**
   * "Your Algorithm" Feed Engine
   *
   * Scoring factors (weighted sum):
   *  - Recency: newer posts score higher (time decay)
   *  - Following: posts from followed accounts get a strong boost
   *  - Topic match: user's preferredTopics vs post.topics
   *  - Engagement rate: (likes + comments) / age
   *  - Keyword filter: posts containing blockedKeywords are removed
   */
  async getFeed(userId: string, page = 1, limit = 20): Promise<any[]> {
    // Check Redis cache first
    const cachedIds = await this.redis.getFeedCache(userId, (page - 1) * limit, limit);
    if (cachedIds.length >= limit) {
      return this.fetchPostsByIds(cachedIds, userId);
    }

    return this.computeFeed(userId, page, limit);
  }

  private async computeFeed(userId: string, page: number, limit: number): Promise<any[]> {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: { preferredTopics: true, blockedKeywords: true },
    });

    const preferredTopics = user?.preferredTopics ?? [];
    const blockedKeywords = user?.blockedKeywords ?? [];

    // Get followed user IDs
    const following = await this.prisma.follow.findMany({
      where: { followerId: userId },
      select: { followingId: true },
    });
    const followingIds = following.map((f) => f.followingId);

    // Fetch candidate posts: followed accounts + topic-matched posts
    const candidatePosts = await this.prisma.post.findMany({
      where: {
        visibility: { in: ['PUBLIC', 'FOLLOWERS_ONLY'] },
        createdAt: { gte: new Date(Date.now() - 7 * 24 * 3600 * 1000) }, // last 7 days
        OR: [
          { authorId: { in: followingIds } },
          { topics: { hasSome: preferredTopics } },
        ],
      },
      take: 200,
      orderBy: { createdAt: 'desc' },
      include: {
        slides: { orderBy: { position: 'asc' }, take: 1 },
        author: { select: { id: true, username: true, avatarUrl: true, isVerified: true } },
        _count: { select: { likes: true, comments: true } },
      },
    });

    // Score each post
    const now = Date.now();
    const scored: FeedPost[] = candidatePosts
      .filter((post) => {
        // Remove blocked keyword posts
        const textToCheck = `${post.caption ?? ''} ${post.hashtags.join(' ')} ${post.topics.join(' ')}`.toLowerCase();
        return !blockedKeywords.some((kw) => textToCheck.includes(kw.toLowerCase()));
      })
      .map((post) => {
        let score = 0;
        const ageHours = (now - post.createdAt.getTime()) / 3600000;

        // Recency decay: score drops by 10% per hour (up to 48h)
        const recencyScore = Math.max(0, 1 - ageHours / 48) * 40;
        score += recencyScore;

        // Following boost
        if (followingIds.includes(post.authorId)) {
          score += 35;
        }

        // Topic match boost
        const topicOverlap = post.topics.filter((t) => preferredTopics.includes(t)).length;
        score += topicOverlap * 10;

        // Engagement rate boost
        const engagementRate = (post._count.likes + post._count.comments) / Math.max(1, ageHours);
        score += Math.min(engagementRate * 2, 15);

        // Verification boost (small)
        if (post.author.isVerified) score += 2;

        const reason: FeedPost['reason'] = followingIds.includes(post.authorId)
          ? 'following'
          : topicOverlap > 0
          ? 'topic_match'
          : 'discovery';

        return { id: post.id, score, reason };
      });

    // Sort by score descending
    scored.sort((a, b) => b.score - a.score);

    // Cache full sorted list (first 200 IDs)
    const allIds = scored.map((p) => p.id);
    await this.redis.setFeedCache(userId, allIds, 300);

    // Paginate
    const pageIds = allIds.slice((page - 1) * limit, page * limit);
    return this.fetchPostsByIds(pageIds, userId);
  }

  private async fetchPostsByIds(ids: string[], userId: string): Promise<any[]> {
    const posts = await this.prisma.post.findMany({
      where: { id: { in: ids } },
      include: {
        slides: { orderBy: { position: 'asc' } },
        author: { select: { id: true, username: true, avatarUrl: true, isVerified: true } },
        _count: { select: { likes: true, comments: true } },
        likes: { where: { userId }, select: { id: true }, take: 1 },
        bookmarks: { where: { userId }, select: { id: true }, take: 1 },
      },
    });

    // Preserve score-sorted order from Redis
    const postMap = new Map(posts.map((p) => [p.id, p]));
    return ids.map((id) => postMap.get(id)).filter(Boolean).map((p) => ({
      ...p,
      isLiked: p!.likes.length > 0,
      isBookmarked: p!.bookmarks.length > 0,
    }));
  }

  async updateUserAlgorithmPreferences(
    userId: string,
    preferredTopics?: string[],
    blockedKeywords?: string[],
  ) {
    const updated = await this.prisma.user.update({
      where: { id: userId },
      data: {
        ...(preferredTopics !== undefined && { preferredTopics }),
        ...(blockedKeywords !== undefined && { blockedKeywords }),
      },
      select: { preferredTopics: true, blockedKeywords: true },
    });

    // Invalidate feed cache so next request recomputes
    await this.redis.invalidateFeedCache(userId);
    return updated;
  }
}
