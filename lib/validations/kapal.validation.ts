import { REQUIRED_FIELD } from '@/constants/validation';
import { z } from 'zod';
import { dynamicRequiredMessage } from '../utils';

export const KapalSchema = z.object({
  id: z.string().nullable().optional(),
  nama: z.string().nonempty({ message: dynamicRequiredMessage('NAMA') }),

  keterangan: z
    .string()
    .nonempty({ message: dynamicRequiredMessage('KETERANGAN') }),

  statusaktif: z
    .string()
    .min(1, { message: dynamicRequiredMessage('STATUSAKTIF') }),
  text: z.string().nullable().optional(),

  pelayaran_id: z
    .string()
    .min(1, { message: dynamicRequiredMessage('PELAYARAN') }),
  pelayaran_nama: z.string().nullable().optional()
});

export type KapalInput = z.infer<typeof KapalSchema>;
