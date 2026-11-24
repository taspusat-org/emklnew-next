import * as mod from '@/lib/validations/kodepajak.validation';
import { kodePajakSchema } from '@/lib/validations/kodepajak.validation';
import { runModuleSchemaContract } from '@/lib/test-utils/schemaContract';

runModuleSchemaContract('kodepajak', mod);

describe('kodePajakSchema trim & max', () => {
  const valid = {
    kode: '010',
    keterangan: 'PPN DALAM NEGERI',
    statusaktif: '1'
  };

  test.each(['kode', 'keterangan'])('%s berisi spasi saja ditolak', (field) => {
    const result = kodePajakSchema.safeParse({ ...valid, [field]: '   ' });
    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.error.issues.some((i) => i.path[0] === field)).toBe(true);
    }
  });

  test('kode 6 karakter diterima, 7 ditolak', () => {
    expect(
      kodePajakSchema.safeParse({ ...valid, kode: 'A'.repeat(6) }).success
    ).toBe(true);
    const result = kodePajakSchema.safeParse({
      ...valid,
      kode: 'A'.repeat(7)
    });
    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.error.issues[0].message).toBe('KODE MAKSIMAL 6 KARAKTER');
    }
  });

  test('spasi di tepi tidak dihitung ke batas max', () => {
    const result = kodePajakSchema.safeParse({
      ...valid,
      kode: `  ${'A'.repeat(6)}  `
    });
    expect(result.success).toBe(true);
  });

  test('status aktif kosong ditolak', () => {
    const result = kodePajakSchema.safeParse({ ...valid, statusaktif: '' });
    expect(result.success).toBe(false);
  });
});
