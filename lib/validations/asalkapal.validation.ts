import { z } from 'zod';
import { dynamicRequiredMessage } from '@/lib/utils';

export const asalkapalSchema = z.object({
  id: z.string().nullable().optional(),

  // cabang_id, container_id & statusaktif = id varchar (uuid), bukan angka.
  cabang_id: z.string().min(1, { message: dynamicRequiredMessage('CABANG') }),
  cabang: z.string().nullable().optional(),

  keterangan: z
    .string()
    .trim()
    .nonempty({ message: dynamicRequiredMessage('KETERANGAN') }),

  // String ber-format ribuan dari InputCurrency, mis. "30,000.00".
  nominal: z
    .string()
    .trim()
    .nonempty({ message: dynamicRequiredMessage('NOMINAL') }),

  container_id: z
    .string()
    .min(1, { message: dynamicRequiredMessage('CONTAINER') }),
  container: z.string().nullable().optional(),

  statusaktif: z
    .string()
    .min(1, { message: dynamicRequiredMessage('STATUS AKTIF') }),
  text: z.string().nullable().optional()
});

export type AsalKapalInput = z.infer<typeof asalkapalSchema>;
