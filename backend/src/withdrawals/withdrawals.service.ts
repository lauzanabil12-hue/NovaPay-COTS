import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CreateWithdrawalDto } from './dto/create-withdrawal.dto';

@Injectable()
export class WithdrawalsService {
  private readonly adminFee = 3500;

  constructor(private readonly prisma: PrismaService) {}

  async create(userId: string, dto: CreateWithdrawalDto) {
    return this.prisma.$transaction(async (tx) => {
      const wallet = await tx.wallet.upsert({
        where: { userId },
        update: {},
        create: { userId, balance: 0 },
      });

      const totalAmount = dto.amount + this.adminFee;

      const debit = await tx.wallet.updateMany({
        where: {
          id: wallet.id,
          balance: { gte: totalAmount },
        },
        data: {
          balance: { decrement: totalAmount },
        },
      });

      if (debit.count !== 1) {
        throw new BadRequestException(
          'Saldo tidak mencukupi untuk penarikan dan biaya admin.',
        );
      }

      return tx.withdrawal.create({
        data: {
          userId,
          walletId: wallet.id,
          amount: dto.amount,
          adminFee: this.adminFee,
          totalAmount,
          bankName: dto.bankName,
          accountNumber: dto.accountNumber,
          accountHolder: dto.accountHolder,
        },
      });
    });
  }

  async findAll(userId: string) {
    return this.prisma.withdrawal.findMany({
      where: { userId },
      orderBy: { createdAt: 'desc' },
    });
  }

  async findOne(userId: string, id: string) {
    const withdrawal = await this.prisma.withdrawal.findFirst({
      where: { id, userId },
    });

    if (!withdrawal) {
      throw new NotFoundException(
        'Data penarikan tidak ditemukan.',
      );
    }

    return withdrawal;
  }

  async cancel(userId: string, id: string) {
    return this.prisma.$transaction(async (tx) => {
      const withdrawal = await tx.withdrawal.findFirst({
        where: { id, userId },
      });

      if (!withdrawal) {
        throw new NotFoundException(
          'Data penarikan tidak ditemukan.',
        );
      }

      if (withdrawal.status !== 'PENDING') {
        throw new ConflictException(
          'Hanya penarikan pending yang dapat dibatalkan.',
        );
      }

      const result = await tx.withdrawal.updateMany({
        where: {
          id,
          userId,
          status: 'PENDING',
        },
        data: {
          status: 'CANCELLED',
        },
      });

      if (result.count !== 1) {
        throw new ConflictException(
          'Penarikan sudah diproses.',
        );
      }

      await tx.wallet.update({
        where: { id: withdrawal.walletId },
        data: {
          balance: {
            increment: withdrawal.totalAmount,
          },
        },
      });

      return tx.withdrawal.findUnique({
        where: { id },
      });
    });
  }
}
