import * as mod from '@/lib/validations/penerimaanemklheader.validation';
import { runModuleSchemaContract } from '@/lib/test-utils/schemaContract';
import {
  penerimaanemklheaderHeaderSchema,
  penerimaanemklheaderDetailSchema
} from '@/lib/validations/penerimaanemklheader.validation';

runModuleSchemaContract('penerimaanemklheader', mod, {
  // Objek contoh bikinan kontrak mengisi nominal dengan teks acak; rincian
  // sekarang wajib bernominal > 0.
  penerimaanemklheaderHeaderSchema: {
    validPatch: {
      details: [{ id: '1', nobukti: 'PJ1', keterangan: 'x', nominal: '1000' }]
    }
  }
});

// Bentuk baris persis seperti yang dikirim endpoint /pengeluaranemklheader/
// pengembalian: row_number() dan numeric sama-sama sampai sebagai string.
const barisPinjaman = {
  id: '1',
  nobukti: 'PJ9001/SEED/26',
  keterangan: 'RINCIAN PINJAMAN PJ9001/SEED/26',
  nominal: '1250000.00'
};

const header = {
  nobukti: '',
  tglbukti: '31-12-2026',
  tgljatuhtempo: '10-12-2026',
  keterangan: 'TEASDA',
  karyawan_id: null,
  jenisposting: null,
  bank_id: '02-B0D29E01-B56B-7E7C-83A4-5ACF3244AD54',
  nowarkat: 'DSADSADSA',
  format: '02-DBCF9E01-CCB1-6C7F-B2E1-2630314295B1',
  details: [barisPinjaman]
};

describe('penerimaanemklheader: rincian pengembalian pinjaman', () => {
  it('menerima id baris bertipe string dari backend', () => {
    expect(
      penerimaanemklheaderDetailSchema.safeParse(barisPinjaman).success
    ).toBe(true);
  });

  it('menolak id baris yang terlanjur dijadikan angka', () => {
    const hasil = penerimaanemklheaderDetailSchema.safeParse({
      ...barisPinjaman,
      id: 1
    });
    expect(hasil.success).toBe(false);
  });

  it('menerima header lengkap dengan satu rincian terpilih', () => {
    const hasil = penerimaanemklheaderHeaderSchema.safeParse(header);
    if (!hasil.success) {
      throw new Error(JSON.stringify(hasil.error.issues, null, 2));
    }
    expect(hasil.success).toBe(true);
  });

  it('menolak rincian kosong dengan pesan berbahasa manusia', () => {
    const hasil = penerimaanemklheaderHeaderSchema.safeParse({
      ...header,
      details: []
    });
    expect(hasil.success).toBe(false);
    if (hasil.success) return;
    const pesan = hasil.error.issues.find((i) => i.path[0] === 'details')
      ?.message;
    expect(pesan).toBe('RINCIAN TIDAK BOLEH KOSONG, PILIH MINIMAL SATU BARIS');
    expect(pesan).not.toMatch(/array|element/i);
  });
});

describe('penerimaanemklheader: nominal rincian', () => {
  it('menolak rincian yang nominalnya belum diisi, menyebut nomor barisnya', () => {
    const hasil = penerimaanemklheaderHeaderSchema.safeParse({
      ...header,
      details: [
        { ...barisPinjaman, nominal: '500,000.00' },
        { ...barisPinjaman, id: '2', nominal: '' }
      ]
    });
    expect(hasil.success).toBe(false);
    if (hasil.success) return;
    const isu = hasil.error.issues.find((i) => i.path[0] === 'details');
    expect(isu?.message).toBe('NOMINAL BARIS 2 BELUM DIISI');
    expect(isu?.path).toEqual(['details', 1, 'nominal']);
  });

  it('menerima nominal berformat ribuan', () => {
    const hasil = penerimaanemklheaderHeaderSchema.safeParse({
      ...header,
      details: [{ ...barisPinjaman, nominal: '1,250,000.00' }]
    });
    expect(hasil.success).toBe(true);
  });

  it('menolak nominal nol', () => {
    const hasil = penerimaanemklheaderHeaderSchema.safeParse({
      ...header,
      details: [{ ...barisPinjaman, nominal: '0.00' }]
    });
    expect(hasil.success).toBe(false);
  });
});
