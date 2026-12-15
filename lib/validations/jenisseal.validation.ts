import { REQUIRED_FIELD } from '@/constants/validation';
import { z } from 'zod';
import { dynamicRequiredMessage } from '../utils';

export const JenissealSchema = z.object({
  id: z.string().nullable().optional(),
  nama: z.string().nonempty({ message: dynamicRequiredMessage('NAMA') }),
  keterangan: z
    .string()
    .nonempty({ message: dynamicRequiredMessage('KETERANGAN') }),

  statusaktif: z
    .string()
    .min(1, { message: dynamicRequiredMessage('STATUSAKTIF') }),
  text: z.string().nullable().optional()
});

export type JenissealInput = z.infer<typeof JenissealSchema>;
