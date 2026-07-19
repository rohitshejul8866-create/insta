import {
  Controller, Get, Post, Delete, Body, Param, Query,
  UseGuards, DefaultValuePipe, ParseIntPipe, HttpCode, HttpStatus,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { MessagesService } from './messages.service';
import { FriendsMapService } from './friends-map.service';
import { GamesService } from './games/games.service';
import { MusicService } from './music/music.service';
import { SendMessageDto } from './dto/send-message.dto';
import { CreateConversationDto } from './dto/create-conversation.dto';
import { IsBoolean, IsNumber, IsString } from 'class-validator';

class PinDto { @IsString() conversationId: string; }
class ReactionDto { @IsString() emoji: string; }
class LocationDto { @IsNumber() lat: number; @IsNumber() lng: number; }
class ToggleLocationDto { @IsBoolean() enabled: boolean; }
class StartGameDto { @IsString() conversationId: string; @IsString() gameType: string; }
class MakeMoveDto { move: any; }
class ShareTrackDto {
  @IsString() conversationId: string;
  @IsString() trackTitle: string;
  @IsString() artistName: string;
  previewUrl: string;
  albumArtUrl?: string;
  spotifyUrl?: string;
  appleMusicUrl?: string;
}

@ApiTags('Messages')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('messages')
export class MessagesController {
  constructor(
    private messagesService: MessagesService,
    private friendsMapService: FriendsMapService,
    private gamesService: GamesService,
    private musicService: MusicService,
  ) {}

  // ── Conversations ────────────────────────────────────────

  @Post('conversations')
  @ApiOperation({ summary: 'Create or get a DM conversation' })
  async createConversation(@CurrentUser() user: any, @Body() dto: CreateConversationDto) {
    return this.messagesService.createConversation(user.id, dto);
  }

  @Get('inbox')
  @ApiOperation({ summary: 'Get inbox (pinned first, then recent)' })
  async getInbox(@CurrentUser() user: any) {
    return this.messagesService.getInbox(user.id);
  }

  // ── Messages ─────────────────────────────────────────────

  @Post()
  @ApiOperation({ summary: 'Send a message (immediate or scheduled)' })
  async sendMessage(@CurrentUser() user: any, @Body() dto: SendMessageDto) {
    return this.messagesService.sendMessage(user.id, dto);
  }

  @Get('conversation/:conversationId')
  @ApiOperation({ summary: 'Get messages for a conversation (cursor paginated)' })
  async getMessages(
    @Param('conversationId') conversationId: string,
    @CurrentUser() user: any,
    @Query('cursor') cursor?: string,
    @Query('limit', new DefaultValuePipe(30), ParseIntPipe) limit: number = 30,
  ) {
    return this.messagesService.getMessages(conversationId, user.id, cursor, limit);
  }

  @Post(':id/react')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'React to a message with emoji' })
  async react(@Param('id') id: string, @CurrentUser() user: any, @Body() dto: ReactionDto) {
    return this.messagesService.addReaction(id, user.id, dto.emoji);
  }

  // ── Pin/Unpin ─────────────────────────────────────────────

  @Post('pin')
  @ApiOperation({ summary: 'Pin a conversation to top of inbox' })
  async pin(@CurrentUser() user: any, @Body() dto: PinDto) {
    return this.messagesService.pinConversation(user.id, dto.conversationId);
  }

  @Delete('pin/:conversationId')
  @ApiOperation({ summary: 'Unpin a conversation' })
  async unpin(@Param('conversationId') conversationId: string, @CurrentUser() user: any) {
    return this.messagesService.unpinConversation(user.id, conversationId);
  }

  // ── Friends Map ───────────────────────────────────────────

  @Get('map/friends')
  @ApiOperation({ summary: 'Get live locations of mutual friends (opt-in only)' })
  async getFriendsMap(@CurrentUser() user: any) {
    return this.friendsMapService.getMutualFriendsLocations(user.id);
  }

  @Post('map/location')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Update own real-time location for Friends Map' })
  async updateLocation(@CurrentUser() user: any, @Body() dto: LocationDto) {
    await this.friendsMapService.updateLocation(user.id, dto.lat, dto.lng);
  }

  @Post('map/toggle')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Toggle location sharing on/off' })
  async toggleLocation(@CurrentUser() user: any, @Body() dto: ToggleLocationDto) {
    await this.friendsMapService.toggleLocationSharing(user.id, dto.enabled);
    return { locationEnabled: dto.enabled };
  }

  // ── In-Chat Games ─────────────────────────────────────────

  @Post('games/start')
  @ApiOperation({ summary: 'Start an in-chat mini-game (TicTacToe, Chess, Trivia, WordleDuel)' })
  async startGame(@CurrentUser() user: any, @Body() dto: StartGameDto) {
    return this.gamesService.startGame(dto.conversationId, user.id, dto.gameType as any);
  }

  @Post('games/:gameId/move')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Make a move in an active game' })
  async makeMove(@Param('gameId') gameId: string, @CurrentUser() user: any, @Body() dto: MakeMoveDto) {
    return this.gamesService.makeMove(gameId, user.id, dto.move);
  }

  // ── Music Sharing ─────────────────────────────────────────

  @Post('music/share')
  @ApiOperation({ summary: 'Share a music track in a conversation with inline audio playback' })
  async shareMusic(@CurrentUser() user: any, @Body() dto: ShareTrackDto) {
    const { conversationId, ...track } = dto;
    return this.musicService.shareTrack(conversationId, user.id, track);
  }

  @Get('music/search')
  @ApiOperation({ summary: 'Search Spotify tracks for sharing' })
  async searchMusic(
    @Query('q') query: string,
    @Query('token') accessToken: string,
  ) {
    return this.musicService.searchTracks(query, accessToken);
  }
}
