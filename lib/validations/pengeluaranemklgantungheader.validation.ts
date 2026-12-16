import { z } from 'zod';

// Nominal disimpan sebagai teks berformat ribuan ("1,250,000.00").
const keAngka = (nilai: string | null | undefined): number =>
  parseFloat(String(nilai ?? '').replace(/,/g, '')) || 0;

export const pengeluaranemklgantungheaderDetailSchema = z.object({
  // id detail bertipe text di DB. z.number() menolak UUID dan menolak '0'
  // yang dikirim mode ADD, sehingga SIMPAN diam tanpa pesan.
  id: z.string().nullable().optional(),
  nobukti: z.string().nullable(),
  keterangan: z.string().nullable(),
  nominal: z.string().nullable(),
  noseal: z.string().nullable().optional()
});
export type PengeluaranemklgantungheaderDetailInput = z.infer<
  typeof pengeluaranemklgantungheaderDetailSchema
>;

export const pengeluaranemklgantungheaderHeaderSchema = z.object({
  nobukti: z.string().nullable(),
  tglbukti: z.string().nullable(),
  tgljatuhtempo: z.string().nullable(),
  keterangan: z.string().nullable(),
  // karyawan_id & bank_id = varchar(200) UUID, bukan number (lihat catatan
  // FK varchar). z.number() menolak UUID / menerima NaN → id hilang saat simpan.
  karyawan_id: z.string().nullable(),
  karyawan_nama: z.string().nullable().optional(),
  // jenisposting masih bigint di DB (id parameter lama), sedangkan LookUp
  // parameter mengirim id bertipe text. Keduanya diterima apa adanya.
  jenisposting: z.union([z.string(), z.number()]).nullable(),
  jenisposting_nama: z.string().nullable().optional(),
  bank_id: z.string().nullable(),
  bank_nama: z.string().nullable().optional(),
  statusformat_nama: z.string().nullable().optional(),
  // FK ke kasgantungheader(nobukti): yang disimpan nobukti, bukan id.
  kasgantung_nobukti: z.string().nullable().optional(),
  pengeluaranemklgantung_id: z.string().nullable().optional(),
  // format = pengeluaranemklgantung.format = varchar(200) UUID parameter, bukan number.
  format: z.string().nullable().optional(),
  coakredit: z.string().nullable().optional(),
  // Pesan ditulis sendiri: bawaan zod berbunyi "Array must contain at least 1
  // element(s)", istilah programmer yang tidak berarti apa-apa bagi user.
  details: z
    .array(pengeluaranemklgantungheaderDetailSchema)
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
export type PengeluaranemklgantungheaderHeaderInput = z.infer<
  typeof pengeluaranemklgantungheaderHeaderSchema
>;
