import { Injectable, ForbiddenException } from '@nestjs/common';
import { PrismaService } from '../common/prisma/prisma.service';

@Injectable()
export class AnalyticsService {
  constructor(private prisma: PrismaService) {}

  async getDashboard(userId: string) {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: { subscriptionTier: true },
    });

    if (user?.subscriptionTier !== 'PLUS') {
      throw new ForbiddenException('Advanced analytics requires Insta Clone Plus.');
    }

    const [postCount, reelCount, followerCount, totalViews, totalLikes, recentEvents] =
      await Promise.all([
        this.prisma.post.count({ where: { authorId: userId } }),
        this.prisma.reel.count({ where: { authorId: userId } }),
        this.prisma.follow.count({ where: { followingId: userId } }),
        this.prisma.post.aggregate({
          where: { authorId: userId },
          _sum: { viewCount: true },
        }),
        this.prisma.like.count({ where: { post: { authorId: userId } } }),
        this.prisma.analyticsEvent.findMany({
          where: { userId },
          orderBy: { createdAt: 'desc' },
          take: 100,
        }),
      ]);

    const eventsByType = recentEvents.reduce((acc, e) => {
      acc[e.eventType] = (acc[e.eventType] ?? 0) + 1;
      return acc;
    }, {} as Record<string, number>);

    return {
      overview: {
        postCount,
        reelCount,
        followerCount,
        totalViews: totalViews._sum.viewCount ?? 0,
        totalLikes,
      },
      engagement: eventsByType,
    };
  }

  async trackEvent(
    userId: string,
    actorId: string | undefined,
    eventType: string,
    postId?: string,
    reelId?: string,
    metadata?: Record<string, any>,
  ) {
    return this.prisma.analyticsEvent.create({
      data: { userId, actorId, eventType, postId, reelId, metadata },
    });
  }
}
