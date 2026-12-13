import { Test, TestingModule } from '@nestjs/testing';
import { TransactionsService } from './transactions.service';
import { TransactionsController } from './transactions.controller';
import { PrismaService } from '../prisma/prisma.service';
import { LlmService } from '../llm/llm.service';

describe('TransactionsModule', () => {
  let controller: TransactionsController;
  let service: TransactionsService;

  const mockPrismaService = {
    transaction: {
      findMany: jest.fn(),
      count: jest.fn(),
      aggregate: jest.fn(),
      update: jest.fn(),
    },
  };

  const mockLlmService = {
    generateInsight: jest.fn().mockResolvedValue('Ringkasan transaksi stabil.'),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [TransactionsController],
      providers: [
        TransactionsService,
        { provide: PrismaService, useValue: mockPrismaService },
        { provide: LlmService, useValue: mockLlmService },
      ],
    }).compile();

    controller = module.get<TransactionsController>(TransactionsController);
    service = module.get<TransactionsService>(TransactionsService);
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
    expect(service).toBeDefined();
  });

  it('should return paginated transaction structure', async () => {
    const result = await controller.findAll({ page: 1, limit: 10 });
    expect(result).toHaveProperty('data');
    expect(result).toHaveProperty('meta');
    expect(result.meta.page).toBe(1);
  });

  it('should return summary metrics', async () => {
    const summary = await controller.getSummary();
    expect(summary).toHaveProperty('totalIncome');
    expect(summary).toHaveProperty('totalExpense');
    expect(summary).toHaveProperty('totalTransactions');
  });

  it('should update transaction status', async () => {
    const res = await controller.updateStatus('tx-001', { status: 'SUCCESS' });
    expect(res.id).toBe('tx-001');
    expect(res.status).toBe('SUCCESS');
  });
});