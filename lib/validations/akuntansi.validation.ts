import { z } from 'zod';
import { dynamicRequiredMessage } from '@/lib/utils';

export const akuntansiSchema = z.object({
  id: z.string().nullable().optional(),

  nama: z
    .string()
    .trim()
    .nonempty({ message: dynamicRequiredMessage('NAMA') }),
  keterangan: z
    .string()
    .trim()
    .nonempty({ message: dynamicRequiredMessage('KETERANGAN') }),

  // statusaktif = id parameter (varchar uuid), bukan angka.
  statusaktif: z
    .string()
    .min(1, { message: dynamicRequiredMessage('STATUS AKTIF') }),
  text: z.string().nullable().optional()
});

export type AkuntansiInput = z.infer<typeof akuntansiSchema>;
