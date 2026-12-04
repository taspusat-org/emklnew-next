import { z } from 'zod';
import { zodNumberField } from '../utils/field-helpers';

export const KaryawanSchema = z.object({
  // id & relasi (lookup/status) menyimpan id (varchar UUID), bukan angka.
  id: z.string().nullable().optional(),

  jabatan_id: z.string().nullable().optional(),
  jabatan_id_text: z.string().nullable().optional(),
  kodeabsen: z
    .string()
    .trim()
    .max(200, { message: 'KODEABSEN MAKSIMAL 200 KARAKTER' })
    .nullable()
    .optional(),

  karyawan_id: z.string().nullable().optional(),
  karyawan_id_text: z.string().nullable().optional(),
  nama: z.string().trim().nullable().optional(),
  keterangan: z.string().trim().nullable().optional(),

  statusaktif: z.string().nullable().optional(),
  statusaktif_text: z.string().nullable().optional(),
  absen_id: zodNumberField('ABSEN', { required: false, integer: true })
});

export type KaryawanInput = z.infer<typeof KaryawanSchema>;
