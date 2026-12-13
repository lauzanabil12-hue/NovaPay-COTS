
import { Test, TestingModule } from '@nestjs/testing';
import { PosService } from './pos.service';
import { PrismaService } from '../prisma/prisma.service';
import { LlmService } from '../llm/llm.service';

describe('PosService', () => {
  let service: PosService;

  const mockPrismaService = {
    $transaction: jest.fn(),
  };

  const mockLlmService = {
    generateInsight: jest.fn(),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        PosService,
        {
          provide: PrismaService,
          useValue: mockPrismaService,
        },
        {
          provide: LlmService,
          useValue: mockLlmService,
        },
      ],
    }).compile();

    service = module.get<PosService>(PosService);
    jest.clearAllMocks();
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  it('should generate promo', async () => {
    mockLlmService.generateInsight.mockResolvedValue('Promo menarik');

    const result = await service.generatePromo([
      { name: 'Kopi', price: 12000, quantity: 2 },
    ]);

    expect(result).toBe('Promo menarik');
    expect(mockLlmService.generateInsight).toHaveBeenCalled();
  });

  it('should checkout successfully', async () => {
    const mockTx = {
      product: {
        findUnique: jest.fn().mockResolvedValue({
          id: 'product-1',
          name: 'Kopi',
          price: 10000,
          stock: 10,
        }),
        update: jest.fn().mockResolvedValue({}),
      },
      posTransaction: {
        create: jest.fn().mockResolvedValue({
          id: 'transaction-1',
          total: 20000,
          payment: 50000,
          change: 30000,
        }),
      },
    };

    mockPrismaService.$transaction.mockImplementation(
      async (callback) => callback(mockTx),
    );

    const result = await service.checkout({
      items: [{ productId: 'product-1', quantity: 2 }],
      payment: 50000,
    });

    expect(result.message).toBe('Checkout berhasil');
    expect(mockTx.product.update).toHaveBeenCalled();
    expect(mockTx.posTransaction.create).toHaveBeenCalled();
  });

  it('should reject insufficient payment', async () => {
    const mockTx = {
      product: {
        findUnique: jest.fn().mockResolvedValue({
          id: 'product-1',
          name: 'Kopi',
          price: 10000,
          stock: 10,
        }),
      },
    };

    mockPrismaService.$transaction.mockImplementation(
      async (callback) => callback(mockTx),
    );

    await expect(
      service.checkout({
        items: [{ productId: 'product-1', quantity: 2 }],
        payment: 10000,
      }),
    ).rejects.toThrow('Pembayaran tidak mencukupi');
  });

  it('should reject empty cart', async () => {
    await expect(
      service.checkout({
        items: [],
        payment: 50000,
      }),
    ).rejects.toThrow('Keranjang tidak boleh kosong');
  });
});
