import { Module } from '@nestjs/common';
import { BullModule } from '@nestjs/bull';
import { MessagesController } from './messages.controller';
import { MessagesService } from './messages.service';
import { ScheduledMessagesProcessor } from './scheduled-messages.processor';
import { FriendsMapService } from './friends-map.service';
import { GamesService } from './games/games.service';
import { MusicService } from './music/music.service';

@Module({
  imports: [
    BullModule.registerQueue({ name: 'scheduled-messages' }),
  ],
  controllers: [MessagesController],
  providers: [
    MessagesService,
    ScheduledMessagesProcessor,
    FriendsMapService,
    GamesService,
    MusicService,
  ],
  exports: [MessagesService, FriendsMapService],
})
export class MessagesModule {}
