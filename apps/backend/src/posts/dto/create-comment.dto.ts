import { IsString, IsOptional, MaxLength } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class CreateCommentDto {
  @ApiProperty({ required: false })
  @IsOptional()
  @IsString()
  @MaxLength(1000)
  text?: string;

  @ApiProperty({ required: false })
  @IsOptional()
  @IsString()
  postId?: string;

  @ApiProperty({ required: false })
  @IsOptional()
  @IsString()
  reelId?: string;

  @ApiProperty({ required: false, description: 'Parent comment ID for threaded reply' })
  @IsOptional()
  @IsString()
  parentId?: string;
}
