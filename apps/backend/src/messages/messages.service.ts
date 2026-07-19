import {
  Injectable,
  NotFoundException,
  ForbiddenException,
  BadRequestException,
  Logger,
} from '@nestjs/common';
import { InjectQueue } from '@nestjs/bull';
import { Queue } from 'bull';
import { PrismaService } from '../common/prisma/prisma.service';
import { SendMessageDto } from './dto/send-message.dto';
import { CreateConversationDto } from './dto/create-conversation.dto';

@Injectable()
export class MessagesService {
  private readonly logger = new Logger(MessagesService.name);

  constructor(
    private prisma: PrismaService,
    @InjectQueue('scheduled-messages') private scheduledQueue: Queue,
  ) {}

  async createConversation(userId: string, dto: CreateConversationDto) {
    const participantIds = [...new Set([userId, ...dto.participantIds])];

    // For 1:1 chats, check if conversation already exists
    if (participantIds.length === 2 && !dto.isGroup) {
      const existing = await this.prisma.conversation.findFirst({
        where: {
          isGroup: false,
          AND: participantIds.map((id) => ({
            participants: { some: { userId: id } },
          })),
        },
        include: { participants: true },
      });
      if (existing) return existing;
    }

    return this.prisma.conversation.create({
      data: {
        isGroup: dto.isGroup ?? false,
        groupName: dto.groupName,
        participants: {
          create: participantIds.map((id) => ({ userId: id })),
        },
      },
      include: {
        participants: {
          include: { user: { select: { id: true, username: true, avatarUrl: true } } },
        },
      },
    });
  }

  async sendMessage(senderId: string, dto: SendMessageDto) {
    // Verify sender is a participant
    const participant = await this.prisma.conversationParticipant.findUnique({
      where: { conversationId_userId: { conversationId: dto.conversationId, userId: senderId } },
    });
    if (!participant) throw new ForbiddenException('You are not in this conversation.');

    // Scheduled messaging
    if (dto.scheduledFor) {
      const scheduledAt = new Date(dto.scheduledFor);
      if (scheduledAt <= new Date()) {
        throw new BadRequestException('Scheduled time must be in the future.');
      }

      const message = await this.prisma.message.create({
        data: {
          conversationId: dto.conversationId,
          senderId,
          text: dto.text,
          replyToId: dto.replyToId,
          isScheduled: true,
          scheduledFor: scheduledAt,
          status: 'SCHEDULED',
        },
      });

      // Enqueue for delayed delivery
      const delay = scheduledAt.getTime() - Date.now();
      await this.scheduledQueue.add(
        'deliver-message',
        { messageId: message.id },
        { delay, attempts: 3, removeOnComplete: true },
      );

      return { ...message, scheduled: true };
    }

    // Immediate message
    return this.prisma.message.create({
      data: {
        conversationId: dto.conversationId,
        senderId,
        text: dto.text,
        mediaUrl: dto.mediaUrl,
        replyToId: dto.replyToId,
        status: 'SENT',
      },
      include: {
        sender: { select: { id: true, username: true, avatarUrl: true } },
        replyTo: { select: { id: true, text: true } },
      },
    });
  }

  async getMessages(conversationId: string, userId: string, cursor?: string, limit = 30) {
    // Assert membership
    const participant = await this.prisma.conversationParticipant.findUnique({
      where: { conversationId_userId: { conversationId, userId } },
    });
    if (!participant) throw new ForbiddenException('Not a member of this conversation.');

    const messages = await this.prisma.message.findMany({
      where: { conversationId, isScheduled: false },
      take: limit,
      ...(cursor ? { cursor: { id: cursor }, skip: 1 } : {}),
      orderBy: { createdAt: 'desc' },
      include: {
        sender: { select: { id: true, username: true, avatarUrl: true } },
        replyTo: { select: { id: true, text: true } },
      },
    });

    // Mark messages as read
    await this.prisma.conversationParticipant.update({
      where: { conversationId_userId: { conversationId, userId } },
      data: { lastReadAt: new Date() },
    });

    return messages;
  }

  async getInbox(userId: string) {
    // Get all conversations, pinned first
    const [pinned, all] = await Promise.all([
      this.prisma.pinnedConversation.findMany({
        where: { userId },
        orderBy: { sortOrder: 'asc' },
        include: {
          conversation: {
            include: {
              participants: {
                where: { userId: { not: userId } },
                include: { user: { select: { id: true, username: true, avatarUrl: true } } },
              },
              messages: {
                take: 1,
                orderBy: { createdAt: 'desc' },
                where: { isScheduled: false },
              },
            },
          },
        },
      }),
      this.prisma.conversationParticipant.findMany({
        where: { userId },
        orderBy: { conversation: { updatedAt: 'desc' } },
        include: {
          conversation: {
            include: {
              participants: {
                where: { userId: { not: userId } },
                include: { user: { select: { id: true, username: true, avatarUrl: true } } },
              },
              messages: {
                take: 1,
                orderBy: { createdAt: 'desc' },
                where: { isScheduled: false },
              },
            },
          },
        },
      }),
    ]);

    const pinnedConvIds = new Set(pinned.map((p) => p.conversationId));
    const unpinned = all.filter((p) => !pinnedConvIds.has(p.conversationId));

    return {
      pinned: pinned.map((p) => ({ ...p.conversation, isPinned: true })),
      conversations: unpinned.map((p) => ({ ...p.conversation, isPinned: false })),
    };
  }

  async pinConversation(userId: string, conversationId: string) {
    const existing = await this.prisma.pinnedConversation.count({ where: { userId } });
    if (existing >= 3) throw new BadRequestException('Maximum 3 pinned conversations allowed.');

    return this.prisma.pinnedConversation.upsert({
      where: { userId_conversationId: { userId, conversationId } },
      update: {},
      create: { userId, conversationId, sortOrder: existing },
    });
  }

  async unpinConversation(userId: string, conversationId: string) {
    await this.prisma.pinnedConversation.deleteMany({ where: { userId, conversationId } });
    return { unpinned: true };
  }

  async addReaction(messageId: string, userId: string, emoji: string) {
    const message = await this.prisma.message.findUnique({ where: { id: messageId } });
    if (!message) throw new NotFoundException('Message not found.');

    const reactions = (message.reactions as Record<string, string[]>) ?? {};
    if (!reactions[emoji]) reactions[emoji] = [];
    if (!reactions[emoji].includes(userId)) reactions[emoji].push(userId);

    return this.prisma.message.update({
      where: { id: messageId },
      data: { reactions },
    });
  }
}
