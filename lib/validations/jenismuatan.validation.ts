import { z } from 'zod';
import { dynamicRequiredMessage } from '../utils';

// Aturan sama dengan DTO backend: backend tidak mentransformasi isian, jadi
// trim & max dijaga di kedua sisi (max 100 = CreateJenisMuatanSchema backend).
export const jenismuatanSchema = z.object({
  // id & statusaktif menyimpan id (varchar UUID), bukan angka.
  id: z.string().nullable().optional(),
  nama: z
    .string()
    .trim()
    .nonempty({ message: dynamicRequiredMessage('NAMA') })
    .max(100, { message: 'NAMA MAKSIMAL 100 KARAKTER' }),
  keterangan: z
    .string()
    .trim()
    .nonempty({ message: dynamicRequiredMessage('KETERANGAN') }),

  statusaktif: z
    .string()
    .min(1, { message: dynamicRequiredMessage('STATUS AKTIF') }),

  statusaktif_text: z.string().nullable().optional()
});

export type JenisMuatanInput = z.infer<typeof jenismuatanSchema>;
