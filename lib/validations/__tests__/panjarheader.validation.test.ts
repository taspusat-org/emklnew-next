import * as mod from '@/lib/validations/panjarheader.validation';
import {
  normalizeAngka,
  panjarHeaderSchema
} from '@/lib/validations/panjarheader.validation';
import { runModuleSchemaContract } from '@/lib/test-utils/schemaContract';

// Nilai buatan kontrak ('SSSS') tidak lolos cek tanggal & angka.
runModuleSchemaContract('panjarheader', mod, {
  panjarHeaderSchema: { validPatch: { tglbukti: '05-12-2026', details: [] } },
  PanjarDetailSchema: { validPatch: { estimasi: '100.00', nominal: '50.00' } }
});

const detail = (overrides: Record<string, unknown> = {}) => ({
  id: '',
  orderanmuatan_nobukti: '1/XI/MKT/OK/25',
  estimasi: '100,000.00',
  nominal: '95,000.00',
  keterangan: '',
  ...overrides
});

const valid = {
  tglbukti: '05-12-2026',
  jenisorder_id: 'JO-1',
  jenisorder_nama: 'MUATAN',
  biayaemkl_id: 'BE-1',
  biayaemkl_nama: 'SEAL PELAYARAN',
  keterangan: 'panjar',
  details: [detail()]
};

/** Pesan per path ('details.0.nominal'); pesan ganda digabung ' | '. */
function errorsOf(input: Record<string, unknown>) {
  const result = panjarHeaderSchema.safeParse(input);
  if (result.success) return {};
  const errors: Record<string, string> = {};
  result.error.issues.forEach((i) => {
    const key = i.path.join('.');
    errors[key] = errors[key] ? `${errors[key]} | ${i.message}` : i.message;
  });
  return errors;
}

describe('normalizeAngka (sama dengan backend)', () => {
  test.each([
    ['100,000.00', '100000.00'],
    ['1250000.5', '1250000.50'],
    ['007', '7.00'],
    [222, '222.00']
  ])('%p -> %p', (input, expected) => {
    expect(normalizeAngka(input)).toBe(expected);
  });

  test.each(['12abc', '-5', '1.234', '', null, undefined])(
    '%p ditolak',
    (input) => {
      expect(normalizeAngka(input)).toBeNull();
    }
  );
});

describe('panjarHeaderSchema', () => {
  test('payload form lengkap diterima', () => {
    expect(errorsOf(valid)).toEqual({});
  });

  test('detail boleh kosong (panjar tanpa rincian)', () => {
    expect(errorsOf({ ...valid, details: [] })).toEqual({});
  });

  test('header: tanggal, jenis order, biaya EMKL, keterangan wajib', () => {
    expect(
      errorsOf({
        ...valid,
        tglbukti: 'DD-MM-YYYY',
        jenisorder_id: '',
        biayaemkl_id: undefined,
        keterangan: '  '
      })
    ).toEqual({
      tglbukti: 'TGL BUKTI WAJIB DIISI',
      jenisorder_id: 'JENIS ORDER WAJIB DIISI',
      biayaemkl_id: 'BIAYA EMKL WAJIB DIISI',
      keterangan: 'KETERANGAN WAJIB DIISI'
    });
  });

  test('tanggal yang tidak ada ditolak', () => {
    expect(errorsOf({ ...valid, tglbukti: '31-02-2026' })).toEqual({
      tglbukti: 'TGL BUKTI TIDAK VALID (DD-MM-YYYY)'
    });
  });

  test('estimasi/nominal: wajib, angka, tidak negatif, lebih dari 0', () => {
    expect(
      errorsOf({
        ...valid,
        details: [
          detail({ estimasi: '', nominal: '0.00' }),
          detail({
            orderanmuatan_nobukti: 'B',
            estimasi: '-5',
            nominal: '12abc'
          })
        ]
      })
    ).toEqual({
      'details.0.estimasi': 'ESTIMASI WAJIB DIISI',
      'details.0.nominal': 'NOMINAL HARUS LEBIH DARI 0',
      'details.1.estimasi': 'ESTIMASI TIDAK BOLEH NEGATIF',
      'details.1.nominal':
        'NOMINAL HARUS ANGKA, MAKSIMAL 16 DIGIT DAN 2 DESIMAL'
    });
  });

  test('orderan wajib dan tidak boleh dobel dalam satu panjar', () => {
    expect(
      errorsOf({
        ...valid,
        details: [
          detail(),
          detail({ orderanmuatan_nobukti: '' }),
          detail({ orderanmuatan_nobukti: ' 1/xi/mkt/ok/25 ' })
        ]
      })
    ).toEqual({
      'details.1.orderanmuatan_nobukti': 'ORDERAN MUATAN WAJIB DIISI',
      'details.2.orderanmuatan_nobukti':
        'ORDERAN MUATAN 1/XI/MKT/OK/25 SUDAH ADA DI BARIS 1'
    });
  });
});
