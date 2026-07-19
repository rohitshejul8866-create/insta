import { Process, Processor, OnQueueFailed } from '@nestjs/bull';
import { Logger } from '@nestjs/common';
import { Job } from 'bull';
import { PrismaService } from '../common/prisma/prisma.service';
import { GatewayService } from '../gateway/gateway.service';

@Processor('scheduled-messages')
export class ScheduledMessagesProcessor {
  private readonly logger = new Logger(ScheduledMessagesProcessor.name);

  constructor(
    private prisma: PrismaService,
    private gateway: GatewayService,
  ) {}

  @Process('deliver-message')
  async deliverScheduledMessage(job: Job<{ messageId: string }>) {
    const { messageId } = job.data;
    this.logger.log(`Delivering scheduled message: ${messageId}`);

    const message = await this.prisma.message.update({
      where: { id: messageId },
      data: {
        status: 'DELIVERED',
        isScheduled: false,
        deliveredAt: new Date(),
      },
      include: {
        sender: { select: { id: true, username: true, avatarUrl: true } },
        replyTo: { select: { id: true, text: true } },
      },
    });

    // Emit via WebSocket to conversation participants
    await this.gateway.emitToConversation(message.conversationId, 'new-message', message);
    this.logger.log(`Scheduled message ${messageId} delivered to conversation ${message.conversationId}`);
  }

  @OnQueueFailed()
  onFailed(job: Job, error: Error) {
    this.logger.error(`Scheduled message delivery failed for job ${job.id}: ${error.message}`);
  }
}
