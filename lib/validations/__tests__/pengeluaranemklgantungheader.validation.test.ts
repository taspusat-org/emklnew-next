import * as mod from '@/lib/validations/pengeluaranemklgantungheader.validation';
import { runModuleSchemaContract } from '@/lib/test-utils/schemaContract';

runModuleSchemaContract('pengeluaranemklgantungheader', mod, {
  pengeluaranemklgantungheaderHeaderSchema: {
    validPatch: {
      details: [
        {
          id: '1',
          nobukti: 'PEG0001/SEED/26',
          keterangan: 'RINCIAN',
          nominal: '150000',
          noseal: 'SEAL00001'
        }
      ]
    }
  }
});

describe('pengeluaranemklgantungheader: aturan khusus', () => {
  const schema = mod.pengeluaranemklgantungheaderHeaderSchema;
  const header = {
    nobukti: '',
    tglbukti: '01-06-2026',
    tgljatuhtempo: '01-07-2026',
    keterangan: 'UJI',
    karyawan_id: '02-AAA',
    jenisposting: 168,
    bank_id: '02-BBB',
    kasgantung_nobukti: 'KG0001/VI/2026',
    pengeluaranemklgantung_id: '12',
    format: '02-CCC',
    details: [
      { id: '0', nobukti: '', keterangan: 'RINCIAN', nominal: '150000' }
    ]
  };

  test('header lengkap diterima', () => {
    expect(schema.safeParse(header).success).toBe(true);
  });

  test('id karyawan berupa teks (UUID), bukan angka', () => {
    const hasil = schema.safeParse({ ...header, karyawan_id: 12 as any });
    expect(hasil.success).toBe(false);
  });

  test('rincian kosong memberi pesan yang bisa dibaca user', () => {
    const hasil = schema.safeParse({ ...header, details: [] });
    expect(hasil.success).toBe(false);
    if (!hasil.success) {
      expect(hasil.error.issues[0].message).toBe(
        'RINCIAN TIDAK BOLEH KOSONG, PILIH MINIMAL SATU BARIS'
      );
    }
  });

  test('nominal kosong menunjuk baris & kolomnya', () => {
    const hasil = schema.safeParse({
      ...header,
      details: [
        { id: '0', nobukti: '', keterangan: 'A', nominal: '100000' },
        { id: '0', nobukti: '', keterangan: 'B', nominal: '' }
      ]
    });
    expect(hasil.success).toBe(false);
    if (!hasil.success) {
      const issue = hasil.error.issues[0];
      expect(issue.message).toBe('NOMINAL BARIS 2 BELUM DIISI');
      expect(issue.path).toEqual(['details', 1, 'nominal']);
    }
  });

  test('noseal boleh kosong', () => {
    const hasil = schema.safeParse({
      ...header,
      details: [
        { id: '0', nobukti: '', keterangan: 'A', nominal: '100000', noseal: '' }
      ]
    });
    expect(hasil.success).toBe(true);
  });
});
