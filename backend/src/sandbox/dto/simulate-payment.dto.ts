import { ApiProperty } from '@nestjs/swagger';
import { IsInt, IsOptional, IsString, Length, Max, Min } from 'class-validator';
export class SimulatePaymentDto {
  @ApiProperty({ example: 10000, description: 'Nominal dalam rupiah' })
  @IsInt() @Min(1000) @Max(100000000) amount: number;
  @ApiProperty({ example: 'ORDER-001', required: false })
  @IsOptional() @IsString() @Length(1, 100) reference?: string;
}
