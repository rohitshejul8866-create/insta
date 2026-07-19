import { Controller, Get, Query, UseGuards, DefaultValuePipe, ParseIntPipe } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { SearchService } from './search.service';

@ApiTags('Search')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('search')
export class SearchController {
  constructor(private searchService: SearchService) {}

  @Get()
  @ApiOperation({ summary: 'Search posts, reels, and users by keyword/caption text' })
  async search(
    @Query('q') query: string,
    @Query('type') type?: string,
    @Query('page', new DefaultValuePipe(1), ParseIntPipe) page: number = 1,
    @Query('limit', new DefaultValuePipe(20), ParseIntPipe) limit: number = 20,
  ) {
    return this.searchService.search(query, type, page, limit);
  }

  @Get('trending')
  @ApiOperation({ summary: 'Get trending hashtags' })
  async trending(@Query('limit', new DefaultValuePipe(20), ParseIntPipe) limit: number = 20) {
    return this.searchService.getTrendingHashtags(limit);
  }

  @Get('suggestions')
  @ApiOperation({ summary: 'Get suggested users to follow' })
  async suggestions(
    @CurrentUser() user: any,
    @Query('limit', new DefaultValuePipe(10), ParseIntPipe) limit: number = 10,
  ) {
    return this.searchService.getSuggestedUsers(user.id, limit);
  }
}
