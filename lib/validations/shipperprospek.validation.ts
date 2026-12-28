import { REQUIRED_FIELD } from '@/constants/validation';
import { z } from 'zod';
import { dynamicRequiredMessage } from '../utils';

export const shipperprospekSchema = z.object({
  // id, marketing_id, parentshipper_id & statusaktif menyimpan id (varchar
  // UUID), bukan angka. Jangan z.number(): lookup mengirim id berupa string,
  // z.number() menolaknya dan form gagal submit secara DIAM-DIAM (tidak bisa
  // disimpan, tanpa pesan apa pun).
  id: z.string().nullable().optional(),
  namashipperprospek: z
    .string()
    .nonempty({ message: dynamicRequiredMessage('NAMA CALON PELANGGAN') }),
  marketing_id: z.string().min(1, { message: REQUIRED_FIELD }),
  statusaktif: z.string().min(1, { message: REQUIRED_FIELD }),

  kodeprospek: z.string().nullable().optional(),
  parentshipper_id: z.string().nullable().optional(),
  namashipper: z.string().nullable().optional(),
  npwp: z.string().nullable().optional(),
  nik: z.string().nullable().optional(),
  npwpnik: z.string().nullable().optional(),
  nitku: z.string().nullable().optional(),
  alamatfakturpajak: z.string().nullable().optional(),
  alamatkantor: z.string().nullable().optional(),
  namapemilik: z.string().nullable().optional(),
  telp: z.string().nullable().optional(),
  fax: z.string().nullable().optional(),
  email: z.string().nullable().optional(),
  website: z.string().nullable().optional(),
  contactperson: z.string().nullable().optional(),
  notelp: z.string().nullable().optional(),
  prosedurpenagihan: z.string().nullable().optional(),
  syaratpenagihan: z.string().nullable().optional(),
  pickeuangan: z.string().nullable().optional(),
  notelpkeuangan: z.string().nullable().optional(),
  latarbelakangkepemilikankantor: z.string().nullable().optional(),
  jenisusaha: z.string().nullable().optional(),
  volumeperbulan: z.string().nullable().optional(),
  kompetitor: z.string().nullable().optional(),
  referensi: z.string().nullable().optional(),
  usercabang: z.string().nullable().optional(),
  tgltransfer: z.string().nullable().optional(),
  initial: z.string().nullable().optional(),
  tipe: z.string().nullable().optional(),
  transferdari: z.string().nullable().optional(),
  atasnama: z.string().nullable().optional(),
  norekening: z.string().nullable().optional(),
  bank: z.string().nullable().optional(),
  keterangan: z.string().nullable().optional(),

  // Angka: InputNumeric/InputCurrency mengirim string ber-pemisah ribuan,
  // backend yang menormalkan lewat toNumber.
  creditterm: z.union([z.string(), z.number()]).nullable().optional(),
  nominalplafon: z.union([z.string(), z.number()]).nullable().optional(),

  // Label tampilan lookup — ikut dikirim, tidak disimpan sebagai kolom.
  marketing_id_text: z.string().nullable().optional(),
  parentshipper_id_text: z.string().nullable().optional(),
  statusaktif_text: z.string().nullable().optional()
});

export type ShipperProspekInput = z.infer<typeof shipperprospekSchema>;
