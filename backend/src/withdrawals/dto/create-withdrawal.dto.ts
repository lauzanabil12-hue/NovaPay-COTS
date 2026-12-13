import { Type } from 'class-transformer';
import {
  IsInt,
  IsString,
  Matches,
  Max,
  Min,
  MinLength,
  MaxLength,
} from 'class-validator';

export class CreateWithdrawalDto {
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(1000000000000)
  amount!: number;

  @IsString()
  @MinLength(2)
  @MaxLength(100)
  bankName!: string;

  @IsString()
  @Matches(/^[0-9]{6,20}$/)
  accountNumber!: string;

  @IsString()
  @MinLength(2)
  @MaxLength(100)
  accountHolder!: string;
}
