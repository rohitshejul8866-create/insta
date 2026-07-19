import { IsString, IsOptional, IsBoolean, IsEnum, MaxLength } from 'class-validator';
import { Transform } from 'class-transformer';
import { ApiProperty } from '@nestjs/swagger';

export class CreateStoryDto {
  @ApiProperty({ required: false, enum: ['STANDARD', 'INSTANT'] })
  @IsOptional()
  @IsEnum(['STANDARD', 'INSTANT'])
  storyType?: 'STANDARD' | 'INSTANT';

  @ApiProperty({ required: false })
  @IsOptional()
  @IsString()
  @MaxLength(300)
  caption?: string;

  @ApiProperty({ required: false, description: 'AI restyle prompt for generative background styling' })
  @IsOptional()
  @IsString()
  @MaxLength(500)
  aiRestylePrompt?: string;

  @ApiProperty({ required: false, description: 'Conversation ID for Instant (DM story)' })
  @IsOptional()
  @IsString()
  conversationId?: string;

  @ApiProperty({ required: false, description: 'Allow recipient to screenshot (Instant only)' })
  @IsOptional()
  @Transform(({ value }) => value === 'true' || value === true)
  @IsBoolean()
  allowScreenshot?: boolean;
}
