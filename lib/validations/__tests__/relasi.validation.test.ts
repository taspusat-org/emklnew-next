import * as mod from '@/lib/validations/relasi.validation';
import { relasiSchema } from '@/lib/validations/relasi.validation';
import { runModuleSchemaContract } from '@/lib/test-utils/schemaContract';

runModuleSchemaContract('relasi', mod);

describe('relasiSchema', () => {
  const valid = {
    statusrelasi: 'SR-1',
    nama: 'PT. CONTOH',
    statusaktif: 'SA-1'
  };

  test('only statusrelasi, nama and statusaktif are required', () => {
    expect(relasiSchema.safeParse(valid).success).toBe(true);
  });

  test('accepts empty or null optional lookups', () => {
    const result = relasiSchema.safeParse({
      ...valid,
      coagiro: '',
      coapiutang: null,
      coahutang: '',
      statustitip: null,
      titipcabang_id: '',
      alamat: null,
      npwp: ''
    });
    expect(result.success).toBe(true);
  });

  test('rejects a whitespace-only nama', () => {
    const result = relasiSchema.safeParse({ ...valid, nama: '   ' });
    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.error.issues[0]).toMatchObject({
        path: ['nama'],
        message: 'NAMA WAJIB DIISI'
      });
    }
  });

  test.each([
    ['statusrelasi', 'STATUS RELASI WAJIB DIISI'],
    ['statusaktif', 'STATUS AKTIF WAJIB DIISI']
  ])('requires %s', (field, message) => {
    const result = relasiSchema.safeParse({ ...valid, [field]: '' });
    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.error.issues[0]).toMatchObject({ path: [field], message });
    }
  });
});
