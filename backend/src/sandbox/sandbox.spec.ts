import { UnauthorizedException } from '@nestjs/common';
import { ApiKeysService, hashApiKey } from '../api-keys/api-keys.service';
import { SandboxService } from './sandbox.service';
import { validate } from 'class-validator';
import { SimulatePaymentDto } from './dto/simulate-payment.dto';

const ownerId = 'merchant-1';
function fixtures() {
  const records: any[] = [];
  const prisma = {
    apiKey: {
      create: jest.fn(async ({ data }) => { const record = { id: `key-${records.length + 1}`, createdAt: new Date(), revokedAt: null, lastUsedAt: null, ...data }; records.push(record); return record; }),
      findMany: jest.fn(async ({ where }) => records.filter((r) => r.ownerId === where.ownerId).map((r) => ({ id: r.id, name: r.name, prefix: r.prefix, createdAt: r.createdAt, revokedAt: r.revokedAt, lastUsedAt: r.lastUsedAt }))),
      findUnique: jest.fn(async ({ where }) => records.find((r) => r.keyHash === where.keyHash) ?? null),
      updateMany: jest.fn(async ({ where, data }) => { const r = records.find((x) => x.id === where.id && x.ownerId === where.ownerId && x.revokedAt === null); if (!r) return { count: 0 }; Object.assign(r, data); return { count: 1 }; }),
      update: jest.fn(async ({ where, data }) => { const r = records.find((x) => x.id === where.id); Object.assign(r, data); return r; }),
    },
  };
  const llm = { generateInsight: jest.fn(async () => 'Periksa kembali API key.') };
  const keys = new ApiKeysService(prisma as any);
  const sandbox = new SandboxService(keys, llm as any);
  return { records, prisma, keys, sandbox, llm };
}

describe('Sandbox dan API keys', () => {
  it('membuat secret sekali, menyimpan hash, dan daftar tanpa secret', async () => {
    const { records, keys } = fixtures();
    const created = await keys.create(ownerId, 'Toko');
    expect(created.key).toMatch(/^np_test_/);
    expect(records[0].keyHash).toBe(hashApiKey(created.key));
    expect(records[0].keyHash).not.toBe(created.key);
    expect(JSON.stringify(await keys.list(ownerId))).not.toContain(created.key);
    expect(await keys.list('merchant-other')).toEqual([]);
  });
  it('memvalidasi x-api-key, mensimulasikan pembayaran, lalu menolak key dicabut', async () => {
    const { keys, sandbox } = fixtures();
    const created = await keys.create(ownerId, 'Toko');
    const result = await sandbox.simulate(created.key, { amount: 10000, reference: 'ORDER-1' });
    expect(result).toMatchObject({ amount: 10000, status: 'SUCCESS', simulated: true });
    await expect(sandbox.simulate('salah', { amount: 10000 })).rejects.toBeInstanceOf(UnauthorizedException);
    await keys.revoke(ownerId, created.id);
    await expect(sandbox.simulate(created.key, { amount: 10000 })).rejects.toBeInstanceOf(UnauthorizedException);
  });
  it('AI helper membuat snippet tanpa secret nyata dan memakai LLM', async () => {
    const { sandbox, llm } = fixtures();
    const result = await sandbox.helper({ language: 'curl', errorCode: 'INVALID_API_KEY' });
    expect(result.snippet).toContain('YOUR_TEST_API_KEY');
    expect(result.explanation).toContain('Periksa');
    expect(llm.generateInsight).toHaveBeenCalledTimes(1);
  });
  it('DTO menolak nominal di luar batas dan field tak valid', async () => {
    const dto = new SimulatePaymentDto();
    dto.amount = -1;
    expect(await validate(dto)).not.toHaveLength(0);
    dto.amount = 10000;
    expect(await validate(dto)).toHaveLength(0);
  });
});
