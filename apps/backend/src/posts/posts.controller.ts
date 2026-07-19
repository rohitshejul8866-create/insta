import {
  Controller,
  Get,
  Post,
  Patch,
  Delete,
  Body,
  Param,
  Query,
  UseGuards,
  UseInterceptors,
  UploadedFiles,
  ParseIntPipe,
  DefaultValuePipe,
} from '@nestjs/common';
import { FilesInterceptor } from '@nestjs/platform-express';
import { ApiTags, ApiOperation, ApiBearerAuth, ApiConsumes } from '@nestjs/swagger';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { PostsService } from './posts.service';
import { CreatePostDto } from './dto/create-post.dto';
import { UpdatePostDto } from './dto/update-post.dto';

@ApiTags('Posts')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('posts')
export class PostsController {
  constructor(private postsService: PostsService) {}

  @Post()
  @ApiOperation({ summary: 'Create a carousel post (up to 20 slides with per-slide captions)' })
  @ApiConsumes('multipart/form-data')
  @UseInterceptors(FilesInterceptor('files', 20))
  async createPost(
    @CurrentUser() user: any,
    @Body() dto: CreatePostDto,
    @UploadedFiles() files: Express.Multer.File[],
  ) {
    return this.postsService.createPost(user.id, dto, files);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get a single post with all slides' })
  async getPost(@Param('id') id: string, @CurrentUser() user: any) {
    return this.postsService.getPost(id, user.id);
  }

  @Patch(':id')
  @ApiOperation({ summary: 'Update post caption, visibility, hashtags' })
  async updatePost(
    @Param('id') id: string,
    @CurrentUser() user: any,
    @Body() dto: UpdatePostDto,
  ) {
    return this.postsService.updatePost(id, user.id, dto);
  }

  @Delete(':id')
  @ApiOperation({ summary: 'Delete a post' })
  async deletePost(@Param('id') id: string, @CurrentUser() user: any) {
    return this.postsService.deletePost(id, user.id);
  }

  @Post(':id/like')
  @ApiOperation({ summary: 'Like a post' })
  async likePost(@Param('id') id: string, @CurrentUser() user: any) {
    return this.postsService.likePost(id, user.id);
  }

  @Delete(':id/like')
  @ApiOperation({ summary: 'Unlike a post' })
  async unlikePost(@Param('id') id: string, @CurrentUser() user: any) {
    return this.postsService.unlikePost(id, user.id);
  }

  @Post(':id/bookmark')
  @ApiOperation({ summary: 'Bookmark a post' })
  async bookmarkPost(@Param('id') id: string, @CurrentUser() user: any) {
    return this.postsService.bookmarkPost(id, user.id);
  }

  @Get('user/:userId')
  @ApiOperation({ summary: 'Get all posts by a user (profile grid)' })
  async getUserPosts(
    @Param('userId') userId: string,
    @CurrentUser() user: any,
    @Query('page', new DefaultValuePipe(1), ParseIntPipe) page: number,
    @Query('limit', new DefaultValuePipe(12), ParseIntPipe) limit: number,
  ) {
    return this.postsService.getUserPosts(userId, user.id, page, limit);
  }
}
