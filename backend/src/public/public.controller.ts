import { Controller, Get, UseGuards, UseInterceptors } from '@nestjs/common';
import { CacheInterceptor, CacheKey } from '@nestjs/cache-manager';
import { ThrottlerGuard } from '@nestjs/throttler';
import { PrismaService } from '../prisma/prisma.service';

@Controller('public')
export class PublicController {
  constructor(private readonly prisma: PrismaService) {}

  @Get('landing-stats')
  @UseGuards(ThrottlerGuard)
  @UseInterceptors(CacheInterceptor)
  @CacheKey('landing-stats')
  async stats() {
    const [users, integrations] = await Promise.all([
      this.prisma.user.count(),
      this.prisma.apiKey.count({ where: { revokedAt: null } }),
    ]);
    return { users, integrations };
  }
}
