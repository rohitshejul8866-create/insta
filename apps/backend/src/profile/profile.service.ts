import {
  Injectable,
  NotFoundException,
  BadRequestException,
  ForbiddenException,
} from '@nestjs/common';
import { PrismaService } from '../common/prisma/prisma.service';
import { UploadService } from '../upload/upload.service';
import { UpdateProfileDto } from './dto/update-profile.dto';

@Injectable()
export class ProfileService {
  constructor(
    private prisma: PrismaService,
    private upload: UploadService,
  ) {}

  async getProfile(username: string, viewerId?: string) {
    const user = await this.prisma.user.findUnique({
      where: { username },
      select: {
        id: true,
        username: true,
        displayName: true,
        bio: true,
        avatarUrl: true,
        websiteUrl: true,
        isVerified: true,
        isPrivate: true,
        subscriptionTier: true,
        createdAt: true,
        _count: {
          select: { posts: true, followers: true, following: true },
        },
      },
    });

    if (!user) throw new NotFoundException('User not found.');

    const isOwnProfile = user.id === viewerId;
    const isFollowing = viewerId
      ? !!(await this.prisma.follow.findUnique({
          where: { followerId_followingId: { followerId: viewerId, followingId: user.id } },
        }))
      : false;

    return { ...user, isOwnProfile, isFollowing };
  }

  async updateProfile(userId: string, dto: UpdateProfileDto, avatarFile?: Express.Multer.File) {
    let avatarUrl: string | undefined;

    if (avatarFile) {
      const uploaded = await this.upload.uploadMedia(avatarFile, `avatars/${userId}`);
      avatarUrl = uploaded.url;
    }

    if (dto.username) {
      const taken = await this.prisma.user.findUnique({ where: { username: dto.username } });
      if (taken && taken.id !== userId) throw new BadRequestException('Username already taken.');
    }

    return this.prisma.user.update({
      where: { id: userId },
      data: {
        ...(dto.displayName && { displayName: dto.displayName }),
        ...(dto.bio !== undefined && { bio: dto.bio }),
        ...(dto.username && { username: dto.username }),
        ...(dto.websiteUrl !== undefined && { websiteUrl: dto.websiteUrl }),
        ...(dto.isPrivate !== undefined && { isPrivate: dto.isPrivate }),
        ...(avatarUrl && { avatarUrl }),
      },
      select: {
        id: true,
        username: true,
        displayName: true,
        bio: true,
        avatarUrl: true,
        websiteUrl: true,
        isPrivate: true,
        isVerified: true,
        subscriptionTier: true,
      },
    });
  }

  async followUser(followerId: string, followingId: string) {
    if (followerId === followingId) throw new BadRequestException('Cannot follow yourself.');

    await this.prisma.follow.upsert({
      where: { followerId_followingId: { followerId, followingId } },
      update: {},
      create: { followerId, followingId },
    });

    return { following: true };
  }

  async unfollowUser(followerId: string, followingId: string) {
    await this.prisma.follow.deleteMany({ where: { followerId, followingId } });
    return { following: false };
  }

  /**
   * Grid Reordering: update the display position of posts on a user's profile grid.
   * Accepts an ordered array of postIds representing the desired grid order.
   */
  async reorderGrid(userId: string, orderedPostIds: string[]) {
    if (orderedPostIds.length === 0) throw new BadRequestException('orderedPostIds cannot be empty.');

    // Verify all posts belong to the user
    const posts = await this.prisma.post.findMany({
      where: { id: { in: orderedPostIds }, authorId: userId },
      select: { id: true },
    });

    if (posts.length !== orderedPostIds.length) {
      throw new ForbiddenException('Some posts do not belong to you.');
    }

    // Upsert grid positions in a transaction
    await this.prisma.$transaction(
      orderedPostIds.map((postId, position) =>
        this.prisma.profileGridItem.upsert({
          where: { userId_postId: { userId, postId } },
          update: { position },
          create: { userId, postId, position },
        }),
      ),
    );

    return { reordered: true, count: orderedPostIds.length };
  }

  async getGridOrder(userId: string) {
    return this.prisma.profileGridItem.findMany({
      where: { userId },
      orderBy: { position: 'asc' },
      include: {
        post: {
          include: {
            slides: { take: 1, orderBy: { position: 'asc' } },
            _count: { select: { likes: true, comments: true } },
          },
        },
      },
    });
  }

  async getFollowers(userId: string, page = 1, limit = 30) {
    return this.prisma.follow.findMany({
      where: { followingId: userId },
      skip: (page - 1) * limit,
      take: limit,
      include: {
        follower: { select: { id: true, username: true, displayName: true, avatarUrl: true, isVerified: true } },
      },
    });
  }

  async getFollowing(userId: string, page = 1, limit = 30) {
    return this.prisma.follow.findMany({
      where: { followerId: userId },
      skip: (page - 1) * limit,
      take: limit,
      include: {
        following: { select: { id: true, username: true, displayName: true, avatarUrl: true, isVerified: true } },
      },
    });
  }
}
