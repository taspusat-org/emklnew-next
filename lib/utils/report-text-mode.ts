/**
 * Sisa jalur text mode yang masih dikerjakan di BROWSER.
 *
 * Cetaknya sendiri sudah pindah ke backend: satu job report menghasilkan PDF
 * grafis, PDF layout text mode, dan .txt ESC/P sekaligus (lihat
 * ReportJobService di emklnew-nest). Yang tersisa di sini cuma yang memang
 * tidak bisa di server — memuat Stimulsoft untuk designer, dan konvensi nama
 * template yang dipakai membangun URL designer.
 */

/**
 * Nama template text mode menurut konvensi — HARUS sama dengan
 * textMrtNameFor di backend (report-job.service.ts), karena backend-lah yang
 * memutuskan ada/tidaknya text mode untuk sebuah laporan.
 *
 *   LaporanKasGantung.mrt   -> LaporanKasGantungTEXT.mrt
 *   LaporanHutangGRAFIS.mrt -> LaporanHutangTEXT.mrt
 */
export function textMrtNameFor(graphicMrt: string): string {
  const base = graphicMrt.replace(/\.mrt$/i, '');
  if (/TEXT$/i.test(base)) return `${base}.mrt`;
  return `${base.replace(/GRAFIS$/i, '')}TEXT.mrt`;
}

const STIMULSOFT_LICENSE_KEY =
  '6vJhGtLLLz2GNviWmUTrhSqnOItdDwjBylQzQcAOiHksEid1Z5nN/hHQewjPL/4/AvyNDbkXgG4Am2U6dyA8Ksinqp' +
  '6agGqoHp+1KM7oJE6CKQoPaV4cFbxKeYmKyyqjF1F1hZPDg4RXFcnEaYAPj/QLdRHR5ScQUcgxpDkBVw8XpueaSFBs' +
  'JVQs/daqfpFiipF1qfM9mtX96dlxid+K/2bKp+e5f5hJ8s2CZvvZYXJAGoeRd6iZfota7blbsgoLTeY/sMtPR2yutv' +
  'gE9TafuTEhj0aszGipI9PgH+A/i5GfSPAQel9kPQaIQiLw4fNblFZTXvcrTUjxsx0oyGYhXslAAogi3PILS/DpymQQ' +
  '0XskLbikFsk1hxoN5w9X+tq8WR6+T9giI03Wiqey+h8LNz6K35P2NJQ3WLn71mqOEb9YEUoKDReTzMLCA1yJoKia6Y' +
  'JuDgUf1qamN7rRICPVd0wQpinqLYjPpgNPiVqrkGW0CQPZ2SE2tN4uFRIWw45/IITQl0v9ClCkO/gwUtwtuugegrqs' +
  'e0EZ5j2V4a1XDmVuJaS33pAVLoUgK0M8RG72';

let stimulsoftPromise: Promise<any> | null = null;

/**
 * Namespace Stimulsoft untuk render di browser: font Tahoma + license key
 * dipasang sekali, hasilnya dipakai ulang.
 *
 * Dynamic import-nya wajib: paket ini berat dan punya dependensi node-only
 * (lihat peta turbopack.resolveAlias di next.config.js), jadi tidak boleh ikut
 * bundle halaman.
 */
export function loadStimulsoft(): Promise<any> {
  if (stimulsoftPromise) return stimulsoftPromise;

  stimulsoftPromise = import(
    'stimulsoft-reports-js/Scripts/stimulsoft.blockly.editor'
  ).then((module: any) => {
    const { Stimulsoft } = module;
    Stimulsoft.Base.StiFontCollection.addOpentypeFontFile(
      '/fonts/tahoma.ttf',
      'Tahoma'
    );
    Stimulsoft.Base.StiFontCollection.addOpentypeFontFile(
      '/fonts/tahomabd.ttf',
      'Tahoma'
    );
    Stimulsoft.Base.StiLicense.Key = STIMULSOFT_LICENSE_KEY;
    return Stimulsoft;
  });

  return stimulsoftPromise;
}

/**
 * Setelan cetak text-mode bawaan — 33 baris/form, 12 CPI (lihat TextModeOptions
 * di CustomPrintText untuk arti tiap field).
 *
 * Ditaruh di modul tanpa dependensi ini supaya viewer dan hook-nya bisa
 * memakai angkanya tanpa ikut menyeret dialog cetak + mrt-converter. Yang
 * MENGIKAT saat mencetak tetap milik backend (report-pdf.service.ts); yang di
 * sini cadangan untuk pratinjau kalau backend belum mengirim setelannya.
 */
export const TEXT_MODE_DEFAULTS = {
  linesPerPage: 33,
  tableBodyRows: [6, 3] as number[],
  cpi: 12,
  useZoomX: true,
  preserveTableBlanks: true
};

/** Gaya yang sedang aktif di tengah baris. */
interface CellStyle {
  bold: boolean;
  italic: boolean;
  underline: boolean;
  /** Karakter di atas 0x7E: ditandai supaya kelihatan sebelum sampai printer. */
  odd: boolean;
}

export interface PreviewSegment extends CellStyle {
  text: string;
}

export interface PreviewLine {
  segments: PreviewSegment[];
  /** Lebar dalam KOLOM yang benar-benar tercetak (kode ESC tidak dihitung). */
  width: number;
}

// ESC <huruf> yang dipasang mrt-converter (STYLE_CODES). G/H = double-strike,
// dipakai sebagian printer sebagai tebal. ESC - n diurus terpisah.
const ESC_STYLE: Record<string, [keyof CellStyle, boolean]> = {
  E: ['bold', true],
  F: ['bold', false],
  G: ['bold', true],
  H: ['bold', false],
  '4': ['italic', true],
  '5': ['italic', false]
};

// ESC <huruf> yang membawa SATU byte parameter. Parameternya bukan teks dan
// tidak boleh ikut tergambar: ESC C + chr(33) (page length 33 baris, dari
// preamble interleaveCpiPages) akan tampil sebagai "!" di awal halaman kalau
// byte-nya tidak ikut dilompati.
const ESC_PARAM = new Set([
  'C',
  'A',
  'J',
  '3',
  ' ',
  'N',
  'Q',
  'l',
  'U',
  'r',
  'S',
  'W',
  'w',
  'x',
  'p'
]);

const sameStyle = (a: CellStyle, b: CellStyle) =>
  a.bold === b.bold &&
  a.italic === b.italic &&
  a.underline === b.underline &&
  a.odd === b.odd;

/**
 * Satu baris berisi kode ESC/P -> potongan bergaya + lebar kolom tercetak.
 *
 * Kode ESC dan karakter kontrol tidak memakan kolom; karakter di atas 0xFF
 * jadi '?' persis seperti saat byte-nya dirakit untuk printer.
 */
export function parsePreviewLine(line: string): PreviewLine {
  const style: CellStyle = {
    bold: false,
    italic: false,
    underline: false,
    odd: false
  };
  const segments: PreviewSegment[] = [];
  let width = 0;

  for (let i = 0; i < line.length; i++) {
    const ch = line[i];

    if (ch === '\x1b') {
      const kode = line[i + 1];

      if (kode === '-') {
        // ESC - n : n = 1 garis bawah nyala, 0 mati.
        style.underline = line[i + 2] === '\x01' || line[i + 2] === '1';
        i += 2;
        continue;
      }

      const ubah = ESC_STYLE[kode];
      if (ubah) (style as any)[ubah[0]] = ubah[1];
      i += ESC_PARAM.has(kode) ? 2 : 1;
      continue;
    }

    const code = ch.charCodeAt(0);
    if (code < 0x20 || code === 0x7f) continue;

    const next: PreviewSegment = {
      ...style,
      odd: code > 0x7e,
      text: code > 0xff ? '?' : ch
    };
    const last = segments[segments.length - 1];
    if (last && sameStyle(last, next)) last.text += next.text;
    else segments.push(next);

    width++;
  }

  return { segments, width };
}

/**
 * Ada isi yang benar-benar tercetak di baris ini? Spasi dan kode ESC tidak
 * dihitung — baris berisi spasi saja memang kosong di kertas, dan ekor
 * `ESC @` sesudah form feed terakhir bukan halaman.
 */
const adaIsi = (baris: string) =>
  parsePreviewLine(baris).segments.some((s) => /\S/.test(s.text));

/**
 * Stream ESC/P -> baris per halaman form, untuk digambar di layar.
 *
 * Pemisah halamannya form feed, sama seperti yang dipakai printer. Halaman
 * yang isinya cuma kode kontrol dibuang — ekor `ESC @` sesudah form feed
 * terakhir bukan halaman. Baris kosong di UJUNG halaman ikut dibuang (form
 * feed-nya yang membawa kertas ke form berikutnya), tapi baris kosong di awal
 * dan tengah dipertahankan: itu yang menaruh isi di posisi form pra-cetak.
 */
export function pecahHalamanTeks(teks: string): string[][] {
  return teks
    .split('\f')
    .map((isi) => {
      const baris = isi.split('\n').map((b) => b.replace(/\r$/, ''));
      while (baris.length > 0 && !adaIsi(baris[baris.length - 1])) baris.pop();
      return baris;
    })
    .filter((baris) => baris.some(adaIsi));
}
