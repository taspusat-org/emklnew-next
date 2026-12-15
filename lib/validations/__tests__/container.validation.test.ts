import * as mod from '@/lib/validations/container.validation';
import { containerSchema } from '@/lib/validations/container.validation';
import { runModuleSchemaContract } from '@/lib/test-utils/schemaContract';

runModuleSchemaContract('container', mod);

describe('containerSchema trim & max', () => {
  const valid = { nama: 'DRY 20', keterangan: 'DRY 20 FEET', statusaktif: '1' };

  test.each(['nama', 'keterangan'])('%s berisi spasi saja ditolak', (field) => {
    const result = containerSchema.safeParse({ ...valid, [field]: '   ' });
    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.error.issues.some((i) => i.path[0] === field)).toBe(true);
    }
  });

  test('nama 100 karakter diterima, 101 ditolak', () => {
    expect(
      containerSchema.safeParse({ ...valid, nama: 'A'.repeat(100) }).success
    ).toBe(true);
    const result = containerSchema.safeParse({
      ...valid,
      nama: 'A'.repeat(101)
    });
    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.error.issues[0].message).toBe('NAMA MAKSIMAL 100 KARAKTER');
    }
  });

  test('spasi di tepi tidak dihitung ke batas max', () => {
    const result = containerSchema.safeParse({
      ...valid,
      nama: `  ${'A'.repeat(100)}  `
    });
    expect(result.success).toBe(true);
  });
});
