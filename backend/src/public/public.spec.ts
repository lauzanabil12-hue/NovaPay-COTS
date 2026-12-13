import {
  ExecutionContext,
  INestApplication,
  ValidationPipe,
} from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { Prisma } from '../generated/prisma/client';
import request from 'supertest';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { PrismaModule } from '../prisma/prisma.module';
import { PrismaService } from '../prisma/prisma.service';
import { PublicModule } from './public.module';

describe('Landing page', () => {
  let app: INestApplication;
  const previous = process.env.INQUIRY_ADMIN_IDS;
  const id = '7d103118-ea67-4a75-8270-032c999a39df';
  const body = {
    name: ' Rina ',
    email: 'rina@example.org',
    message: 'Cara daftar?',
  };
  const db = {
    user: { count: jest.fn().mockResolvedValue(12) },
    apiKey: { count: jest.fn().mockResolvedValue(3) },
    inquiry: {
      create: jest.fn().mockResolvedValue({ id, status: 'NEW' }),
      findMany: jest.fn().mockResolvedValue([]),
      findUniqueOrThrow: jest.fn(),
      update: jest.fn().mockResolvedValue({ id, status: 'RESOLVED' }),
      delete: jest.fn().mockResolvedValue({ id }),
    },
  };

  beforeAll(async () => {
    process.env.INQUIRY_ADMIN_IDS = 'admin';
    const module = await Test.createTestingModule({
      imports: [PrismaModule, PublicModule],
    })
      .overrideProvider(PrismaService)
      .useValue(db)
      .overrideGuard(JwtAuthGuard)
      .useValue({
        canActivate(ctx: ExecutionContext) {
          const req = ctx.switchToHttp().getRequest();
          req.user = { id: req.headers.authorization };
          return true;
        },
      })
      .compile();
    app = module.createNestApplication();
    app.useGlobalPipes(
      new ValidationPipe({
        whitelist: true,
        forbidNonWhitelisted: true,
        transform: true,
      }),
    );
    await app.init();
  });

  afterAll(async () => {
    if (previous === undefined) delete process.env.INQUIRY_ADMIN_IDS;
    else process.env.INQUIRY_ADMIN_IDS = previous;
    await app.close();
  });

  it('caches only aggregate statistics', async () => {
    const http = request(app.getHttpServer());
    await http
      .get('/public/landing-stats')
      .expect(200, { users: 12, integrations: 3 });
    await http.get('/public/landing-stats').expect(200);
    expect(db.user.count).toHaveBeenCalledTimes(1);
    expect(db.apiKey.count).toHaveBeenCalledWith({
      where: { revokedAt: null },
    });
  });

  it('validates messages and throttles the sixth attempt', async () => {
    const send = (data: object) =>
      request(app.getHttpServer()).post('/inquiries').send(data);
    await send({ ...body, message: '  ' }).expect(400);
    await send({ ...body, email: 'invalid' }).expect(400);
    await send({ ...body, status: 'RESOLVED' }).expect(400);
    await send(body).expect(201, { id, status: 'NEW' });
    expect(db.inquiry.create).toHaveBeenCalledWith(
      expect.objectContaining({ data: { ...body, name: 'Rina' } }),
    );
    await send(body).expect(201);
    await send(body).expect(429);
    expect(db.inquiry.create).toHaveBeenCalledTimes(2);
  });

  it('restricts inbox access and handles missing records', async () => {
    const http = request(app.getHttpServer());
    await http.get('/inquiries').set('Authorization', 'merchant').expect(403);
    await http.get('/inquiries').set('Authorization', 'admin').expect(200, []);
    db.inquiry.findUniqueOrThrow.mockRejectedValueOnce(
      new Prisma.PrismaClientKnownRequestError('missing', {
        code: 'P2025',
        clientVersion: '6',
      }),
    );
    const path = '/inquiries/' + id;
    await http.get(path).set('Authorization', 'admin').expect(404);
    await http
      .patch(path)
      .set('Authorization', 'admin')
      .send({ status: 'bad' })
      .expect(400);
    await http
      .patch(path)
      .set('Authorization', 'admin')
      .send({ status: 'RESOLVED' })
      .expect(200, { id, status: 'RESOLVED' });
    await http.delete(path).set('Authorization', 'admin').expect(200, { id });
  });
});
