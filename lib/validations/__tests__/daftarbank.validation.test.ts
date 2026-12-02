import * as mod from '@/lib/validations/daftarbank.validation';
import { daftarbankSchema } from '@/lib/validations/daftarbank.validation';
import { runModuleSchemaContract } from '@/lib/test-utils/schemaContract';

runModuleSchemaContract('daftarbank', mod);

describe('daftarbankSchema trim & max', () => {
  const valid = { nama: 'BCA', keterangan: 'BANK BCA', statusaktif: '1' };

  test.each(['nama', 'keterangan'])('%s berisi spasi saja ditolak', (field) => {
    const result = daftarbankSchema.safeParse({ ...valid, [field]: '   ' });
    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.error.issues.some((i) => i.path[0] === field)).toBe(true);
    }
  });

  test('nama 100 karakter diterima, 101 ditolak', () => {
    expect(
      daftarbankSchema.safeParse({ ...valid, nama: 'A'.repeat(100) }).success
    ).toBe(true);
    const result = daftarbankSchema.safeParse({
      ...valid,
      nama: 'A'.repeat(101)
    });
    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.error.issues[0].message).toBe('NAMA MAKSIMAL 100 KARAKTER');
    }
  });

  test('spasi di tepi tidak dihitung ke batas max', () => {
    const result = daftarbankSchema.safeParse({
      ...valid,
      nama: `  ${'A'.repeat(100)}  `
    });
    expect(result.success).toBe(true);
  });

  test('status aktif kosong ditolak', () => {
    const result = daftarbankSchema.safeParse({ ...valid, statusaktif: '' });
    expect(result.success).toBe(false);
  });
});
