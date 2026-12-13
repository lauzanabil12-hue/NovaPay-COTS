import { Body, Controller, Headers, Post, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiHeader, ApiOperation, ApiSecurity, ApiTags } from '@nestjs/swagger';
import { MerchantGuard } from '../api-keys/merchant-guard';
import { AiHelperDto } from './dto/ai-helper.dto';
import { SimulatePaymentDto } from './dto/simulate-payment.dto';
import { SandboxService } from './sandbox.service';
@ApiTags('Sandbox') @Controller('sandbox')
export class SandboxController {
  constructor(private readonly sandbox: SandboxService) {}
  @Post('simulate') @ApiSecurity('api-key') @ApiHeader({ name: 'x-api-key', required: true })
  @ApiOperation({ summary: 'Simulasi pembayaran tanpa mutasi saldo atau transaksi nyata' })
  simulate(@Headers('x-api-key') rawKey: string, @Body() dto: SimulatePaymentDto) { return this.sandbox.simulate(rawKey, dto); }
  @Post('ai-helper') @UseGuards(MerchantGuard) @ApiBearerAuth()
  helper(@Body() dto: AiHelperDto) { return this.sandbox.helper(dto); }
}
