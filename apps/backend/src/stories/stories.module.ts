import { Module } from '@nestjs/common';
import { StoriesController } from './stories.controller';
import { StoriesService } from './stories.service';
import { AiRestyleService } from './ai-restyle.service';
import { StoryExpiryScheduler } from './story-expiry.scheduler';
import { UploadModule } from '../upload/upload.module';

@Module({
  imports: [UploadModule],
  controllers: [StoriesController],
  providers: [StoriesService, AiRestyleService, StoryExpiryScheduler],
  exports: [StoriesService],
})
export class StoriesModule {}
