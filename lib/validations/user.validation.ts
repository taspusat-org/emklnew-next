import { z } from 'zod';
import { isValidAscii } from './keyboard.validation';
import { REQUIRED_FIELD } from '@/constants/validation';
import { dynamicRequiredMessage } from '../utils';

export const userSchema = z.object({
  id: z.string().nullable().optional(),
  username: z
    .string()
    .nonempty({ message: dynamicRequiredMessage('USERNAME') })
    .refine(
      (value) => isValidAscii(value),
      'Username mengandung karakter tidak valid'
    ),

  name: z
    .string()
    .nonempty({ message: dynamicRequiredMessage('NAMA') })
    .refine(
      (value) => isValidAscii(value),
      'Name mengandung karakter tidak valid'
    ),

  email: z.string().nullable().optional(),

  statusaktif: z.string().min(1, `${REQUIRED_FIELD}`),
  // karyawan.id kini uuid v7 (varchar) — z.number() membuat payload lookup
  // karyawan selalu gagal validasi.
  karyawan_id: z.string().nullable().optional(),
  namakaryawan: z.string().nullable().optional(),
  userId: z.string().nullable().optional(),
  text: z.string().nullable().optional()
});

export type UserInput = z.infer<typeof userSchema>;

export const userRoleSchema = z.object({
  // id user adalah UUID teks (mis. 02-E0CF9E01-...), bukan angka.
  // z.number() membuat Number(id) = NaN lolos ke .min(1) lalu gagal diam —
  // tombol simpan seolah tidak melakukan apa-apa. Samakan dengan
  // userAclSchema yang sudah memakai z.string().
  userId: z.string().nonempty('User ID wajib diisi'),
  roleIds: z.array(z.string()).optional(),

  username: z.string().nonempty('Username wajib diisi')
});
export type UserRoleInput = z.infer<typeof userRoleSchema>;

export const userAclSchema = z.object({
  userId: z.string().nonempty('User ID wajib diisi'),
  data: z.array(z.string().nullable().optional())
});

export type UserAclInput = z.infer<typeof userAclSchema>;
