import { Injectable } from '@nestjs/common';
import { Cron, CronExpression } from '@nestjs/schedule';
import { StoriesService } from './stories.service';

@Injectable()
export class StoryExpiryScheduler {
  constructor(private storiesService: StoriesService) {}

  @Cron(CronExpression.EVERY_HOUR)
  async cleanupExpiredStories() {
    await this.storiesService.deleteExpiredStories();
  }
}
