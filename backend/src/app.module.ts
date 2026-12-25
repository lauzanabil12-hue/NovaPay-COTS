import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { PublicModule } from './public/public.module';
import { AuthModule } from './auth/auth.module';
import { PrismaModule } from './prisma/prisma.module';
import { LlmModule } from './llm/llm.module';
import { ApiKeysModule } from './api-keys/api-keys.module';
import { SandboxModule } from './sandbox/sandbox.module';
import { DashboardModule } from './dashboard/dashboard.module';
import { ProductsModule } from './products/products.module';
import { PosModule } from './pos/pos.module';
import { WithdrawalsModule } from './withdrawals/withdrawals.module';
import { UsersModule } from './users/users.module';
import { TransactionsModule } from './transactions/transactions.module';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
    }),
    PrismaModule,
    PublicModule,
    LlmModule,
    AuthModule,
    UsersModule,
    ApiKeysModule,
    SandboxModule,
    DashboardModule,
    ProductsModule,
    PosModule,
    WithdrawalsModule,
    TransactionsModule,
  ],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}
