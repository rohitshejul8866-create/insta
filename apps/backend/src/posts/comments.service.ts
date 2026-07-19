import { Injectable, NotFoundException, ForbiddenException } from '@nestjs/common';
import { PrismaService } from '../common/prisma/prisma.service';
import { UploadService } from '../upload/upload.service';
import { CreateCommentDto } from './dto/create-comment.dto';

@Injectable()
export class CommentsService {
  constructor(
    private prisma: PrismaService,
    private upload: UploadService,
  ) {}

  async createComment(
    authorId: string,
    dto: CreateCommentDto,
    imageFile?: Express.Multer.File,
  ) {
    let imageUrl: string | undefined;

    // Photo comment: upload image from camera roll
    if (imageFile) {
      const uploaded = await this.upload.uploadMedia(imageFile, `comments/${authorId}`);
      imageUrl = uploaded.url;
    }

    if (!dto.text && !imageUrl) {
      throw new Error('Comment must have text or an image.');
    }

    return this.prisma.comment.create({
      data: {
        authorId,
        postId: dto.postId,
        reelId: dto.reelId,
        parentId: dto.parentId,
        text: dto.text,
        imageUrl,
      },
      include: {
        author: { select: { id: true, username: true, avatarUrl: true } },
        replies: {
          take: 3,
          include: {
            author: { select: { id: true, username: true, avatarUrl: true } },
          },
        },
      },
    });
  }

  async getComments(postId: string | undefined, reelId: string | undefined, cursor?: string, limit = 20) {
    const where: any = { parentId: null };
    if (postId) where.postId = postId;
    if (reelId) where.reelId = reelId;

    return this.prisma.comment.findMany({
      where,
      take: limit,
      ...(cursor ? { cursor: { id: cursor }, skip: 1 } : {}),
      orderBy: { createdAt: 'desc' },
      include: {
        author: { select: { id: true, username: true, avatarUrl: true } },
        _count: { select: { replies: true, likes: true } },
      },
    });
  }

  async deleteComment(commentId: string, userId: string) {
    const comment = await this.prisma.comment.findUnique({ where: { id: commentId } });
    if (!comment) throw new NotFoundException('Comment not found.');
    if (comment.authorId !== userId) throw new ForbiddenException('Not your comment.');
    await this.prisma.comment.delete({ where: { id: commentId } });
    return { message: 'Comment deleted.' };
  }
}
