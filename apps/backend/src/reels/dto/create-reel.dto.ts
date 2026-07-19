import { IsString, IsOptional, IsBoolean, IsArray, ArrayMaxSize, IsEnum, MaxLength } from 'class-validator';
import { Transform, Type } from 'class-transformer';
import { ApiProperty } from '@nestjs/swagger';

export class CreateReelDto {
  @ApiProperty({ required: false })
  @IsOptional()
  @IsString()
  @MaxLength(150)
  title?: string;

  @ApiProperty({ required: false })
  @IsOptional()
  @IsString()
  @MaxLength(2200)
  caption?: string;

  @ApiProperty({ required: false })
  @IsOptional()
  @Transform(({ value }) => { try { return JSON.parse(value); } catch { return []; } })
  @IsArray()
  @ArrayMaxSize(5)
  hashtags?: string[];

  @ApiProperty({ required: false })
  @IsOptional()
  @Transform(({ value }) => { try { return JSON.parse(value); } catch { return []; } })
  @IsArray()
  topics?: string[];

  @ApiProperty({ required: false, enum: ['PUBLIC', 'FOLLOWERS_ONLY', 'PRIVATE'] })
  @IsOptional()
  @IsEnum(['PUBLIC', 'FOLLOWERS_ONLY', 'PRIVATE'])
  visibility?: 'PUBLIC' | 'FOLLOWERS_ONLY' | 'PRIVATE';

  @ApiProperty({ required: false, description: 'Publish as trial reel (non-followers first)' })
  @IsOptional()
  @Transform(({ value }) => value === 'true' || value === true)
  @IsBoolean()
  isTrialReel?: boolean;

  @ApiProperty({ required: false, description: 'Teleprompter script stored with reel' })
  @IsOptional()
  @IsString()
  teleprompterScript?: string;

  @ApiProperty({ required: false, description: 'BCP-47 language code of original audio' })
  @IsOptional()
  @IsString()
  originalLanguage?: string;

  @ApiProperty({ required: false, description: 'Languages to auto-translate audio into' })
  @IsOptional()
  @Transform(({ value }) => { try { return JSON.parse(value); } catch { return []; } })
  @IsArray()
  translateToLanguages?: string[];
}
