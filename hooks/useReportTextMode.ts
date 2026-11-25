'use client';

import { useState } from 'react';
import { TEXT_MODE_DEFAULTS } from '@/lib/utils/report-text-mode';

/** Mode tampilan viewer: PDF grafis atau grid karakter text mode. */
export type ReportViewMode = 'grafis' | 'text';

/** Ukuran halaman template .mrt, dari backend. */
export interface ReportPaperSize {
  widthMm: number;
  heightMm: number;
}

export interface ReportTextModeSource {
  /** PDF grafis — dokumen utama laporan. */
  pdfUrl?: string | null;
  /** .txt ESC/P: dikirim ke Print Agent DAN digambar di tab Text Mode. */
  textUrl?: string | null;
  /** Nama file saat PRINT_TEXT_MODE = 'download'. */
  filename?: string | null;
  /** Ukuran halaman template, diteruskan ke Print Agent saat mencetak. */
  paper?: ReportPaperSize | null;
  /** Tinggi form & pitch yang dipakai backend saat merakit .txt-nya. */
  linesPerPage?: number | null;
  cpi?: number | null;
}

/**
 * Satu objek berisi seluruh keadaan text mode untuk viewer. Dioper apa adanya
 * sebagai argumen ke-6 HeaderPdfViewer — modul tidak merakit apa pun.
 */
export interface ReportTextModeViewer {
  /** Laporan ini punya hasil text mode: tab Grafis/Text boleh ditampilkan. */
  available: boolean;
  /** Tab yang sedang aktif. Default 'text' kalau available. */
  mode: ReportViewMode;
  setMode: (mode: ReportViewMode) => void;
  /** PDF grafis — satu-satunya PDF laporan ini. */
  pdfUrl: string | null;
  textUrl: string | null;
  filename: string | null;
  paper: ReportPaperSize | null;
  /** Tinggi form dalam baris, untuk menggambar kertas text mode. */
  linesPerPage: number;
  cpi: number;
}

/**
 * Sisi KONSUMEN text mode di viewer.
 *
 * `textUrl` datang dari job report di backend: satu job menghasilkan PDF
 * grafis dan .txt ESC/P (lihat ReportJobService di emklnew-nest). Yang kedua
 * HANYA ada kalau modulnya punya template `<nama>TEXT.mrt` di folder `reports`
 * backend — kalau tidak ada, hook ini mengembalikan `available: false` dan
 * viewer tampil persis seperti modul lain.
 *
 * Text mode TIDAK punya PDF sendiri: yang tampil di tab Text adalah grid
 * karakter yang digambar dari .txt yang sama dengan yang dicetak, jadi yang
 * dilihat user memang yang keluar di kertas.
 *
 * Tidak menyentuh sessionStorage sama sekali: semuanya lewat props, jadi hook
 * ini sama saja dipakai di modal viewer maupun halaman report.
 */
export function useReportTextMode(
  source: ReportTextModeSource
): ReportTextModeViewer {
  // null = user belum menyentuh tab, jadi mode-nya masih ikut default.
  const [picked, setPicked] = useState<ReportViewMode | null>(null);

  const pdfUrl = source.pdfUrl ?? null;
  const textUrl = source.textUrl ?? null;
  const available = Boolean(textUrl);

  // Permintaan user: kalau template TEXT-nya ada, text mode yang jadi default.
  // Tanpa text mode, mode-nya selalu grafis apa pun yang pernah dipilih.
  const mode: ReportViewMode = available ? picked ?? 'text' : 'grafis';

  return {
    available,
    mode,
    setMode: setPicked,
    pdfUrl,
    textUrl: available ? textUrl : null,
    filename: source.filename ?? null,
    paper: available ? source.paper ?? null : null,
    // Cadangan kalau backend belum mengirim setelannya: angka yang sama
    // dengan default backend, supaya kertasnya tidak salah tinggi.
    linesPerPage: source.linesPerPage ?? TEXT_MODE_DEFAULTS.linesPerPage,
    cpi: source.cpi ?? TEXT_MODE_DEFAULTS.cpi
  };
}
