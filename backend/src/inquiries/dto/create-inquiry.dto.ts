import { Transform } from 'class-transformer';
import { IsEmail, IsEnum, Length, MaxLength } from 'class-validator';
import { InquiryStatus } from '../../generated/prisma/client';
import { ApiProperty } from '@nestjs/swagger';

const Trim = () =>
  Transform(({ value }: { value: unknown }) =>
    typeof value === 'string' ? value.trim() : value,
  );

export class CreateInquiryDto {
  @ApiProperty()
  @Trim()
  @Length(1, 100, { message: 'Nama wajib diisi, maksimal 100 karakter.' })
  name!: string;

  @ApiProperty()
  @Trim()
  @IsEmail({}, { message: 'Alamat email tidak valid.' })
  @MaxLength(254)
  email!: string;

  @ApiProperty()
  @Trim()
  @Length(1, 2000, { message: 'Pesan wajib diisi, maksimal 2000 karakter.' })
  message!: string;
}

export class UpdateInquiryDto {
  @ApiProperty({ enum: InquiryStatus })
  @IsEnum(InquiryStatus)
  status!: InquiryStatus;
}
