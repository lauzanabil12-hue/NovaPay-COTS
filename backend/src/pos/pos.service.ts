
import {
  Injectable,
  BadRequestException,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { LlmService } from '../llm/llm.service';
import { CheckoutPosDto } from './dto/checkout-pos.dto';

@Injectable()
export class PosService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly llmService: LlmService,
  ) {}

  async generatePromo(cart: any[]): Promise<string> {
    const systemPrompt = `
      Kamu adalah asisten AI untuk aplikasi kasir NovaPay.
      Tugasmu memberikan rekomendasi bundling produk dan ide promosi
      berdasarkan isi keranjang pelanggan.
      Berikan rekomendasi yang menarik, realistis, dan mudah diterapkan.
      Gunakan bahasa Indonesia yang santai dan jelas.
    `;

    const userPrompt = `
      Berikut isi keranjang pelanggan:
      ${JSON.stringify(cart)}

      Berikan:
      1. Rekomendasi bundling produk.
      2. Ide diskon atau promo yang cocok.
      3. Contoh kalimat promosi singkat untuk pelanggan.
    `;

    return this.llmService.generateInsight(systemPrompt, userPrompt);
  }

  async checkout(dto: CheckoutPosDto) {
    if (!dto.items.length) {
      throw new BadRequestException('Keranjang tidak boleh kosong');
    }

    return this.prisma.$transaction(async (tx) => {
      let total = 0;

      const transactionItems: {
        productId: string;
        quantity: number;
        price: number;
      }[] = [];

      for (const item of dto.items) {
        const product = await tx.product.findUnique({
          where: { id: item.productId },
        });

        if (!product) {
          throw new NotFoundException(
            `Produk ${item.productId} tidak ditemukan`,
          );
        }

        if (product.stock < item.quantity) {
          throw new BadRequestException(
            `Stok ${product.name} tidak mencukupi`,
          );
        }

        total += product.price * item.quantity;

        transactionItems.push({
          productId: product.id,
          quantity: item.quantity,
          price: product.price,
        });
      }

      if (dto.payment < total) {
        throw new BadRequestException('Pembayaran tidak mencukupi');
      }

      for (const item of transactionItems) {
        await tx.product.update({
          where: { id: item.productId },
          data: {
            stock: {
              decrement: item.quantity,
            },
          },
        });
      }

      const transaction = await tx.posTransaction.create({
        data: {
          total,
          payment: dto.payment,
          change: dto.payment - total,
          items: {
            create: transactionItems,
          },
        },
        include: {
          items: {
            include: {
              product: true,
            },
          },
        },
      });

      return {
        message: 'Checkout berhasil',
        transaction,
      };
    });
  }
}
