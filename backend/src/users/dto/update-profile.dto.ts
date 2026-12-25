import { IsEmail, IsNotEmpty, IsOptional, IsString, MinLength } from 'class-validator';

/** PATCH /users/profile — semua field opsional, minimal satu harus diisi. */
export class UpdateProfileDto {
  @IsOptional()
  @IsString()
  @IsNotEmpty({ message: 'Nama tidak boleh kosong' })
  name?: string;

  @IsOptional()
  @IsEmail({}, { message: 'Format email tidak valid' })
  email?: string;
}

/** PATCH /users/password */
export class ChangePasswordDto {
  @IsString()
  @IsNotEmpty({ message: 'Password lama tidak boleh kosong' })
  currentPassword: string;

  @IsString()
  @MinLength(8, { message: 'Password baru minimal 8 karakter' })
  newPassword: string;
}
