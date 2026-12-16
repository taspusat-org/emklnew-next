import * as mod from '@/lib/validations/pengembaliankasgantung.validation';
import {
  kasgantungNobuktiOf,
  normalizeNominal,
  pengembalianKasGantungHeaderSchema
} from '@/lib/validations/pengembaliankasgantung.validation';
import { runModuleSchemaContract } from '@/lib/test-utils/schemaContract';

// Nilai buatan kontrak ('SSSS') tidak lolos cek tanggal & nominal.
runModuleSchemaContract('pengembaliankasgantung', mod, {
  pengembalianKasGantungHeaderSchema: {
    validPatch: {
      tglbukti: '16-12-2026',
      details: [{ kasgantung_nobukti: 'KGT 0001/XII/2026', nominal: '100.00' }]
    }
  },
  pengembalianKasGantungDetailSchema: { validPatch: { nominal: '100.00' } }
});

// Baris rincian sebagaimana dikirim form: baris lookup kas gantung membawa
// nomor bukti kas gantung di `nobukti` dan id number.
const detail = (overrides: Record<string, unknown> = {}) => ({
  id: 1,
  nobukti: 'KGT 0001/XII/2026',
  keterangan: 'kembali',
  nominal: '1,500,000.00',
  ...overrides
});

const valid = {
  nobukti: '',
  tglbukti: '16-12-2026',
  keterangan: 'pengembalian',
  bank_id: 'BNK-1',
  bank_nama: 'KAS',
  relasi_id: null,
  alatbayar_id: null,
  coakasmasuk: null,
  details: [detail()]
};

/** Pesan per path ('details.0.nominal'); pesan ganda digabung ' | '. */
function errorsOf(input: Record<string, unknown>) {
  const result = pengembalianKasGantungHeaderSchema.safeParse(input);
  if (result.success) return {};
  const errors: Record<string, string> = {};
  result.error.issues.forEach((i) => {
    const key = i.path.join('.');
    errors[key] = errors[key] ? `${errors[key]} | ${i.message}` : i.message;
  });
  return errors;
}

describe('normalizeNominal (sama dengan backend)', () => {
  test.each([
    ['100,000.00', '100000.00'],
    ['1250000.5', '1250000.50'],
    ['007', '7.00'],
    [222, '222.00']
  ])('%p -> %p', (input, expected) => {
    expect(normalizeNominal(input)).toBe(expected);
  });

  test.each(['12abc', '-5', '1.234', '', null, undefined])(
    '%p ditolak',
    (input) => {
      expect(normalizeNominal(input)).toBeNull();
    }
  );
});

describe('kasgantungNobuktiOf', () => {
  test('memakai kasgantung_nobukti, lalu nobukti', () => {
    expect(
      kasgantungNobuktiOf({ kasgantung_nobukti: ' A ', nobukti: 'B' })
    ).toBe('A');
    expect(kasgantungNobuktiOf({ nobukti: 'B' })).toBe('B');
    expect(kasgantungNobuktiOf({})).toBe('');
  });
});

describe('pengembalianKasGantungHeaderSchema', () => {
  test('payload form lengkap diterima', () => {
    expect(errorsOf(valid)).toEqual({});
  });

  test('header: tanggal & kas/bank wajib', () => {
    expect(
      errorsOf({ ...valid, tglbukti: 'DD-MM-YYYY', bank_id: '  ' })
    ).toEqual({
      tglbukti: 'TGL BUKTI WAJIB DIISI',
      bank_id: 'KAS/BANK WAJIB DIISI'
    });
    expect(errorsOf({ ...valid, bank_id: undefined })).toEqual({
      bank_id: 'KAS/BANK WAJIB DIISI'
    });
  });

  test('tanggal yang tidak ada ditolak', () => {
    expect(errorsOf({ ...valid, tglbukti: '31-02-2026' })).toEqual({
      tglbukti: 'TGL BUKTI TIDAK VALID (DD-MM-YYYY)'
    });
  });

  test('minimal satu kas gantung', () => {
    expect(errorsOf({ ...valid, details: [] })).toEqual({
      details: 'PILIH MINIMAL SATU KAS GANTUNG YANG DIKEMBALIKAN'
    });
  });

  test.each([
    ['', 'NOMINAL WAJIB DIISI'],
    ['-5', 'NOMINAL TIDAK BOLEH NEGATIF'],
    ['12abc', 'NOMINAL HARUS ANGKA, MAKSIMAL 16 DIGIT DAN 2 DESIMAL'],
    ['0.00', 'NOMINAL HARUS LEBIH DARI 0']
  ])('nominal %p -> %p', (nominal, message) => {
    expect(errorsOf({ ...valid, details: [detail({ nominal })] })).toEqual({
      'details.0.nominal': message
    });
  });

  test('nominal null ditolak', () => {
    expect(
      errorsOf({ ...valid, details: [detail({ nominal: null })] })
    ).toEqual({ 'details.0.nominal': 'NOMINAL WAJIB DIISI' });
  });

  test('baris tanpa nomor bukti kas gantung ditolak', () => {
    expect(errorsOf({ ...valid, details: [detail({ nobukti: '' })] })).toEqual({
      'details.0.kasgantung_nobukti': 'NO BUKTI KAS GANTUNG WAJIB DIISI'
    });
  });

  test('kas gantung kembar ditolak di baris keduanya (tanpa beda huruf)', () => {
    expect(
      errorsOf({
        ...valid,
        details: [
          detail(),
          detail({
            id: 2,
            nobukti: undefined,
            kasgantung_nobukti: 'kgt 0001/xii/2026'
          })
        ]
      })
    ).toEqual({
      'details.1.kasgantung_nobukti':
        'KAS GANTUNG KGT 0001/XII/2026 SUDAH ADA DI BARIS 1'
    });
  });
});
