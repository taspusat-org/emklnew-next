/**
 * Tipe untuk mrt-converter.js. File-nya sengaja tetap JavaScript murni supaya
 * bisa disalin apa adanya ke aplikasi lain (mis. dimuat lewat <script>), jadi
 * tipenya dideklarasikan di sini.
 *
 * Yang dideklarasikan hanya fungsi yang dipakai dari sisi TypeScript. Fungsi
 * lain di mrt-converter.js adalah tahap internal convertReportText.
 */

/**
 * Versi isi converter. Backend mengirim versinya bersama template, dan
 * designer memperingatkan kalau salinan browser ini berbeda — tanpa itu
 * pratinjau bisa diam-diam menggambar hasil yang bukan hasil cetak.
 */
export const MRT_CONVERTER_VERSION: number;

export interface ConvertReportTextOptions {
  /** Page length ESC C. 0 / kosong = tanpa preamble ESC/P. */
  linesPerPage?: number;
  /** Pertahankan baris kosong di dalam segmen DATA tabel. */
  preserveTableBlanks?: boolean;
  /** Tinggi tetap blok tabel per halaman, mis. [6, 3] = isi tabel, kotak TTD. */
  tableBodyRows?: number | number[];
  /** 'convert' = penanda @B/@I/@U jadi kode ESC/P, 'strip' = dibuang saja. */
  styleMarkers?: 'convert' | 'strip' | false;
}

export function convertReportText(
  text: string,
  options?: ConvertReportTextOptions
): string;

/** zoomX StiTxtExportSettings supaya grid karakter serapat pitch printer. */
export function cpiToZoomX(cpi: number): number;

/** Escape code pemilih CPI yang disisipkan di awal tiap halaman. */
export function buildCpiPrefix(cpi: number): string;

/** ESC @ / ESC 2 / ESC C <n> — dipasang sekali di paling depan. */
export function buildPageLengthPreamble(linesPerPage: number): string;

/** ESC @ — dipasang sekali di paling belakang. */
export function buildResetSuffix(): string;

export interface CpiVariant {
  cpi: number;
  /** Sudah lewat convertReportText TANPA linesPerPage. */
  text: string;
}

export interface InterleaveCpiPagesOptions {
  linesPerPage?: number;
  /** false = hasil bersih tanpa kode kontrol (mode download / cek isi). */
  escapeCodes?: boolean;
}

export function interleaveCpiPages(
  variants: CpiVariant[],
  options?: InterleaveCpiPagesOptions
): string;

export function replaceBorderChars(text: string): string;
export function appendEject(text: string, linesPerPage: number): string;
