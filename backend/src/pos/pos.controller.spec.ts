
import { Test, TestingModule } from '@nestjs/testing';
import { PosController } from './pos.controller';
import { PosService } from './pos.service';

describe('PosController', () => {
  let controller: PosController;

  const mockPosService = {
    generatePromo: jest.fn(),
    checkout: jest.fn(),
  };

  beforeEach(async () => {
    jest.clearAllMocks();

    const module: TestingModule = await Test.createTestingModule({
      controllers: [PosController],
      providers: [
        {
          provide: PosService,
          useValue: mockPosService,
        },
      ],
    }).compile();

    controller = module.get<PosController>(PosController);
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });

  it('should return promo recommendations', async () => {
    const dto = {
      cart: [
        { name: 'Nasi Goreng', price: 15000, quantity: 2 },
      ],
    };

    mockPosService.generatePromo.mockResolvedValue(
      'Rekomendasi bundling berhasil dibuat.',
    );

    const result = await controller.generatePromo(dto);

    expect(result.message).toBe('Rekomendasi promosi berhasil dibuat');
    expect(result.recommendation).toContain('bundling');
  });

  it('should process checkout', async () => {
    const dto = {
      items: [{ productId: 'product-1', quantity: 2 }],
      payment: 40000,
    };

    mockPosService.checkout.mockResolvedValue({
      message: 'Checkout berhasil',
      transaction: { id: 'transaction-1' },
    });

    const result = await controller.checkout(dto);

    expect(result.message).toBe('Checkout berhasil');
    expect(mockPosService.checkout).toHaveBeenCalledWith(dto);
  });
});
