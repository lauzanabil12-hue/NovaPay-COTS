import { ApiProperty } from '@nestjs/swagger';
import { IsString, Length } from 'class-validator';
export class CreateApiKeyDto {
  @ApiProperty({ example: 'Integrasi toko' })
  @IsString() @Length(1, 80) name: string;
}
