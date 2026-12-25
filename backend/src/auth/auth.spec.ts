import { BadRequestException, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { Test } from '@nestjs/testing';
import * as bcrypt from 'bcrypt';
import { AuthService } from './auth.service';
import { LlmService } from '../llm/llm.service';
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

  const llmMock = {
    generateInsight: jest.fn(),
  };

  beforeEach(async () => {
    jest.clearAllMocks();

    const moduleRef = await Test.createTestingModule({
      providers: [
        AuthService,
        { provide: PrismaService, useValue: prismaMock },
        { provide: JwtService, useValue: jwtMock },
        { provide: LlmService, useValue: llmMock },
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

  describe('aiSecurityCheck', () => {
    it('menilai password lemah dan memakai saran dari AI', async () => {
      llmMock.generateInsight.mockResolvedValue('Tambahkan simbol dan perpanjang password.');

      const result = await service.aiSecurityCheck({ password: 'password123' });

      expect(result.level).toBe('lemah');
      expect(result.source).toBe('ai');
      expect(result.advice).toBe('Tambahkan simbol dan perpanjang password.');
      expect(result.issues).toContain('mengandung kata yang umum dipakai sebagai password');
    });

    it('tidak pernah mengirim isi password ke AI', async () => {
      llmMock.generateInsight.mockResolvedValue('Saran apa pun.');

      await service.aiSecurityCheck({ password: 'SandiSuperRahasia#99' });

      const [systemPrompt, userPrompt] = llmMock.generateInsight.mock.calls[0];
      expect(systemPrompt).not.toContain('SandiSuperRahasia#99');
      expect(userPrompt).not.toContain('SandiSuperRahasia#99');
    });

    it('memberi nilai tinggi untuk password yang kuat', async () => {
      llmMock.generateInsight.mockResolvedValue('Sudah bagus.');

      const result = await service.aiSecurityCheck({ password: 'J7#vQm2!zPx9Lr4@' });

      expect(result.level).toBe('kuat');
      expect(result.score).toBeGreaterThanOrEqual(75);
    });

    it('jatuh ke saran lokal kalau AI gagal', async () => {
      llmMock.generateInsight.mockRejectedValue(new Error('GROQ_API_KEY belum dikonfigurasi'));

      const result = await service.aiSecurityCheck({ password: 'qwerty' });

      expect(result.source).toBe('fallback');
      expect(result.advice).toContain('Password tergolong lemah');
    });
  });
});
