import {
  Controller, Get, Patch, Body, Query,
  UseGuards, DefaultValuePipe, ParseIntPipe,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { IsArray, IsOptional, IsString } from 'class-validator';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { FeedService } from './feed.service';

class UpdateAlgorithmDto {
  @IsOptional() @IsArray() @IsString({ each: true }) preferredTopics?: string[];
  @IsOptional() @IsArray() @IsString({ each: true }) blockedKeywords?: string[];
}

@ApiTags('Feed')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('feed')
export class FeedController {
  constructor(private feedService: FeedService) {}

  @Get()
  @ApiOperation({ summary: 'Get personalised "Your Algorithm" feed (posts)' })
  async getFeed(
    @CurrentUser() user: any,
    @Query('page', new DefaultValuePipe(1), ParseIntPipe) page: number = 1,
    @Query('limit', new DefaultValuePipe(20), ParseIntPipe) limit: number = 20,
  ) {
    return this.feedService.getFeed(user.id, page, limit);
  }

  @Patch('algorithm')
  @ApiOperation({ summary: 'Update preferred topics and blocked keywords for feed personalisation' })
  async updateAlgorithm(@CurrentUser() user: any, @Body() dto: UpdateAlgorithmDto) {
    return this.feedService.updateUserAlgorithmPreferences(
      user.id,
      dto.preferredTopics,
      dto.blockedKeywords,
    );
  }
}
