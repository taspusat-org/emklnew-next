import { z } from 'zod';
import { dynamicRequiredMessage } from '@/lib/utils';

const optionalText = z.string().nullable().optional();

export const relasiSchema = z.object({
  id: z.string().nullable().optional(),

  // statusrelasi, statustitip & statusaktif = id parameter (varchar), bukan angka.
  statusrelasi: z
    .string()
    .min(1, { message: dynamicRequiredMessage('STATUS RELASI') }),
  statusrelasi_text: optionalText,

  nama: z
    .string()
    .trim()
    .nonempty({ message: dynamicRequiredMessage('NAMA') }),

  coagiro: optionalText,
  coagiro_ket: optionalText,
  coapiutang: optionalText,
  coapiutang_ket: optionalText,
  coahutang: optionalText,
  coahutang_ket: optionalText,

  statustitip: optionalText,
  statustitip_text: optionalText,

  titipcabang_id: optionalText,
  titipcabang: optionalText,

  alamat: optionalText,
  npwp: optionalText,
  namapajak: optionalText,
  alamatpajak: optionalText,

  statusaktif: z
    .string()
    .min(1, { message: dynamicRequiredMessage('STATUS AKTIF') }),
  statusaktif_text: optionalText
});

export type RelasiInput = z.infer<typeof relasiSchema>;
