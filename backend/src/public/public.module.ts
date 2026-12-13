import { Module } from '@nestjs/common';
import { CacheModule } from '@nestjs/cache-manager';
import { ThrottlerModule } from '@nestjs/throttler';
import { PublicController } from './public.controller';
import { InquiriesController } from '../inquiries/inquiries.controller';

@Module({
  imports: [
    CacheModule.register({ ttl: 60_000 }),
    ThrottlerModule.forRoot([{ ttl: 60_000, limit: 60 }]),
  ],
  controllers: [PublicController, InquiriesController],
})
export class PublicModule {}
