import { IsString, MinLength } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class LoginDto {
  @ApiProperty({ example: 'john_doe or john@example.com' })
  @IsString()
  identifier: string;

  @ApiProperty()
  @IsString()
  @MinLength(8)
  password: string;
}
