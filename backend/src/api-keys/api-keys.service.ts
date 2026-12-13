import { Injectable, NotFoundException, UnauthorizedException } from '@nestjs/common';
import { createHash, randomBytes } from 'node:crypto';
import { PrismaService } from '../prisma/prisma.service';
export const hashApiKey = (key: string) => createHash('sha256').update(key).digest('hex');
@Injectable()
export class ApiKeysService {
  constructor(private readonly prisma: PrismaService) {}
  async create(ownerId: string, name: string) {
    const secret = `np_test_${randomBytes(32).toString('base64url')}`;
    const record = await this.prisma.apiKey.create({ data: { ownerId, name: name.trim(), prefix: secret.slice(0, 16), keyHash: hashApiKey(secret) } });
    return { id: record.id, name: record.name, prefix: record.prefix, key: secret, createdAt: record.createdAt };
  }
  list(ownerId: string) {
    return this.prisma.apiKey.findMany({ where: { ownerId }, select: { id: true, name: true, prefix: true, createdAt: true, revokedAt: true, lastUsedAt: true }, orderBy: { createdAt: 'desc' } });
  }
  async revoke(ownerId: string, id: string) {
    const result = await this.prisma.apiKey.updateMany({ where: { id, ownerId, revokedAt: null }, data: { revokedAt: new Date() } });
    if (!result.count) throw new NotFoundException('API key aktif tidak ditemukan');
    return { id, revoked: true };
  }
  async validate(rawKey: string) {
    if (!rawKey?.startsWith('np_test_')) throw new UnauthorizedException('API key tidak valid');
    const key = await this.prisma.apiKey.findUnique({ where: { keyHash: hashApiKey(rawKey) } });
    if (!key || key.revokedAt) throw new UnauthorizedException('API key tidak valid atau sudah dicabut');
    await this.prisma.apiKey.update({ where: { id: key.id }, data: { lastUsedAt: new Date() } });
    return key;
  }
}
