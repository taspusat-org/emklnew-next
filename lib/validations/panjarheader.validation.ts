import { z } from 'zod';
import { dynamicRequiredMessage } from '../utils';

/** Maksimal 16 digit sebelum titik desimal, 2 digit sesudahnya. */
const ANGKA_PATTERN = /^\d{1,16}(\.\d{1,2})?$/;

/**
 * "100,000.5" -> "100000.50"; null bila bukan angka >= 0 yang valid. Sama
 * dengan normalizeAngka di DTO backend (create-panjarheader.dto.ts). Diolah
 * sebagai teks supaya "12abc" ditolak (parseFloat menerimanya).
 */
export const normalizeAngka = (value: unknown): string | null => {
  if (value === null || value === undefined) return null;
  const cleaned = String(value).trim().replace(/,/g, '');
  if (!ANGKA_PATTERN.test(cleaned)) return null;
  const [intPart, decPart = ''] = cleaned.split('.');
  return `${intPart.replace(/^0+(?=\d)/, '')}.${decPart.padEnd(2, '0')}`;
};

/** Tanggal kalender DD-MM-YYYY yang benar-benar ada (31-02 ditolak). */
const isValidDate = (value: string): boolean => {
  const match = /^(\d{2})-(\d{2})-(\d{4})$/.exec(value);
  if (!match) return false;
  const [day, month, year] = match.slice(1).map(Number);
  const date = new Date(year, month - 1, day);
  return (
    date.getFullYear() === year &&
    date.getMonth() === month - 1 &&
    date.getDate() === day
  );
};

const requiredText = (label: string) =>
  z
    .string({
      required_error: dynamicRequiredMessage(label),
      invalid_type_error: dynamicRequiredMessage(label)
    })
    .trim()
    .min(1, { message: dynamicRequiredMessage(label) });

/** Estimasi/nominal dari InputCurrency ("100,000.00"): wajib, angka, > 0. */
const angkaPositif = (label: string) =>
  z
    .union([z.string(), z.number()], {
      required_error: dynamicRequiredMessage(label),
      invalid_type_error: dynamicRequiredMessage(label)
    })
    .superRefine((value, ctx) => {
      const raw = String(value).trim();
      const normalized = normalizeAngka(raw);
      if (raw === '') {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: dynamicRequiredMessage(label)
        });
      } else if (raw.startsWith('-')) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: `${label} TIDAK BOLEH NEGATIF`
        });
      } else if (normalized === null) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: `${label} HARUS ANGKA, MAKSIMAL 16 DIGIT DAN 2 DESIMAL`
        });
      } else if (Number(normalized) === 0) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: `${label} HARUS LEBIH DARI 0`
        });
      }
    });

/** id baris: uuid v7 (teks) untuk baris tersimpan, kosong untuk baris baru. */
const idBaris = z.union([z.string(), z.number()]).nullable().optional();

export const PanjarDetailSchema = z.object({
  id: idBaris,
  nobukti: z.string().nullable().optional(),
  panjar_id: idBaris,
  // Kolom bantu LookUp (tidak disimpan).
  orderanmuatan_id: idBaris,
  orderanmuatan_nobukti: requiredText('ORDERAN MUATAN'),
  estimasi: angkaPositif('ESTIMASI'),
  nominal: angkaPositif('NOMINAL'),
  keterangan: z.string().trim().nullable().optional(),
  info: z.string().nullable().optional()
});
export type PanjarDetailInput = z.infer<typeof PanjarDetailSchema>;

/**
 * Detail boleh kosong (panjar tanpa rincian, total 0). Orderan yang sama dua
 * kali ditolak di baris keduanya — aturan sama dengan backend.
 */
const detailsSchema = z.array(PanjarDetailSchema).superRefine((rows, ctx) => {
  const seen = new Map<string, number>();
  rows.forEach((row, index) => {
    const key = String(row?.orderanmuatan_nobukti ?? '')
      .trim()
      .toUpperCase();
    if (!key) return;
    const first = seen.get(key);
    if (first !== undefined) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: [index, 'orderanmuatan_nobukti'],
        message: `ORDERAN MUATAN ${key} SUDAH ADA DI BARIS ${first + 1}`
      });
    } else {
      seen.set(key, index);
    }
  });
});

// Aturan sama dengan PanjarHeaderFieldsSchema backend. Nomor bukti hanya
// ditampilkan: diterbitkan backend saat simpan dan tidak berubah saat edit.
export const panjarHeaderSchema = z.object({
  id: idBaris,
  nobukti: z.string().nullable().optional(),

  // InputDatePicker bisa mengirim mask 'DD-MM-YYYY' saat kosong.
  tglbukti: z
    .string({
      required_error: dynamicRequiredMessage('TGL BUKTI'),
      invalid_type_error: dynamicRequiredMessage('TGL BUKTI')
    })
    .trim()
    .superRefine((value, ctx) => {
      if (value === '' || value === 'DD-MM-YYYY') {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: dynamicRequiredMessage('TGL BUKTI')
        });
      } else if (!isValidDate(value)) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: 'TGL BUKTI TIDAK VALID (DD-MM-YYYY)'
        });
      }
    }),

  jenisorder_id: requiredText('JENIS ORDER'),
  jenisorder_nama: z.string().nullable().optional(),
  biayaemkl_id: requiredText('BIAYA EMKL'),
  biayaemkl_nama: z.string().nullable().optional(),
  keterangan: requiredText('KETERANGAN'),

  details: detailsSchema
});

export type panjarHeaderInput = z.infer<typeof panjarHeaderSchema>;
