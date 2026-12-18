import { z } from 'zod';
import { dynamicRequiredMessage } from '../utils';

/** Maksimal 16 digit sebelum titik desimal, 2 digit sesudahnya. */
const ANGKA_PATTERN = /^\d{1,16}(\.\d{1,2})?$/;

/**
 * "100,000.5" -> "100000.50"; null bila bukan angka >= 0 yang valid. Sama
 * dengan normalizeNominal di DTO backend
 * (create-pengembaliankasgantungheader.dto.ts).
 */
export const normalizeNominal = (value: unknown): string | null => {
  if (value === null || value === undefined) return null;
  const cleaned = String(value).trim().replace(/,/g, '');
  if (!ANGKA_PATTERN.test(cleaned)) return null;
  const [intPart, decPart = ''] = cleaned.split('.');
  return `${intPart.replace(/^0+(?=\d)/, '')}.${decPart.padEnd(2, '0')}`;
};

/**
 * Nomor bukti kas gantung sebuah baris rincian. Baris dari lookup kas gantung
 * membawanya di `nobukti`, baris tersimpan di `kasgantung_nobukti`.
 */
export const kasgantungNobuktiOf = (row: {
  kasgantung_nobukti?: string | null;
  nobukti?: string | null;
}): string => String(row?.kasgantung_nobukti ?? row?.nobukti ?? '').trim();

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

/**
 * Nominal dari sel rincian ("100,000.00"): wajib, angka, > 0. null/undefined
 * (baris dicentang tapi belum diisi) diperlakukan sebagai kosong supaya
 * pesannya "WAJIB DIISI", bukan "Invalid input" dari union.
 */
const nominalPositif = z.preprocess(
  (value) => (value === null || value === undefined ? '' : value),
  z.union([z.string(), z.number()]).superRefine((value, ctx) => {
    const raw = String(value).trim();
    const normalized = normalizeNominal(raw);
    if (raw === '') {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: dynamicRequiredMessage('NOMINAL')
      });
    } else if (raw.startsWith('-')) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: 'NOMINAL TIDAK BOLEH NEGATIF'
      });
    } else if (normalized === null) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: 'NOMINAL HARUS ANGKA, MAKSIMAL 16 DIGIT DAN 2 DESIMAL'
      });
    } else if (Number(normalized) === 0) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: 'NOMINAL HARUS LEBIH DARI 0'
      });
    }
  })
);

export const pengembalianKasGantungDetailSchema = z.object({
  // Baris lookup kas gantung membawa id number (BUKAN id
  // pengembaliankasgantungdetail); backend mencocokkan lewat nomor bukti kas
  // gantung, jadi id hanya diteruskan.
  id: z.union([z.string(), z.number()]).nullable().optional(),
  penerimaandetail_id: z.string().nullable().optional(),
  nobukti: z.string().nullable().optional(),
  kasgantung_nobukti: z.string().nullable().optional(),
  keterangan: z.string().nullable().optional(),
  nominal: nominalPositif
});
export type PengembalianKasGantungDetailInput = z.infer<
  typeof pengembalianKasGantungDetailSchema
>;

/**
 * Minimal satu kas gantung; tiap baris harus punya nomor bukti kas gantung dan
 * kas gantung yang sama tidak boleh dua kali (ditolak di baris keduanya). Aturan
 * sama dengan backend. Batas sisa kas gantung hanya dicek backend karena
 * sisanya bisa berubah oleh transaksi lain.
 */
const detailsSchema = z
  .array(pengembalianKasGantungDetailSchema, {
    required_error: 'PILIH MINIMAL SATU KAS GANTUNG YANG DIKEMBALIKAN',
    invalid_type_error: 'PILIH MINIMAL SATU KAS GANTUNG YANG DIKEMBALIKAN'
  })
  .min(1, { message: 'PILIH MINIMAL SATU KAS GANTUNG YANG DIKEMBALIKAN' })
  .superRefine((rows, ctx) => {
    const seen = new Map<string, number>();
    rows.forEach((row, index) => {
      const key = kasgantungNobuktiOf(row).toUpperCase();
      if (!key) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: [index, 'kasgantung_nobukti'],
          message: 'NO BUKTI KAS GANTUNG WAJIB DIISI'
        });
        return;
      }
      const first = seen.get(key);
      if (first !== undefined) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: [index, 'kasgantung_nobukti'],
          message: `KAS GANTUNG ${key} SUDAH ADA DI BARIS ${first + 1}`
        });
      } else {
        seen.set(key, index);
      }
    });
  });

/**
 * Aturan sama dengan PengembalianKasGantungHeaderFieldsSchema backend. Nomor
 * bukti & nomor bukti penerimaan hanya ditampilkan: diterbitkan backend.
 * bank_id, relasi_id & alatbayar_id = varchar UUID, BUKAN number.
 */
export const pengembalianKasGantungHeaderSchema = z.object({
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

  keterangan: z.string().nullable().optional(),

  bank_id: requiredText('KAS/BANK'),
  bank_text: z.string().nullable().optional(),
  bank_nama: z.string().nullable().optional(),

  penerimaan_nobukti: z.string().nullable().optional(),

  coakasmasuk: z.string().nullable().optional(),
  coakasmasuk_text: z.string().nullable().optional(),
  coakasmasuk_nama: z.string().nullable().optional(),

  relasi_id: z.string().nullable().optional(),
  relasi_text: z.string().nullable().optional(),
  relasi_nama: z.string().nullable().optional(),

  alatbayar_id: z.string().nullable().optional(),
  alatbayar_text: z.string().nullable().optional(),
  alatbayar_nama: z.string().nullable().optional(),

  details: detailsSchema
});
export type PengembalianKasGantungHeaderInput = z.infer<
  typeof pengembalianKasGantungHeaderSchema
>;
