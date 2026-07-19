import {
  Injectable,
  BadRequestException,
  NotFoundException,
  ForbiddenException,
  Logger,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PrismaService } from '../common/prisma/prisma.service';
import { UploadService } from '../upload/upload.service';
import { CreatePostDto } from './dto/create-post.dto';
import { UpdatePostDto } from './dto/update-post.dto';

@Injectable()
export class PostsService {
  private readonly logger = new Logger(PostsService.name);
  private readonly maxSlides: number;
  private readonly maxHashtags: number;

  constructor(
    private prisma: PrismaService,
    private config: ConfigService,
    private upload: UploadService,
  ) {
    this.maxSlides = this.config.get<number>('app.maxCarouselSlides', 20);
    this.maxHashtags = this.config.get<number>('app.maxHashtags', 5);
  }

  async createPost(
    authorId: string,
    dto: CreatePostDto,
    files: Express.Multer.File[],
  ) {
    // Validate slide count
    if (files.length === 0) {
      throw new BadRequestException('At least one media file is required.');
    }
    if (files.length > this.maxSlides) {
      throw new BadRequestException(`Maximum ${this.maxSlides} slides per post.`);
    }

    // Validate hashtag limit
    const hashtags = dto.hashtags ?? [];
    if (hashtags.length > this.maxHashtags) {
      throw new BadRequestException(`Maximum ${this.maxHashtags} hashtags allowed.`);
    }

    // Upload all slides concurrently
    const uploadedSlides = await Promise.all(
      files.map((file, index) =>
        this.upload.uploadMedia(file, `posts/${authorId}`, index),
      ),
    );

    // Per-slide captions: passed as JSON array in dto.slideCaptions
    const slideCaptions: string[] = dto.slideCaptions ?? [];

    const post = await this.prisma.post.create({
      data: {
        authorId,
        caption: dto.caption,
        visibility: dto.visibility ?? 'PUBLIC',
        hashtags: hashtags.map((t) => t.toLowerCase().replace(/^#/, '')),
        topics: dto.topics ?? [],
        locationName: dto.locationName,
        latitude: dto.latitude,
        longitude: dto.longitude,
        hashtagCount: hashtags.length,
        slides: {
          create: uploadedSlides.map((uploaded, i) => ({
            position: i,
            mediaType: uploaded.mediaType,
            mediaUrl: uploaded.url,
            thumbnailUrl: uploaded.thumbnailUrl,
            caption: slideCaptions[i] ?? null,
            width: uploaded.width,
            height: uploaded.height,
            duration: uploaded.duration,
          })),
        },
      },
      include: {
        slides: { orderBy: { position: 'asc' } },
        author: { select: { id: true, username: true, avatarUrl: true, isVerified: true } },
        _count: { select: { likes: true, comments: true } },
      },
    });

    // Upsert hashtags in parallel
    if (hashtags.length > 0) {
      await Promise.all(
        hashtags.map((tag) =>
          this.prisma.hashtag.upsert({
            where: { tag },
            update: { postCount: { increment: 1 } },
            create: { tag, postCount: 1 },
          }),
        ),
      );
    }

    return post;
  }

  async getPost(postId: string, viewerId?: string) {
    const post = await this.prisma.post.findUnique({
      where: { id: postId },
      include: {
        slides: { orderBy: { position: 'asc' } },
        author: { select: { id: true, username: true, avatarUrl: true, isVerified: true } },
        _count: { select: { likes: true, comments: true, bookmarks: true } },
      },
    });

    if (!post) throw new NotFoundException('Post not found.');

    // Check visibility
    if (post.visibility === 'PRIVATE' && post.authorId !== viewerId) {
      throw new ForbiddenException('This post is private.');
    }

    // Increment view count asynchronously
    this.prisma.post.update({
      where: { id: postId },
      data: { viewCount: { increment: 1 } },
    }).catch(() => {});

    return post;
  }

  async updatePost(postId: string, userId: string, dto: UpdatePostDto) {
    const post = await this.prisma.post.findUnique({ where: { id: postId } });
    if (!post) throw new NotFoundException('Post not found.');
    if (post.authorId !== userId) throw new ForbiddenException('Not your post.');

    const hashtags = dto.hashtags ?? post.hashtags;
    if (hashtags.length > this.maxHashtags) {
      throw new BadRequestException(`Maximum ${this.maxHashtags} hashtags allowed.`);
    }

    return this.prisma.post.update({
      where: { id: postId },
      data: {
        caption: dto.caption ?? post.caption,
        visibility: dto.visibility ?? post.visibility,
        hashtags: hashtags.map((t) => t.toLowerCase().replace(/^#/, '')),
        topics: dto.topics ?? post.topics,
        hashtagCount: hashtags.length,
      },
      include: { slides: { orderBy: { position: 'asc' } } },
    });
  }

  async deletePost(postId: string, userId: string) {
    const post = await this.prisma.post.findUnique({ where: { id: postId } });
    if (!post) throw new NotFoundException('Post not found.');
    if (post.authorId !== userId) throw new ForbiddenException('Not your post.');

    await this.prisma.post.delete({ where: { id: postId } });
    return { message: 'Post deleted.' };
  }

  async likePost(postId: string, userId: string) {
    await this.prisma.like.upsert({
      where: { userId_postId: { userId, postId } },
      update: {},
      create: { userId, postId },
    });
    return { liked: true };
  }

  async unlikePost(postId: string, userId: string) {
    await this.prisma.like.deleteMany({ where: { userId, postId } });
    return { liked: false };
  }

  async bookmarkPost(postId: string, userId: string) {
    await this.prisma.bookmark.upsert({
      where: { userId_postId: { userId, postId } },
      update: {},
      create: { userId, postId },
    });
    return { bookmarked: true };
  }

  async getUserPosts(targetUserId: string, viewerId: string, page = 1, limit = 12) {
    const skip = (page - 1) * limit;

    const where: any = { authorId: targetUserId };
    if (targetUserId !== viewerId) {
      where.visibility = 'PUBLIC';
    }

    const [posts, total] = await Promise.all([
      this.prisma.post.findMany({
        where,
        skip,
        take: limit,
        orderBy: { createdAt: 'desc' },
        include: {
          slides: { orderBy: { position: 'asc' }, take: 1 }, // first slide for grid thumbnail
          _count: { select: { likes: true, comments: true } },
        },
      }),
      this.prisma.post.count({ where }),
    ]);

    return { posts, total, page, limit, totalPages: Math.ceil(total / limit) };
  }
}
