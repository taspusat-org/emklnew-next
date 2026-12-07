import * as mod from '@/lib/validations/tarifbiayaemkl.validation';
import {
  formatNominal,
  normalizeNominal,
  tarifbiayaemklSchema
} from '@/lib/validations/tarifbiayaemkl.validation';
import { runModuleSchemaContract } from '@/lib/test-utils/schemaContract';

// Nilai buatan kontrak ('SSSS') tidak lolos cek tanggal & nominal.
runModuleSchemaContract('tarifbiayaemkl', mod, {
  tarifbiayaemklSchema: {
    validPatch: { tglberlaku: '01-02-2027', nominal: '1,250,000.00' }
  }
});

const valid = {
  biayaemkl_id: '02-BIAYA',
  pelayaran_id: '02-PEL',
  container_id: '02-CON',
  tujuankapal_id: '02-TUJ',
  tglberlaku: '01-02-2027',
  nominal: '1,250,000.00',
  keterangan: '',
  statusaktif: '02-AKTIF'
};

/** Pesan per field; pesan ganda untuk field yang sama digabung ' | '. */
function errorsOf(input: Record<string, unknown>) {
  const result = tarifbiayaemklSchema.safeParse(input);
  if (result.success) return {};
  const errors: Record<string, string> = {};
  result.error.issues.forEach((i) => {
    const key = String(i.path[0]);
    errors[key] = errors[key] ? `${errors[key]} | ${i.message}` : i.message;
  });
  return errors;
}

describe('tarifbiayaemklSchema', () => {
  test('payload form lengkap diterima, keterangan boleh kosong', () => {
    expect(errorsOf(valid)).toEqual({});
    expect(errorsOf({ ...valid, keterangan: undefined })).toEqual({});
  });

  test('empat referensi, tgl berlaku, nominal, status aktif wajib', () => {
    expect(
      errorsOf({
        ...valid,
        biayaemkl_id: '',
        pelayaran_id: '  ',
        container_id: undefined,
        tujuankapal_id: null,
        tglberlaku: 'DD-MM-YYYY',
        nominal: '',
        statusaktif: ''
      })
    ).toEqual({
      biayaemkl_id: 'BIAYA EMKL WAJIB DIISI',
      pelayaran_id: 'PELAYARAN WAJIB DIISI',
      container_id: 'CONTAINER WAJIB DIISI',
      tujuankapal_id: 'TUJUAN KAPAL WAJIB DIISI',
      tglberlaku: 'TGL BERLAKU WAJIB DIISI',
      nominal: 'NOMINAL WAJIB DIISI',
      statusaktif: 'STATUS AKTIF WAJIB DIISI'
    });
  });

  test.each(['31-02-2027', '12-MM-YYYY', '2027-02-01'])(
    'tgl berlaku %p ditolak sebagai tidak valid',
    (tglberlaku) => {
      expect(errorsOf({ ...valid, tglberlaku })).toEqual({
        tglberlaku: 'TGL BERLAKU TIDAK VALID (DD-MM-YYYY)'
      });
    }
  );

  test('tgl berlaku 29-02 hanya di tahun kabisat', () => {
    expect(errorsOf({ ...valid, tglberlaku: '29-02-2028' })).toEqual({});
    expect(errorsOf({ ...valid, tglberlaku: '29-02-2027' })).toHaveProperty(
      'tglberlaku'
    );
  });

  test('nominal negatif atau melebihi numeric(18,2) ditolak', () => {
    expect(errorsOf({ ...valid, nominal: '-5,000.00' })).toEqual({
      nominal: 'NOMINAL TIDAK BOLEH NEGATIF'
    });
    expect(errorsOf({ ...valid, nominal: '12,345,678,901,234,567' })).toEqual({
      nominal: 'NOMINAL HARUS ANGKA, MAKSIMAL 16 DIGIT DAN 2 DESIMAL'
    });
  });

  test('nominal mentah dari backend (tanpa koma) diterima', () => {
    expect(errorsOf({ ...valid, nominal: '1250000.00' })).toEqual({});
  });
});

describe('normalizeNominal & formatNominal', () => {
  test.each([
    ['1,250,000.00', '1250000.00'],
    ['1250000.5', '1250000.50'],
    ['007', '7.00'],
    ['9,999,999,999,999,999.99', '9999999999999999.99']
  ])('normalizeNominal(%p) = %p', (input, expected) => {
    expect(normalizeNominal(input)).toBe(expected);
  });

  test.each(['', 'abc', '-1', '1.234', '1e5', null])(
    'normalizeNominal(%p) = null',
    (input) => {
      expect(normalizeNominal(input)).toBeNull();
    }
  );

  test.each([
    ['1250000.5', '1,250,000.50'],
    ['-125000.00', '-125,000.00'],
    ['10', '10.00'],
    // Di atas presisi double tetap utuh.
    ['9999999999999999.99', '9,999,999,999,999,999.99'],
    [null, ''],
    ['', '']
  ])('formatNominal(%p) = %p', (input, expected) => {
    expect(formatNominal(input)).toBe(expected);
  });
});
