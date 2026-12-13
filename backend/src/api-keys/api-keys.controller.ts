import { Body, Controller, Delete, Get, Param, Post, Req, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { ApiKeysService } from './api-keys.service';
import { CreateApiKeyDto } from './dto/create-api-key.dto';
import { MerchantGuard } from './merchant-guard';
import type { MerchantRequest } from './merchant-guard';
@ApiTags('API Keys') @ApiBearerAuth() @UseGuards(MerchantGuard) @Controller('api-keys')
export class ApiKeysController {
  constructor(private readonly keys: ApiKeysService) {}
  @Post() @ApiOperation({ summary: 'Buat API key; secret hanya ditampilkan sekali' })
  create(@Req() req: MerchantRequest, @Body() dto: CreateApiKeyDto) { return this.keys.create(req.merchantId, dto.name); }
  @Get() list(@Req() req: MerchantRequest) { return this.keys.list(req.merchantId); }
  @Delete(':id') revoke(@Req() req: MerchantRequest, @Param('id') id: string) { return this.keys.revoke(req.merchantId, id); }
}
