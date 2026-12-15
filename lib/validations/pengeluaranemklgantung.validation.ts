import { z } from 'zod';
import { REQUIRED_FIELD } from '@/constants/validation';
import { dynamicRequiredMessage } from '../utils';

export const pengeluaranemklgantungSchema = z.object({
  // id & statusaktif menyimpan id parameter (varchar UUID), bukan angka.
  id: z.string().nullable().optional(),
  uuid: z.string().nullable().optional(),

  nama: z.string().nonempty({ message: dynamicRequiredMessage('NAMA') }),
  keterangan: z
    .string()
    .trim()
    .nonempty({ message: dynamicRequiredMessage('KETERANGAN') }),

  // format menyimpan id parameter nomor bukti (varchar UUID).
  format: z.string().min(1, { message: REQUIRED_FIELD }),
  format_uuid: z.string().nullable().optional(),
  format_text: z.string().nullable().optional(),

  statusaktif: z.string().min(1, { message: REQUIRED_FIELD }),
  statusaktif_uuid: z.string().nullable().optional(),
  text: z.string().nullable().optional()
});

export type PengeluaranEmklGantungInput = z.infer<
  typeof pengeluaranemklgantungSchema
>;
