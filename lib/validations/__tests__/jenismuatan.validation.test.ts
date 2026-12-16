import * as mod from '@/lib/validations/jenismuatan.validation';
import { jenismuatanSchema } from '@/lib/validations/jenismuatan.validation';
import { runModuleSchemaContract } from '@/lib/test-utils/schemaContract';

runModuleSchemaContract('jenismuatan', mod);

describe('jenismuatanSchema trim & max', () => {
  const valid = {
    nama: 'CURAH',
    keterangan: 'MUATAN CURAH',
    statusaktif: '1'
  };

  test.each(['nama', 'keterangan'])('%s berisi spasi saja ditolak', (field) => {
    const result = jenismuatanSchema.safeParse({ ...valid, [field]: '   ' });
    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.error.issues.some((i) => i.path[0] === field)).toBe(true);
    }
  });

  test('nama 100 karakter diterima, 101 ditolak', () => {
    expect(
      jenismuatanSchema.safeParse({ ...valid, nama: 'A'.repeat(100) }).success
    ).toBe(true);
    const result = jenismuatanSchema.safeParse({
      ...valid,
      nama: 'A'.repeat(101)
    });
    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.error.issues[0].message).toBe('NAMA MAKSIMAL 100 KARAKTER');
    }
  });

  test('spasi di tepi tidak dihitung ke batas max', () => {
    const result = jenismuatanSchema.safeParse({
      ...valid,
      nama: `  ${'A'.repeat(100)}  `
    });
    expect(result.success).toBe(true);
  });

  test('status aktif kosong ditolak', () => {
    const result = jenismuatanSchema.safeParse({ ...valid, statusaktif: '' });
    expect(result.success).toBe(false);
  });
});
