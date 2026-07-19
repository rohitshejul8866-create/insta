import {
  Controller, Post, Get, Delete, Patch, Body, Param, Query,
  UseGuards, UseInterceptors, UploadedFiles, UploadedFile,
  DefaultValuePipe, ParseIntPipe,
} from '@nestjs/common';
import { FileFieldsInterceptor } from '@nestjs/platform-express';
import { ApiTags, ApiOperation, ApiBearerAuth, ApiConsumes } from '@nestjs/swagger';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { ReelsService } from './reels.service';
import { CreateReelDto } from './dto/create-reel.dto';

@ApiTags('Reels')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('reels')
export class ReelsController {
  constructor(private reelsService: ReelsService) {}

  @Post()
  @ApiOperation({ summary: 'Upload a reel (video up to 20 min, optional trial mode, AI translation)' })
  @ApiConsumes('multipart/form-data')
  @UseInterceptors(FileFieldsInterceptor([
    { name: 'video', maxCount: 1 },
    { name: 'thumbnail', maxCount: 1 },
  ]))
  async createReel(
    @CurrentUser() user: any,
    @Body() dto: CreateReelDto,
    @UploadedFiles() files: { video?: Express.Multer.File[]; thumbnail?: Express.Multer.File[] },
  ) {
    const videoFile = files.video?.[0];
    if (!videoFile) throw new Error('Video file is required.');
    return this.reelsService.createReel(user.id, dto, videoFile, files.thumbnail?.[0]);
  }

  @Get('feed')
  @ApiOperation({ summary: 'Get reel feed (following + algorithmic picks)' })
  async getFeed(
    @CurrentUser() user: any,
    @Query('cursor') cursor?: string,
    @Query('limit', new DefaultValuePipe(10), ParseIntPipe) limit: number = 10,
  ) {
    return this.reelsService.getReelFeed(user.id, cursor, limit);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get single reel with translations' })
  async getReel(@Param('id') id: string, @CurrentUser() user: any) {
    return this.reelsService.getReel(id, user.id);
  }

  @Patch(':id/publish')
  @ApiOperation({ summary: 'Publish a draft reel to followers' })
  async publishReel(@Param('id') id: string, @CurrentUser() user: any) {
    return this.reelsService.publishReel(id, user.id);
  }

  @Post(':id/like')
  @ApiOperation({ summary: 'Like a reel' })
  async likeReel(@Param('id') id: string, @CurrentUser() user: any) {
    return this.reelsService.likeReel(id, user.id);
  }

  @Delete(':id')
  @ApiOperation({ summary: 'Delete a reel' })
  async deleteReel(@Param('id') id: string, @CurrentUser() user: any) {
    return this.reelsService.deleteReel(id, user.id);
  }
}
