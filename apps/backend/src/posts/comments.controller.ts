import {
  Controller,
  Post,
  Get,
  Delete,
  Body,
  Param,
  Query,
  UseGuards,
  UseInterceptors,
  UploadedFile,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { ApiTags, ApiOperation, ApiBearerAuth, ApiConsumes } from '@nestjs/swagger';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { CommentsService } from './comments.service';
import { CreateCommentDto } from './dto/create-comment.dto';

@ApiTags('Comments')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('comments')
export class CommentsController {
  constructor(private commentsService: CommentsService) {}

  @Post()
  @ApiOperation({ summary: 'Post a comment (text or photo from camera roll)' })
  @ApiConsumes('multipart/form-data')
  @UseInterceptors(FileInterceptor('image'))
  async createComment(
    @CurrentUser() user: any,
    @Body() dto: CreateCommentDto,
    @UploadedFile() image?: Express.Multer.File,
  ) {
    return this.commentsService.createComment(user.id, dto, image);
  }

  @Get()
  @ApiOperation({ summary: 'Get comments for a post or reel' })
  async getComments(
    @Query('postId') postId?: string,
    @Query('reelId') reelId?: string,
    @Query('cursor') cursor?: string,
    @Query('limit') limit = 20,
  ) {
    return this.commentsService.getComments(postId, reelId, cursor, +limit);
  }

  @Delete(':id')
  @ApiOperation({ summary: 'Delete a comment' })
  async deleteComment(@Param('id') id: string, @CurrentUser() user: any) {
    return this.commentsService.deleteComment(id, user.id);
  }
}
