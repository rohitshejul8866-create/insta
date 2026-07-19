import { Module } from '@nestjs/common';
import { BullModule } from '@nestjs/bull';
import { ReelsController } from './reels.controller';
import { ReelsService } from './reels.service';
import { AiTranslationService } from './ai-translation.service';
import { TrialReelScheduler } from './trial-reel.scheduler';
import { UploadModule } from '../upload/upload.module';

@Module({
  imports: [
    UploadModule,
    BullModule.registerQueue({ name: 'ai-translation' }),
  ],
  controllers: [ReelsController],
  providers: [ReelsService, AiTranslationService, TrialReelScheduler],
  exports: [ReelsService],
})
export class ReelsModule {}
