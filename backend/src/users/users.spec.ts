import { BadRequestException, NotFoundException, UnauthorizedException } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import * as bcrypt from 'bcrypt';
import { PrismaService } from '../prisma/prisma.service';
import { UsersService } from './users.service';

describe('UsersService', () => {
  let service: UsersService;

  const prismaMock = {
    user: {
      findUnique: jest.fn(),
      update: jest.fn(),
    },
  };

  beforeEach(async () => {
    jest.clearAllMocks();

    const moduleRef = await Test.createTestingModule({
      providers: [UsersService, { provide: PrismaService, useValue: prismaMock }],
    }).compile();

    service = moduleRef.get(UsersService);
  });

  describe('getProfile', () => {
    it('mengembalikan profil tanpa password', async () => {
      prismaMock.user.findUnique.mockResolvedValue({
        id: 'user-1',
        name: 'User Test',
        email: 'user@example.com',
        createdAt: new Date(),
        updatedAt: new Date(),
      });

      const result = await service.getProfile('user-1');

      expect(result).not.toHaveProperty('password');
      expect(result.email).toBe('user@example.com');
    });

    it('menolak user yang tidak ada', async () => {
      prismaMock.user.findUnique.mockResolvedValue(null);

      await expect(service.getProfile('tidak-ada')).rejects.toThrow(NotFoundException);
    });
  });

  describe('updateProfile', () => {
    it('memperbarui nama dan email', async () => {
      prismaMock.user.findUnique.mockResolvedValue(null);
      prismaMock.user.update.mockResolvedValue({
        id: 'user-1',
        name: 'Nama Baru',
        email: 'baru@example.com',
        createdAt: new Date(),
        updatedAt: new Date(),
      });

      const result = await service.updateProfile('user-1', {
        name: 'Nama Baru',
        email: 'baru@example.com',
      });

      expect(result.user.name).toBe('Nama Baru');
      expect(prismaMock.user.update).toHaveBeenCalled();
    });

    it('menolak kalau tidak ada field yang diisi', async () => {
      await expect(service.updateProfile('user-1', {})).rejects.toThrow(BadRequestException);
      expect(prismaMock.user.update).not.toHaveBeenCalled();
    });

    it('menolak email yang sudah dipakai akun lain', async () => {
      prismaMock.user.findUnique.mockResolvedValue({ id: 'user-lain' });

      await expect(
        service.updateProfile('user-1', { email: 'dipakai@example.com' }),
      ).rejects.toThrow(BadRequestException);
      expect(prismaMock.user.update).not.toHaveBeenCalled();
    });

    it('memperbolehkan email yang sama dengan milik sendiri', async () => {
      prismaMock.user.findUnique.mockResolvedValue({ id: 'user-1' });
      prismaMock.user.update.mockResolvedValue({
        id: 'user-1',
        name: 'User Test',
        email: 'sama@example.com',
        createdAt: new Date(),
        updatedAt: new Date(),
      });

      await expect(
        service.updateProfile('user-1', { email: 'sama@example.com' }),
      ).resolves.toBeDefined();
    });
  });

  describe('changePassword', () => {
    it('menyimpan password baru dalam bentuk hash', async () => {
      const hashLama = await bcrypt.hash('PasswordLama#1', 10);
      prismaMock.user.findUnique.mockResolvedValue({ id: 'user-1', password: hashLama });
      prismaMock.user.update.mockResolvedValue({});

      await service.changePassword('user-1', {
        currentPassword: 'PasswordLama#1',
        newPassword: 'PasswordBaru#2',
      });

      const dataTersimpan = prismaMock.user.update.mock.calls[0][0].data;
      expect(dataTersimpan.password).not.toBe('PasswordBaru#2');
      await expect(bcrypt.compare('PasswordBaru#2', dataTersimpan.password)).resolves.toBe(true);
    });

    it('menolak password lama yang salah', async () => {
      const hashLama = await bcrypt.hash('PasswordLama#1', 10);
      prismaMock.user.findUnique.mockResolvedValue({ id: 'user-1', password: hashLama });

      await expect(
        service.changePassword('user-1', {
          currentPassword: 'SalahBanget#9',
          newPassword: 'PasswordBaru#2',
        }),
      ).rejects.toThrow(UnauthorizedException);
      expect(prismaMock.user.update).not.toHaveBeenCalled();
    });

    it('menolak password baru yang sama dengan password lama', async () => {
      const hashLama = await bcrypt.hash('PasswordLama#1', 10);
      prismaMock.user.findUnique.mockResolvedValue({ id: 'user-1', password: hashLama });

      await expect(
        service.changePassword('user-1', {
          currentPassword: 'PasswordLama#1',
          newPassword: 'PasswordLama#1',
        }),
      ).rejects.toThrow(BadRequestException);
      expect(prismaMock.user.update).not.toHaveBeenCalled();
    });
  });
});
