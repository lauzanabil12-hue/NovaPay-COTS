import { IsOptional, IsString, IsInt, Min } from 'class-validator';
import { Type } from 'class-transformer';

export class QueryTransactionDto {
  @IsOptional()
  @IsString()
  status?: string; // contoh: PENDING, SUCCESS, FAILED

  @IsOptional()
  @IsString()
  type?: string; // contoh: INCOME, EXPENSE, TRANSFER, TOPUP

  @IsOptional()
  @IsString()
  search?: string;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  page?: number = 1;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  limit?: number = 10;
}