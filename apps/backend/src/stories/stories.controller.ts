import {
  Controller, Post, Get, Body, Param, Query,
  UseGuards, UseInterceptors, UploadedFile, HttpCode, HttpStatus,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { ApiTags, ApiOperation, ApiBearerAuth, ApiConsumes } from '@nestjs/swagger';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { StoriesService } from './stories.service';
import { CreateStoryDto } from './dto/create-story.dto';
import { IsString, MaxLength } from 'class-validator';

class AddCommentDto {
  @IsString()
  @MaxLength(500)
  text: string;
}

@ApiTags('Stories')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('stories')
export class StoriesController {
  constructor(private storiesService: StoriesService) {}

  @Post()
  @ApiOperation({ summary: 'Create a story or Instant (DM disappearing photo)' })
  @ApiConsumes('multipart/form-data')
  @UseInterceptors(FileInterceptor('file'))
  async createStory(
    @CurrentUser() user: any,
    @Body() dto: CreateStoryDto,
    @UploadedFile() file: Express.Multer.File,
  ) {
    return this.storiesService.createStory(user.id, dto, file);
  }

  @Get('user/:userId')
  @ApiOperation({ summary: "Get user's active stories" })
  async getStoriesByUser(@Param('userId') userId: string, @CurrentUser() user: any) {
    return this.storiesService.getStoriesByUser(userId, user.id);
  }

  @Post('instant/:id/view')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'View an Instant (disappears after first view)' })
  async viewInstant(@Param('id') id: string, @CurrentUser() user: any) {
    return this.storiesService.viewInstant(id, user.id);
  }

  @Post('instant/:id/screenshot')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Report screenshot of an Instant (triggers notification)' })
  async reportScreenshot(@Param('id') id: string, @CurrentUser() user: any) {
    return this.storiesService.reportScreenshot(id, user.id);
  }

  @Post(':id/comments')
  @ApiOperation({ summary: 'Post a public comment on a story' })
  async addComment(
    @Param('id') id: string,
    @CurrentUser() user: any,
    @Body() dto: AddCommentDto,
  ) {
    return this.storiesService.addStoryComment(id, user.id, dto.text);
  }

  @Get(':id/comments')
  @ApiOperation({ summary: 'Get public comments on a story' })
  async getComments(@Param('id') id: string) {
    return this.storiesService.getStoryComments(id);
  }
}
