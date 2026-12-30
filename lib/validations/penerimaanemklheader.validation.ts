import { z } from 'zod';

// Nominal disimpan sebagai teks berformat ribuan ("1,250,000.00").
const keAngka = (nilai: string | null | undefined): number =>
  parseFloat(String(nilai ?? '').replace(/,/g, '')) || 0;

export const penerimaanemklheaderDetailSchema = z.object({
  // id detail bertipe text di DB. z.number() menolak UUID dan menolak '0'
  // yang dikirim mode ADD, sehingga SIMPAN diam tanpa pesan.
  id: z.string().nullable().optional(),
  nobukti: z.string().nullable(),
  keterangan: z.string().nullable(),
  nominal: z.string().nullable()
});
export type PenerimaanemklheaderDetailInput = z.infer<
  typeof penerimaanemklheaderDetailSchema
>;

export const penerimaanemklheaderHeaderSchema = z.object({
  nobukti: z.string().nullable(),
  tglbukti: z.string().nullable(),
  tgljatuhtempo: z.string().nullable(),
  keterangan: z.string().nullable(),
  // karyawan_id & bank_id = varchar(200) UUID, bukan number (lihat catatan
  // FK varchar). z.number() menolak UUID / menerima NaN → id hilang saat simpan.
  karyawan_id: z.string().nullable(),
  karyawan_nama: z.string().nullable().optional(),
  jenisposting: z.number().nullable(),
  jenisposting_nama: z.string().nullable().optional(),
  penerimaan_nobukti: z.string().nullable().optional(),
  hutang_nobukti: z.string().nullable().optional(),
  bank_id: z.string().nullable(),
  bank_nama: z.string().nullable().optional(),
  statusformat_nama: z.string().nullable().optional(),
  nowarkat: z.string().nullable(),
  // format = penerimaanemkl.format = varchar(200) UUID parameter, bukan number.
  format: z.string().nullable().optional(),
  penerimaanemkl_id: z.string().nullable().optional(),
  coakredit: z.string().nullable().optional(),
  // Pesan ditulis sendiri: bawaan zod berbunyi "Array must contain at least 1
  // element(s)", istilah programmer yang tidak berarti apa-apa bagi user.
  details: z
    .array(penerimaanemklheaderDetailSchema)
    .min(1, {
      message: 'RINCIAN TIDAK BOLEH KOSONG, PILIH MINIMAL SATU BARIS'
    })
    // Backend menolak nominal 0 dengan "Line 1: Nominal Debet atau Kredit
    // harus diisi" — bahasa jurnal, dan nomor barisnya bukan nomor baris di
    // grid. Dicegat di sini supaya pesannya menunjuk kolom yang user lihat.
    .superRefine((rincian, ctx) => {
      rincian.forEach((baris, i) => {
        if (keAngka(baris.nominal) > 0) return;
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: [i, 'nominal'],
          message: `NOMINAL BARIS ${i + 1} BELUM DIISI`
        });
      });
    })
});
export type PenerimaanemklheaderHeaderInput = z.infer<
  typeof penerimaanemklheaderHeaderSchema
>;
