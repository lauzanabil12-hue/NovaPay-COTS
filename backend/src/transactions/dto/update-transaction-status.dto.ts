import { IsNotEmpty, IsString, IsIn } from 'class-validator';

export class UpdateTransactionStatusDto {
  @IsNotEmpty()
  @IsString()
  @IsIn(['PENDING', 'SUCCESS', 'FAILED'])
  status: string;
}