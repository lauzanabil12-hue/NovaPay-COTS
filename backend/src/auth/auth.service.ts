import {
  BadRequestException,
  Injectable,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcrypt';
import { LlmService } from '../llm/llm.service';
import { PrismaService } from '../prisma/prisma.service';
import { AiSecurityCheckDto, LoginDto, RegisterDto } from './dto/auth.dto';
import { analyzePassword, buildFallbackAdvice, describeForAi } from './password-strength';

const SAFE_USER_SELECT = {
  id: true,
  name: true,
  email: true,
  createdAt: true,
  updatedAt: true,
} as const;

@Injectable()
export class AuthService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly jwtService: JwtService,
    private readonly llmService: LlmService,
  ) {}

  /** POST /auth/register */
  async register(dto: RegisterDto) {
    const existing = await this.prisma.user.findUnique({
      where: { email: dto.email },
    });

    if (existing) {
      throw new BadRequestException('Email sudah terdaftar. Silakan masuk.');
    }

    const hashedPassword = await bcrypt.hash(dto.password, 10);

    const user = await this.prisma.user.create({
      data: {
        name: dto.name,
        email: dto.email,
        password: hashedPassword,
      },
      select: SAFE_USER_SELECT,
    });

    return {
      message: 'Registrasi berhasil. Silakan masuk.',
      user,
    };
  }

  /** POST /auth/login */
  async login(dto: LoginDto) {
    const user = await this.prisma.user.findUnique({
      where: { email: dto.email },
    });

    if (!user) {
      throw new UnauthorizedException('Email atau password salah.');
    }

    const passwordMatch = await bcrypt.compare(dto.password, user.password);

    if (!passwordMatch) {
      throw new UnauthorizedException('Email atau password salah.');
    }

    const access_token = await this.jwtService.signAsync({
      sub: user.id,
      email: user.email,
    });

    return {
      access_token,
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
      },
    };
  }

  /** GET /auth/profile */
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

  /**
   * POST /auth/ai-security-check
   * Menilai kekuatan password lalu minta saran perbaikan ke AI.
   * Catatan keamanan: isi password TIDAK dikirim ke AI, hanya ciri-cirinya.
   */
  async aiSecurityCheck(dto: AiSecurityCheckDto) {
    const analysis = analyzePassword(dto.password);

    const systemPrompt = [
      'Kamu adalah penasihat keamanan akun aplikasi pembayaran NovaPay.',
      'Kamu hanya menerima ringkasan ciri sebuah password, bukan password-nya.',
      'Jawab dalam bahasa Indonesia, maksimal 3 kalimat, ramah dan konkret.',
      'Sebutkan apa yang perlu diperbaiki dan beri satu contoh pola password yang lebih aman.',
      'Jangan meminta atau menebak isi password pengguna.',
    ].join(' ');

    let advice: string;
    let source: 'ai' | 'fallback' = 'ai';

    try {
      advice = await this.llmService.generateInsight(systemPrompt, describeForAi(analysis));
    } catch {
      // AI tidak tersedia (API key kosong / rate limit) -> tetap beri saran lokal.
      advice = buildFallbackAdvice(analysis);
      source = 'fallback';
    }

    return {
      score: analysis.score,
      level: analysis.level,
      issues: analysis.issues,
      advice,
      source,
    };
  }
}
