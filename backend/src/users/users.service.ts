import {
  BadRequestException,
  Injectable,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';
import * as bcrypt from 'bcrypt';
import { PrismaService } from '../prisma/prisma.service';
import { ChangePasswordDto, UpdateProfileDto } from './dto/update-profile.dto';

const SAFE_USER_SELECT = {
  id: true,
  name: true,
  email: true,
  createdAt: true,
  updatedAt: true,
} as const;

@Injectable()
export class UsersService {
  constructor(private readonly prisma: PrismaService) {}

  /** GET /users/profile */
  async getProfile(userId: string) {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: SAFE_USER_SELECT,
    });

    if (!user) {
      throw new NotFoundException('User tidak ditemukan.');
    }

    return user;
  }

  /** PATCH /users/profile */
  async updateProfile(userId: string, dto: UpdateProfileDto) {
    if (!dto.name && !dto.email) {
      throw new BadRequestException('Tidak ada data yang diubah. Isi nama atau email.');
    }

    // Pastikan email baru belum dipakai akun lain.
    if (dto.email) {
      const existing = await this.prisma.user.findUnique({
        where: { email: dto.email },
        select: { id: true },
      });

      if (existing && existing.id !== userId) {
        throw new BadRequestException('Email sudah dipakai akun lain.');
      }
    }

    const user = await this.prisma.user.update({
      where: { id: userId },
      data: {
        ...(dto.name ? { name: dto.name } : {}),
        ...(dto.email ? { email: dto.email } : {}),
      },
      select: SAFE_USER_SELECT,
    });

    return {
      message: 'Profil berhasil diperbarui.',
      user,
    };
  }

  /** PATCH /users/password */
  async changePassword(userId: string, dto: ChangePasswordDto) {
    const user = await this.prisma.user.findUnique({ where: { id: userId } });

    if (!user) {
      throw new NotFoundException('User tidak ditemukan.');
    }

    const passwordMatch = await bcrypt.compare(dto.currentPassword, user.password);

    if (!passwordMatch) {
      throw new UnauthorizedException('Password lama salah.');
    }

    if (dto.currentPassword === dto.newPassword) {
      throw new BadRequestException('Password baru harus berbeda dari password lama.');
    }

    await this.prisma.user.update({
      where: { id: userId },
      data: { password: await bcrypt.hash(dto.newPassword, 10) },
    });

    return { message: 'Password berhasil diubah. Silakan masuk lagi bila diminta.' };
  }
}
