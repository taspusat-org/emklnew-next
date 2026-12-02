import * as mod from '@/lib/validations/sandarkapal.validation';
import { sandarkapalSchema } from '@/lib/validations/sandarkapal.validation';
import { runModuleSchemaContract } from '@/lib/test-utils/schemaContract';

runModuleSchemaContract('sandarkapal', mod);

describe('sandarkapalSchema trim & max', () => {
  const valid = {
    nama: 'DERMAGA 1',
    keterangan: 'SANDAR DI DERMAGA 1',
    statusaktif: '1'
  };

  test.each(['nama', 'keterangan'])('%s berisi spasi saja ditolak', (field) => {
    const result = sandarkapalSchema.safeParse({ ...valid, [field]: '   ' });
    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.error.issues.some((i) => i.path[0] === field)).toBe(true);
    }
  });

  test('nama 100 karakter diterima, 101 ditolak', () => {
    expect(
      sandarkapalSchema.safeParse({ ...valid, nama: 'A'.repeat(100) }).success
    ).toBe(true);
    const result = sandarkapalSchema.safeParse({
      ...valid,
      nama: 'A'.repeat(101)
    });
    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.error.issues[0].message).toBe('NAMA MAKSIMAL 100 KARAKTER');
    }
  });

  test('spasi di tepi tidak dihitung ke batas max', () => {
    const result = sandarkapalSchema.safeParse({
      ...valid,
      nama: `  ${'A'.repeat(100)}  `
    });
    expect(result.success).toBe(true);
  });
});
