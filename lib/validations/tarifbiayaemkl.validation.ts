import { z } from 'zod';
import { dynamicRequiredMessage } from '../utils';

/** numeric(18,2): maksimal 16 digit sebelum titik desimal, 2 digit sesudahnya. */
const NOMINAL_PATTERN = /^\d{1,16}(\.\d{1,2})?$/;

/**
 * "1,250,000.5" -> "1250000.50"; null bila bukan angka >= 0 yang muat di
 * numeric(18,2). Sama dengan normalizeNominal di DTO backend. Diolah sebagai
 * teks (bukan Number) supaya nilai di atas presisi double tetap utuh.
 */
export const normalizeNominal = (value: unknown): string | null => {
  if (value === null || value === undefined) return null;
  const cleaned = String(value).trim().replace(/,/g, '');
  if (!NOMINAL_PATTERN.test(cleaned)) return null;
  const [intPart, decPart = ''] = cleaned.split('.');
  return `${intPart.replace(/^0+(?=\d)/, '')}.${decPart.padEnd(2, '0')}`;
};

/**
 * "1250000.5" -> "1,250,000.50" untuk tampilan grid. Sengaja tidak memakai
 * formatCurrency (lewat Number). Nilai yang bukan angka dikembalikan apa adanya.
 */
export const formatNominal = (value: string | null | undefined): string => {
  if (value === null || value === undefined || String(value).trim() === '') {
    return '';
  }
  const match = /^(-?)(\d+)(?:\.(\d+))?$/.exec(String(value).trim());
  if (!match) return String(value);
  const [, sign, intPart, decPart = ''] = match;
  const grouped = intPart.replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  return `${sign}${grouped}.${decPart.padEnd(2, '0').slice(0, 2)}`;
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

// Aturan sama dengan TarifbiayaemklFieldsSchema backend. Kombinasi biaya EMKL,
// pelayaran, container, tujuan kapal & tgl berlaku dicek unik oleh backend;
// pelanggarannya tiba sebagai pesan teks (alert), bukan error per field.
export const tarifbiayaemklSchema = z.object({
  // id & semua *_id menyimpan id varchar, bukan angka.
  id: z.string().nullable().optional(),

  biayaemkl_id: requiredText('BIAYA EMKL'),
  biayaemkl_text: z.string().nullable().optional(),
  pelayaran_id: requiredText('PELAYARAN'),
  pelayaran_text: z.string().nullable().optional(),
  container_id: requiredText('CONTAINER'),
  container_text: z.string().nullable().optional(),
  tujuankapal_id: requiredText('TUJUAN KAPAL'),
  tujuankapal_text: z.string().nullable().optional(),

  // InputDatePicker selalu menampilkan mask: kosong bisa tiba sebagai '' atau
  // 'DD-MM-YYYY', isian setengah jadi berisi huruf mask (mis. '12-MM-YYYY').
  tglberlaku: z
    .string({
      required_error: dynamicRequiredMessage('TGL BERLAKU'),
      invalid_type_error: dynamicRequiredMessage('TGL BERLAKU')
    })
    .trim()
    .superRefine((value, ctx) => {
      if (value === '' || value === 'DD-MM-YYYY') {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: dynamicRequiredMessage('TGL BERLAKU')
        });
      } else if (!isValidDate(value)) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: 'TGL BERLAKU TIDAK VALID (DD-MM-YYYY)'
        });
      }
    }),

  // InputCurrency mengirim teks terformat ("1,250,000.00").
  nominal: z
    .string({
      required_error: dynamicRequiredMessage('NOMINAL'),
      invalid_type_error: dynamicRequiredMessage('NOMINAL')
    })
    .trim()
    .superRefine((value, ctx) => {
      if (value === '') {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: dynamicRequiredMessage('NOMINAL')
        });
      } else if (value.startsWith('-')) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: 'NOMINAL TIDAK BOLEH NEGATIF'
        });
      } else if (normalizeNominal(value) === null) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: 'NOMINAL HARUS ANGKA, MAKSIMAL 16 DIGIT DAN 2 DESIMAL'
        });
      }
    }),

  keterangan: z.string().trim().nullable().optional(),

  statusaktif: requiredText('STATUS AKTIF'),
  statusaktif_text: z.string().nullable().optional()
});

export type TarifbiayaemklInput = z.infer<typeof tarifbiayaemklSchema>;
