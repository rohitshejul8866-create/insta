import { Injectable, Logger } from '@nestjs/common';
import { Cron, CronExpression } from '@nestjs/schedule';
import { ConfigService } from '@nestjs/config';
import { PrismaService } from '../common/prisma/prisma.service';
import { ReelsService } from './reels.service';

@Injectable()
export class TrialReelScheduler {
  private readonly logger = new Logger(TrialReelScheduler.name);
  private readonly trialDurationHours: number;

  constructor(
    private prisma: PrismaService,
    private reelsService: ReelsService,
    private config: ConfigService,
  ) {
    this.trialDurationHours = this.config.get<number>('app.trialReelDurationHours', 24);
  }

  // Run every 15 minutes to check expired trial reels
  @Cron(CronExpression.EVERY_10_MINUTES)
  async processExpiredTrialReels() {
    const cutoff = new Date(Date.now() - this.trialDurationHours * 60 * 60 * 1000);

    const expiredTrials = await this.prisma.reel.findMany({
      where: {
        isTrialReel: true,
        status: 'TRIAL',
        trialNotified: false,
        trialStartedAt: { lte: cutoff },
      },
      select: { id: true },
    });

    if (expiredTrials.length > 0) {
      this.logger.log(`Processing ${expiredTrials.length} expired trial reels`);
    }

    for (const { id } of expiredTrials) {
      await this.reelsService.concludeTrialReel(id);
    }
  }
}
