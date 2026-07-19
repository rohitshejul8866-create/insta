import { Module } from '@nestjs/common';
import { UploadService } from './upload.service';
import { BullModule } from '@nestjs/bull';
import { VideoProcessingConsumer } from './video-processing.consumer';

@Module({
  imports: [
    BullModule.registerQueue({ name: 'video-processing' }),
    BullModule.registerQueue({ name: 'ai-translation' }),
  ],
  providers: [UploadService, VideoProcessingConsumer],
  exports: [UploadService],
})
export class UploadModule {}
