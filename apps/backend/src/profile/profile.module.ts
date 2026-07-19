import { Module } from '@nestjs/common';
import { ProfileController } from './profile.controller';
import { ProfileService } from './profile.service';
import { SubscriptionService } from './subscription.service';
import { UploadModule } from '../upload/upload.module';

@Module({
  imports: [UploadModule],
  controllers: [ProfileController],
  providers: [ProfileService, SubscriptionService],
  exports: [ProfileService],
})
export class ProfileModule {}
