import { CanActivate, ExecutionContext, Injectable, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import type { Request } from 'express';
export type MerchantRequest = Request & { merchantId: string };
@Injectable()
export class MerchantGuard implements CanActivate {
  constructor(private readonly jwt: JwtService) {}
  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest<MerchantRequest>();
    const token = request.headers.authorization?.match(/^Bearer (\S+)$/i)?.[1];
    if (!token || !process.env.JWT_SECRET) throw new UnauthorizedException('Token merchant diperlukan');
    try {
      const payload = await this.jwt.verifyAsync<{ sub?: string }>(token, { secret: process.env.JWT_SECRET });
      if (!payload.sub || typeof payload.sub !== 'string') throw new Error('sub invalid');
      request.merchantId = payload.sub;
      return true;
    } catch {
      throw new UnauthorizedException('Token merchant tidak valid');
    }
  }
}
