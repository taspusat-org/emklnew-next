import { z } from 'zod';
import { dynamicRequiredMessage } from '../utils';

const requiredText = (label: string) =>
  z
    .string({ required_error: dynamicRequiredMessage(label) })
    .trim()
    .min(1, { message: dynamicRequiredMessage(label) });

/**
 * Satu job dalam kelompok. Hanya `job` (id orderan muatan) dan `keterangan`
 * yang disimpan backend; kolom lain (tglorder, nocontainer, ...) terisi dari
 * lookup job hanya untuk tampilan, jadi boleh kosong. Id teks (uuid), bukan angka.
 */
export const statusJobDetailSchema = z.object({
  id: z.string().nullable().optional(),
  job: requiredText('NO JOB'),
  job_nama: z.string().nullable().optional(),

  tglorder: z.string().nullable().optional(),
  nocontainer: z.string().nullable().optional(),
  noseal: z.string().nullable().optional(),
  shipper_id: z.string().nullable().optional(),
  shipper_nama: z.string().nullable().optional(),
  lokasistuffing: z.string().nullable().optional(),
  lokasistuffing_nama: z.string().nullable().optional(),

  keterangan: requiredText('KETERANGAN')
});
export type statusJobDetailInput = z.infer<typeof statusJobDetailSchema>;

export const statusJobHeaderSchema = z.object({
  tglstatus: requiredText('TANGGAL'),

  jenisorder_id: requiredText('JENIS ORDERAN'),
  jenisorder_nama: z.string().nullable().optional(),

  statusjob: requiredText('JENIS STATUS JOB'),
  statusjob_nama: z.string().nullable().optional(),

  details: z.array(statusJobDetailSchema).min(1, {
    message: 'DETAIL MINIMAL 1 BARIS'
  })
});
export type statusJobHeaderInput = z.infer<typeof statusJobHeaderSchema>;
