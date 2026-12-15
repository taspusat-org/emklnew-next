import { z } from 'zod';
import { dynamicRequiredMessage } from '../utils';

// Aturan sama dengan DTO backend: backend tidak mentransformasi isian, jadi
// trim & max dijaga di kedua sisi. Max 6 = varchar(6) kolom kodepajak.kode.
export const kodePajakSchema = z.object({
  // id & statusaktif menyimpan id (varchar UUID), bukan angka.
  id: z.string().nullable().optional(),
  kode: z
    .string()
    .trim()
    .nonempty({ message: dynamicRequiredMessage('KODE') })
    .max(6, { message: 'KODE MAKSIMAL 6 KARAKTER' }),
  keterangan: z
    .string()
    .trim()
    .nonempty({ message: dynamicRequiredMessage('KETERANGAN') }),

  statusaktif: z
    .string()
    .min(1, { message: dynamicRequiredMessage('STATUS AKTIF') }),

  statusaktif_text: z.string().nullable().optional()
});

export type KodePajakInput = z.infer<typeof kodePajakSchema>;
