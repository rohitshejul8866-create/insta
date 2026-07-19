import {
  IsString,
  IsOptional,
  IsArray,
  ArrayMaxSize,
  IsEnum,
  IsNumber,
  MaxLength,
} from 'class-validator';
import { Transform, Type } from 'class-transformer';
import { ApiProperty } from '@nestjs/swagger';

export class CreatePostDto {
  @ApiProperty({ required: false })
  @IsOptional()
  @IsString()
  @MaxLength(2200)
  caption?: string;

  @ApiProperty({ required: false, description: 'Per-slide captions (JSON array string)' })
  @IsOptional()
  @Transform(({ value }) => {
    try { return typeof value === 'string' ? JSON.parse(value) : value; } catch { return []; }
  })
  @IsArray()
  @ArrayMaxSize(20)
  slideCaptions?: string[];

  @ApiProperty({ required: false })
  @IsOptional()
  @Transform(({ value }) => {
    try { return typeof value === 'string' ? JSON.parse(value) : value; } catch { return []; }
  })
  @IsArray()
  @ArrayMaxSize(5, { message: 'Maximum 5 hashtags allowed.' })
  hashtags?: string[];

  @ApiProperty({ required: false })
  @IsOptional()
  @Transform(({ value }) => {
    try { return typeof value === 'string' ? JSON.parse(value) : value; } catch { return []; }
  })
  @IsArray()
  topics?: string[];

  @ApiProperty({ required: false, enum: ['PUBLIC', 'FOLLOWERS_ONLY', 'PRIVATE'] })
  @IsOptional()
  @IsEnum(['PUBLIC', 'FOLLOWERS_ONLY', 'PRIVATE'])
  visibility?: 'PUBLIC' | 'FOLLOWERS_ONLY' | 'PRIVATE';

  @ApiProperty({ required: false })
  @IsOptional()
  @IsString()
  locationName?: string;

  @ApiProperty({ required: false })
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  latitude?: number;

  @ApiProperty({ required: false })
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  longitude?: number;
}
