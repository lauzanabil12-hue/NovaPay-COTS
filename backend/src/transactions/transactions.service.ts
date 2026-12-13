import { Injectable } from '@nestjs/common';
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

  async findAll(query: QueryTransactionDto) {
    const { page = 1, limit = 10, status, type, search } = query;
    // TODO: Sambungkan ke this.prisma.transaction.findMany setelah schema.prisma Azka siap
    return {
      data: [],
      meta: {
        page,
        limit,
        total: 0,
        filters: { status, type, search },
      },
    };
  }

  async getSummary() {
    // TODO: Hitung total income, expense, dan jumlah transaksi dari Prisma
    return {
      totalIncome: 0,
      totalExpense: 0,
      netBalance: 0,
      totalTransactions: 0,
    };
  }

  async getAiSummary() {
    const summary = await this.getSummary();
    if (!process.env.GROQ_API_KEY) {
      return {
        insight: `Total pemasukan tercatat Rp${summary.totalIncome.toLocaleString('id-ID')} dan pengeluaran Rp${summary.totalExpense.toLocaleString('id-ID')} dari ${summary.totalTransactions} transaksi.`,
        source: 'local-summary',
      };
    }

    const systemPrompt =
      'Kamu adalah asisten analis keuangan NovaPay. Berikan ringkasan singkat (maksimal 2 kalimat) dalam Bahasa Indonesia.';
    const userPrompt = `Data transaksi saat ini: Pemasukan Rp${summary.totalIncome}, Pengeluaran Rp${summary.totalExpense}, Total transaksi ${summary.totalTransactions}.`;

    const insight = await this.llmService.generateInsight(
      systemPrompt,
      userPrompt,
    );
    return { insight, source: 'llm' };
  }

  async updateStatus(id: string, dto: UpdateTransactionStatusDto) {
    // TODO: Sambungkan ke this.prisma.transaction.update setelah schema.prisma Azka siap
    return {
      id,
      status: dto.status,
      updatedAt: new Date().toISOString(),
    };
  }
}