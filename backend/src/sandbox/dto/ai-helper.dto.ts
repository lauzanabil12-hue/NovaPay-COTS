import { ApiProperty } from '@nestjs/swagger';
import { IsIn, IsOptional, IsString, Length } from 'class-validator';
export class AiHelperDto {
  @ApiProperty({ enum: ['curl', 'javascript'] })
  @IsIn(['curl', 'javascript']) language: 'curl' | 'javascript';
  @ApiProperty({ example: 'INVALID_API_KEY', required: false })
  @IsOptional() @IsString() @Length(1, 80) errorCode?: string;
}
