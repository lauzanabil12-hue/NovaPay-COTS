
import { Controller, Post, Body } from '@nestjs/common';
import { PosService } from './pos.service';
import { AiPromoDto } from './dto/ai-promo.dto';
import { CheckoutPosDto } from './dto/checkout-pos.dto';

@Controller('pos')
export class PosController {
  constructor(private readonly posService: PosService) {}

  @Post('ai-promo')
  async generatePromo(@Body() dto: AiPromoDto) {
    const result = await this.posService.generatePromo(dto.cart);

    return {
      message: 'Rekomendasi promosi berhasil dibuat',
      recommendation: result,
    };
  }

  @Post('checkout')
  async checkout(@Body() dto: CheckoutPosDto) {
    return this.posService.checkout(dto);
  }
}
