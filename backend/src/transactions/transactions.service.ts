import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { LlmService } from '../llm/llm.service';
import { QueryTransactionDto } from './dto/query-transaction.dto';
import { UpdateTransactionStatusDto } from './dto/update-transaction-status.dto';

@Injectable()
export class TransactionsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly llmService: LlmService,
  ) {}

  private async ensureSeeded() {
    const count = await this.prisma.transaction.count();
    if (count > 0) return;

    const now = new Date();
    const hoursAgo = (h: number) => new Date(now.getTime() - h * 3600 * 1000);
    const daysAgo = (d: number) => new Date(now.getTime() - d * 24 * 3600 * 1000);

    await this.prisma.transaction.createMany({
      data: [
        {
          title: 'Top Up Saldo via Virtual Account BCA',
          description: 'Isi saldo akun NovaPay',
          recipientOrSender: 'BCA Virtual Account',
          reference: 'INV-20261214-001',
          type: 'TOPUP',
          amount: 1500000,
          status: 'SUCCESS',
          createdAt: hoursAgo(2),
        },
        {
          title: 'Pembayaran Tagihan Listrik PLN',
          description: 'Token & tagihan listrik bulanan',
          recipientOrSender: 'PLN Prepaid',
          reference: 'INV-20261214-002',
          type: 'PAYMENT',
          amount: 250000,
          status: 'SUCCESS',
          createdAt: hoursAgo(5),
        },
        {
          title: 'Transfer ke Azka Pratama',
          description: 'Patungan makan siang tim',
          recipientOrSender: 'Azka Pratama',
          reference: 'TRF-20261213-003',
          type: 'TRANSFER',
          amount: 75000,
          status: 'SUCCESS',
          createdAt: daysAgo(1),
        },
        {
          title: 'Pembayaran Merchant Kopi Kenangan',
          description: 'Pembayaran QRIS merchant',
          recipientOrSender: 'Kopi Kenangan Bandung',
          reference: 'PAY-20261212-004',
          type: 'PAYMENT',
          amount: 42000,
          status: 'PENDING',
          createdAt: daysAgo(2),
        },
        {
          title: 'Top Up Saldo via Mandiri',
          description: 'Transfer masuk saldo utama',
          recipientOrSender: 'Bank Mandiri',
          reference: 'INV-20261205-005',
          type: 'TOPUP',
          amount: 2000000,
          status: 'SUCCESS',
          createdAt: daysAgo(9),
        },
      ],
    });
  }

  async findAll(query: QueryTransactionDto) {
    await this.ensureSeeded();

    const page = Number(query.page) || 1;
    const limit = Number(query.limit) || 10;
    const skip = (page - 1) * limit;
    const { status, type, search } = query;

    const where: any = {};

    if (status && status.toLowerCase() !== 'all') {
      where.status = status.toUpperCase();
    }

    if (type && type.toLowerCase() !== 'all') {
      const normalized = type.toUpperCase();
      if (normalized === 'PEMBAYARAN') {
        where.type = { in: ['PAYMENT', 'EXPENSE'] };
      } else if (normalized === 'TOPUP') {
        where.type = { in: ['TOPUP', 'INCOME'] };
      } else {
        where.type = normalized;
      }
    }

    if (search && search.trim()) {
      const keyword = search.trim();
      where.OR = [
        { title: { contains: keyword, mode: 'insensitive' } },
        { description: { contains: keyword, mode: 'insensitive' } },
        { recipientOrSender: { contains: keyword, mode: 'insensitive' } },
        { reference: { contains: keyword, mode: 'insensitive' } },
      ];
    }

    const [data, total] = await Promise.all([
      this.prisma.transaction.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        skip,
        take: limit,
      }),
      this.prisma.transaction.count({ where }),
    ]);

    return {
      data,
      meta: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
        filters: { status, type, search },
      },
    };
  }

  async getSummary() {
    await this.ensureSeeded();

    const transactions = await this.prisma.transaction.findMany();

    const now = new Date();
    const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const startOfWeek = new Date(startOfToday);
    startOfWeek.setDate(startOfToday.getDate() - startOfToday.getDay());
    const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);

    let today = 0;
    let thisWeek = 0;
    let thisMonth = 0;
    let totalIncome = 0;
    let totalExpense = 0;

    for (const tx of transactions) {
      if (tx.status === 'FAILED') continue;

      const createdAt = new Date(tx.createdAt);
      const upperType = tx.type.toUpperCase();
      const isIncome = upperType === 'INCOME' || upperType === 'TOPUP' || upperType === 'TOP_UP';

      if (isIncome) {
        totalIncome += tx.amount;
      } else {
        totalExpense += tx.amount;
      }

      if (createdAt >= startOfToday) {
        today += tx.amount;
      }
      if (createdAt >= startOfWeek) {
        thisWeek += tx.amount;
      }
      if (createdAt >= startOfMonth) {
        thisMonth += tx.amount;
      }
    }

    return {
      today,
      thisWeek,
      thisMonth,
      totalIncome,
      totalExpense,
      netBalance: totalIncome - totalExpense,
      totalTransactions: transactions.length,
    };
  }

  async getAiSummary() {
    const summary = await this.getSummary();
    const recentTx = await this.prisma.transaction.findMany({
      orderBy: { createdAt: 'desc' },
      take: 5,
    });

    if (!process.env.GROQ_API_KEY) {
      return {
        insight: `Total pemasukan tercatat Rp${summary.totalIncome.toLocaleString('id-ID')} dan pengeluaran Rp${summary.totalExpense.toLocaleString('id-ID')} dari ${summary.totalTransactions} transaksi.`,
        source: 'local-summary',
      };
    }

    const txContext = recentTx
      .map((t) => `${t.title} (${t.type}, Rp${t.amount}, status: ${t.status})`)
      .join('; ');

    const systemPrompt =
      'Kamu adalah asisten analis keuangan NovaPay. Berikan ringkasan arus kas singkat dan soroti jika ada transaksi PENDING/anomali (maksimal 2 kalimat) dalam Bahasa Indonesia.';
    const userPrompt = `Data ringkasan: Pemasukan Rp${summary.totalIncome}, Pengeluaran Rp${summary.totalExpense}, Total transaksi ${summary.totalTransactions}. Transaksi terbaru: ${txContext}.`;

    const insight = await this.llmService.generateInsight(
      systemPrompt,
      userPrompt,
    );
    return { insight, source: 'ai' };
  }

  async updateStatus(id: string, dto: UpdateTransactionStatusDto) {
    const existing = await this.prisma.transaction.findUnique({ where: { id } });
    if (!existing) {
      throw new NotFoundException(`Transaksi dengan ID ${id} tidak ditemukan`);
    }

    return this.prisma.transaction.update({
      where: { id },
      data: { status: dto.status.toUpperCase() },
    });
  }
}