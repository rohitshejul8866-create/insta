import { IsString, IsOptional, IsDateString, MaxLength } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class SendMessageDto {
  @ApiProperty()
  @IsString()
  conversationId: string;

  @ApiProperty({ required: false })
  @IsOptional()
  @IsString()
  @MaxLength(4000)
  text?: string;

  @ApiProperty({ required: false })
  @IsOptional()
  @IsString()
  mediaUrl?: string;

  @ApiProperty({ required: false })
  @IsOptional()
  @IsString()
  replyToId?: string;

  @ApiProperty({
    required: false,
    description: 'ISO datetime for scheduled delivery. Leave empty for immediate send.',
  })
  @IsOptional()
  @IsDateString()
  scheduledFor?: string;
}
