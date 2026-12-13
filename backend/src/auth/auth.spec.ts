import { BadRequestException, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { Test } from '@nestjs/testing';
import * as bcrypt from 'bcrypt';
import { AuthService } from './auth.service';
import { PrismaService } from '../prisma/prisma.service';

describe('AuthService', () => {
  let service: AuthService;

  const prismaMock = {
    user: {
      findUnique: jest.fn(),
      create: jest.fn(),
    },
  };

  const jwtMock = {
    signAsync: jest.fn().mockResolvedValue('fake.jwt.token'),
  };

  beforeEach(async () => {
    jest.clearAllMocks();

    const moduleRef = await Test.createTestingModule({
      providers: [
        AuthService,
        { provide: PrismaService, useValue: prismaMock },
        { provide: JwtService, useValue: jwtMock },
      ],
    }).compile();

    service = moduleRef.get(AuthService);
  });

  describe('register', () => {
    it('menyimpan user baru dengan password ter-hash dan tanpa mengembalikan password', async () => {
      prismaMock.user.findUnique.mockResolvedValue(null);
      prismaMock.user.create.mockResolvedValue({
        id: 'user-1',
        name: 'User Test',
        email: 'user@novapay.test',
        createdAt: new Date(),
        updatedAt: new Date(),
      });

      const result = await service.register({
        name: 'User Test',
        email: 'user@novapay.test',
        password: 'rahasia123',
      });

      const createArgs = prismaMock.user.create.mock.calls[0][0];
      expect(createArgs.data.password).not.toBe('rahasia123');
      await expect(
        bcrypt.compare('rahasia123', createArgs.data.password),
      ).resolves.toBe(true);
      expect(result.user).not.toHaveProperty('password');
    });

    it('menolak email yang sudah terdaftar', async () => {
      prismaMock.user.findUnique.mockResolvedValue({ id: 'user-1' });

      await expect(
        service.register({
          name: 'User Test',
          email: 'user@novapay.test',
          password: 'rahasia123',
        }),
      ).rejects.toBeInstanceOf(BadRequestException);
    });
  });

  describe('login', () => {
    it('mengembalikan access_token dan data user saat password cocok', async () => {
      const hashed = await bcrypt.hash('rahasia123', 10);
      prismaMock.user.findUnique.mockResolvedValue({
        id: 'user-1',
        name: 'User Test',
        email: 'user@novapay.test',
        password: hashed,
      });

      const result = await service.login({
        email: 'user@novapay.test',
        password: 'rahasia123',
      });

      expect(result.access_token).toBe('fake.jwt.token');
      expect(result.user).toEqual({
        id: 'user-1',
        name: 'User Test',
        email: 'user@novapay.test',
      });
      expect(jwtMock.signAsync).toHaveBeenCalledWith({
        sub: 'user-1',
        email: 'user@novapay.test',
      });
    });

    it('menolak password yang salah', async () => {
      prismaMock.user.findUnique.mockResolvedValue({
        id: 'user-1',
        name: 'User Test',
        email: 'user@novapay.test',
        password: await bcrypt.hash('rahasia123', 10),
      });

      await expect(
        service.login({ email: 'user@novapay.test', password: 'salah' }),
      ).rejects.toBeInstanceOf(UnauthorizedException);
    });

    it('menolak email yang tidak terdaftar', async () => {
      prismaMock.user.findUnique.mockResolvedValue(null);

      await expect(
        service.login({ email: 'unknown@novapay.test', password: 'rahasia123' }),
      ).rejects.toBeInstanceOf(UnauthorizedException);
    });
  });
});
