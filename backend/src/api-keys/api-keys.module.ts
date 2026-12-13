import { Module } from '@nestjs/common';
import { JwtModule } from '@nestjs/jwt';
import { ApiKeysController } from './api-keys.controller';
import { ApiKeysService } from './api-keys.service';
import { MerchantGuard } from './merchant-guard';
@Module({ imports: [JwtModule.register({})], controllers: [ApiKeysController], providers: [ApiKeysService, MerchantGuard], exports: [ApiKeysService, MerchantGuard, JwtModule] })
export class ApiKeysModule {}
