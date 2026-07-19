import {
  Injectable,
  BadRequestException,
  NotFoundException,
  ForbiddenException,
  Logger,
} from '@nestjs/common';
import { InjectQueue } from '@nestjs/bull';
import { Queue } from 'bull';
import { ConfigService } from '@nestjs/config';
import { PrismaService } from '../common/prisma/prisma.service';
import { UploadService } from '../upload/upload.service';
import { CreateReelDto } from './dto/create-reel.dto';
import { UpdateReelDto } from './dto/update-reel.dto';

@Injectable()
export class ReelsService {
  private readonly logger = new Logger(ReelsService.name);
  private readonly maxDuration: number;

  constructor(
    private prisma: PrismaService,
    private config: ConfigService,
    private upload: UploadService,
    @InjectQueue('ai-translation') private aiQueue: Queue,
  ) {
    this.maxDuration = this.config.get<number>('app.maxReelDurationSeconds', 1200);
  }

  async createReel(
    authorId: string,
    dto: CreateReelDto,
    file: Express.Multer.File,
    thumbnailFile?: Express.Multer.File,
  ) {
    const hashtags = (dto.hashtags ?? []).slice(0, 5);

    // Upload video
    const uploaded = await this.upload.uploadMedia(file, `reels/${authorId}`);

    let thumbnailUrl: string | undefined;
    if (thumbnailFile) {
      const t = await this.upload.uploadMedia(thumbnailFile, `reels/${authorId}/thumbnails`);
      thumbnailUrl = t.url;
    }

    const reel = await this.prisma.reel.create({
      data: {
        authorId,
        title: dto.title,
        caption: dto.caption,
        hashtags,
        topics: dto.topics ?? [],
        status: dto.isTrialReel ? 'TRIAL' : 'DRAFT',
        visibility: dto.visibility ?? 'PUBLIC',
        rawVideoUrl: uploaded.url,
        thumbnailUrl: thumbnailUrl ?? uploaded.thumbnailUrl,
        isTrialReel: dto.isTrialReel ?? false,
        trialStartedAt: dto.isTrialReel ? new Date() : null,
        teleprompterScript: dto.teleprompterScript,
        originalLanguage: dto.originalLanguage ?? 'en',
      },
      include: {
        author: { select: { id: true, username: true, avatarUrl: true, isVerified: true } },
      },
    });

    // Queue AI translation if languages requested
    if (dto.translateToLanguages?.length) {
      await this.aiQueue.add(
        'translate-reel',
        { reelId: reel.id, sourceAudioUrl: reel.rawVideoUrl, targetLanguages: dto.translateToLanguages },
        { attempts: 3, backoff: { type: 'exponential', delay: 10000 } },
      );
    }

    return reel;
  }

  async publishReel(reelId: string, userId: string) {
    const reel = await this.findAndAssertOwner(reelId, userId);

    return this.prisma.reel.update({
      where: { id: reelId },
      data: { status: 'PUBLISHED' },
    });
  }

  /**
   * Trial Reel: initially pushed only to non-followers.
   * After trialReelDurationHours, scheduler calls this to notify followers.
   */
  async concludeTrialReel(reelId: string) {
    const reel = await this.prisma.reel.findUnique({ where: { id: reelId } });
    if (!reel || !reel.isTrialReel || reel.trialNotified) return;

    const shouldPublish = reel.trialLikeCount > 50 || reel.trialViewCount > 500;

    await this.prisma.reel.update({
      where: { id: reelId },
      data: {
        status: shouldPublish ? 'PUBLISHED' : 'ARCHIVED',
        trialEndedAt: new Date(),
        trialNotified: true,
      },
    });

    this.logger.log(
      `Trial reel ${reelId} concluded: ${shouldPublish ? 'PUBLISHED' : 'ARCHIVED'} (${reel.trialViewCount} views, ${reel.trialLikeCount} likes)`,
    );
  }

  async getReel(reelId: string, viewerId?: string) {
    const reel = await this.prisma.reel.findUnique({
      where: { id: reelId },
      include: {
        author: { select: { id: true, username: true, avatarUrl: true, isVerified: true } },
        translations: true,
        _count: { select: { likes: true, comments: true } },
      },
    });
    if (!reel) throw new NotFoundException('Reel not found.');

    // Increment view count
    this.prisma.reel.update({ where: { id: reelId }, data: { viewCount: { increment: 1 } } }).catch(() => {});

    // Increment trial view count if still in trial
    if (reel.isTrialReel && reel.status === 'TRIAL' && viewerId !== reel.authorId) {
      this.prisma.reel.update({ where: { id: reelId }, data: { trialViewCount: { increment: 1 } } }).catch(() => {});
    }

    return reel;
  }

  async getReelFeed(userId: string, cursor?: string, limit = 10) {
    // Return published reels from followed users + algorithm picks
    // Full algorithm is in FeedService; this returns raw paginated reels
    const following = await this.prisma.follow.findMany({
      where: { followerId: userId },
      select: { followingId: true },
    });
    const followingIds = following.map((f) => f.followingId);

    return this.prisma.reel.findMany({
      where: {
        status: 'PUBLISHED',
        authorId: { in: followingIds },
      },
      take: limit,
      ...(cursor ? { cursor: { id: cursor }, skip: 1 } : {}),
      orderBy: { createdAt: 'desc' },
      include: {
        author: { select: { id: true, username: true, avatarUrl: true } },
        _count: { select: { likes: true, comments: true } },
      },
    });
  }

  async likeReel(reelId: string, userId: string) {
    await this.prisma.like.upsert({
      where: { userId_reelId: { userId, reelId } },
      update: {},
      create: { userId, reelId },
    });

    // Also bump trial like count
    this.prisma.reel.updateMany({
      where: { id: reelId, isTrialReel: true, status: 'TRIAL' },
      data: { trialLikeCount: { increment: 1 } },
    }).catch(() => {});

    return { liked: true };
  }

  async deleteReel(reelId: string, userId: string) {
    await this.findAndAssertOwner(reelId, userId);
    await this.prisma.reel.delete({ where: { id: reelId } });
    return { message: 'Reel deleted.' };
  }

  private async findAndAssertOwner(reelId: string, userId: string) {
    const reel = await this.prisma.reel.findUnique({ where: { id: reelId } });
    if (!reel) throw new NotFoundException('Reel not found.');
    if (reel.authorId !== userId) throw new ForbiddenException('Not your reel.');
    return reel;
  }
}
