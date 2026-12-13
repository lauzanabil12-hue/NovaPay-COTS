import {
  Body,
  CanActivate,
  Controller,
  Delete,
  ExecutionContext,
  Get,
  Injectable,
  NotFoundException,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  UseGuards,
  DefaultValuePipe,
  ParseIntPipe,
  Query,
  BadRequestException,
} from '@nestjs/common';
import { ApiBearerAuth } from '@nestjs/swagger';
import { Throttle, ThrottlerGuard } from '@nestjs/throttler';
import { Prisma } from '../generated/prisma/client';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { PrismaService } from '../prisma/prisma.service';
import { CreateInquiryDto, UpdateInquiryDto } from './dto/create-inquiry.dto';

@Injectable()
export class InquiryAdminGuard implements CanActivate {
  canActivate(context: ExecutionContext) {
    const { user } = context
      .switchToHttp()
      .getRequest<{ user: { id: string } }>();
    const ids = (process.env.INQUIRY_ADMIN_IDS ?? '')
      .split(',')
      .map((id) => id.trim());
    return !!user?.id && ids.includes(user.id);
  }
}

async function existing<T>(query: Promise<T>) {
  try {
    return await query;
  } catch (error) {
    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === 'P2025'
    ) {
      throw new NotFoundException('Pesan tidak ditemukan.');
    }
    throw error;
  }
}

@Controller('inquiries')
export class InquiriesController {
  constructor(private readonly prisma: PrismaService) {}

  @Post()
  @UseGuards(ThrottlerGuard)
  @Throttle({ default: { limit: 5, ttl: 60_000 } })
  create(@Body() data: CreateInquiryDto) {
    return this.prisma.inquiry.create({
      data,
      select: { id: true, status: true },
    });
  }

  @Get()
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard, InquiryAdminGuard)
  list(@Query('page', new DefaultValuePipe(1), ParseIntPipe) page: number) {
    if (page < 1 || page > 1_000_000)
      throw new BadRequestException('Halaman tidak valid.');
    return this.prisma.inquiry.findMany({
      orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
      take: 25,
      skip: (page - 1) * 25,
    });
  }

  @Get(':id')
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard, InquiryAdminGuard)
  detail(@Param('id', ParseUUIDPipe) id: string) {
    return existing(this.prisma.inquiry.findUniqueOrThrow({ where: { id } }));
  }

  @Patch(':id')
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard, InquiryAdminGuard)
  update(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() data: UpdateInquiryDto,
  ) {
    return existing(this.prisma.inquiry.update({ where: { id }, data }));
  }

  @Delete(':id')
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard, InquiryAdminGuard)
  remove(@Param('id', ParseUUIDPipe) id: string) {
    return existing(
      this.prisma.inquiry.delete({ where: { id }, select: { id: true } }),
    );
  }
}
