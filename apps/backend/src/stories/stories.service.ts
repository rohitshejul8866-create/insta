import {
  Injectable,
  NotFoundException,
  ForbiddenException,
  BadRequestException,
  Logger,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PrismaService } from '../common/prisma/prisma.service';
import { UploadService } from '../upload/upload.service';
import { NotificationsService } from '../notifications/notifications.service';
import { CreateStoryDto } from './dto/create-story.dto';
import { AiRestyleService } from './ai-restyle.service';

@Injectable()
export class StoriesService {
  private readonly logger = new Logger(StoriesService.name);
  private readonly storyExpiryHours: number;

  constructor(
    private prisma: PrismaService,
    private config: ConfigService,
    private upload: UploadService,
    private aiRestyle: AiRestyleService,
    private notifications: NotificationsService,
  ) {
    this.storyExpiryHours = this.config.get<number>('app.storyExpiryHours', 24);
  }

  async createStory(
    authorId: string,
    dto: CreateStoryDto,
    file: Express.Multer.File,
  ) {
    const uploaded = await this.upload.uploadMedia(file, `stories/${authorId}`);

    const expiresAt = dto.storyType === 'INSTANT'
      ? new Date(Date.now() + 60 * 1000) // Instants expire in 60s (after viewing)
      : new Date(Date.now() + this.storyExpiryHours * 3600 * 1000);

    const story = await this.prisma.story.create({
      data: {
        authorId,
        storyType: dto.storyType ?? 'STANDARD',
        mediaType: uploaded.mediaType,
        mediaUrl: uploaded.url,
        thumbnailUrl: uploaded.thumbnailUrl,
        caption: dto.caption,
        expiresAt,
        conversationId: dto.conversationId,
        allowScreenshot: dto.allowScreenshot ?? false,
      },
      include: {
        author: { select: { id: true, username: true, avatarUrl: true } },
      },
    });

    // Trigger AI Restyle asynchronously if prompt provided
    if (dto.aiRestylePrompt) {
      this.aiRestyle.applyRestyle(story.id, dto.aiRestylePrompt, uploaded.url).catch((e) =>
        this.logger.error(`AI Restyle failed for story ${story.id}: ${e.message}`),
      );
    }

    return story;
  }

  async getStoriesByUser(targetUserId: string, viewerId: string) {
    // Return non-expired stories
    const stories = await this.prisma.story.findMany({
      where: {
        authorId: targetUserId,
        expiresAt: { gt: new Date() },
        storyType: 'STANDARD',
      },
      orderBy: { createdAt: 'asc' },
      include: {
        _count: { select: { views: true, comments: true } },
      },
    });

    // Mark as viewed for this viewer
    if (viewerId !== targetUserId) {
      for (const story of stories) {
        this.prisma.storyView.upsert({
          where: { storyId_viewerId: { storyId: story.id, viewerId } },
          update: {},
          create: { storyId: story.id, viewerId },
        }).catch(() => {});

        // Increment view count
        this.prisma.story.update({
          where: { id: story.id },
          data: { viewCount: { increment: 1 } },
        }).catch(() => {});
      }
    }

    return stories;
  }

  async viewInstant(storyId: string, viewerId: string) {
    const story = await this.prisma.story.findUnique({ where: { id: storyId } });
    if (!story) throw new NotFoundException('Instant not found.');
    if (story.storyType !== 'INSTANT') throw new BadRequestException('Not an instant.');
    if (story.expiresAt < new Date()) throw new ForbiddenException('This instant has expired.');

    await this.prisma.storyView.upsert({
      where: { storyId_viewerId: { storyId, viewerId } },
      update: {},
      create: { storyId, viewerId },
    });

    // Expire the instant after first viewing by non-author
    if (viewerId !== story.authorId) {
      await this.prisma.story.update({
        where: { id: storyId },
        data: { expiresAt: new Date() }, // immediately expired
      });
    }

    return story;
  }

  async reportScreenshot(storyId: string, viewerId: string) {
    const story = await this.prisma.story.findUnique({ where: { id: storyId } });
    if (!story) throw new NotFoundException();

    await this.prisma.storyView.updateMany({
      where: { storyId, viewerId },
      data: { didScreenshot: true },
    });

    // Notify story author
    if (story.authorId !== viewerId) {
      await this.notifications.create({
        userId: story.authorId,
        type: 'SCREENSHOT',
        actorId: viewerId,
        storyId,
        metadata: { message: 'Someone took a screenshot of your Instant.' },
      });
    }

    return { notified: true };
  }

  async addStoryComment(storyId: string, authorId: string, text: string) {
    const story = await this.prisma.story.findUnique({ where: { id: storyId } });
    if (!story) throw new NotFoundException('Story not found.');
    if (story.expiresAt < new Date()) throw new ForbiddenException('Story has expired.');

    return this.prisma.storyComment.create({
      data: { storyId, authorId, text },
      include: { story: { select: { authorId: true } } },
    });
  }

  async getStoryComments(storyId: string) {
    return this.prisma.storyComment.findMany({
      where: { storyId },
      orderBy: { createdAt: 'asc' },
      include: {
        story: { select: { id: true, authorId: true } },
      },
    });
  }

  async deleteExpiredStories() {
    const result = await this.prisma.story.deleteMany({
      where: { expiresAt: { lt: new Date() } },
    });
    if (result.count > 0) {
      this.logger.log(`Cleaned up ${result.count} expired stories.`);
    }
  }
}
