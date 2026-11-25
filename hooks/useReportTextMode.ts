'use client';

import { useState } from 'react';

/** Mode tampilan viewer: PDF grafis atau PDF layout text mode. */
export type ReportViewMode = 'grafis' | 'text';

/** Ukuran halaman template .mrt, dari backend. */
export interface ReportPaperSize {
  widthMm: number;
  heightMm: number;
}

export interface ReportTextModeSource {
  /** PDF grafis — dokumen utama laporan. */
  pdfUrl?: string | null;
  /** PDF hasil render template TEXT: yang tampil saat tab Text Mode dipilih. */
  textPdfUrl?: string | null;
  /** .txt ESC/P yang dikirim ke Print Agent. */
  textUrl?: string | null;
  /** Nama file saat PRINT_TEXT_MODE = 'download'. */
  filename?: string | null;
  /** Ukuran halaman template, diteruskan ke Print Agent saat mencetak. */
  paper?: ReportPaperSize | null;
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
  /** PDF yang harus tampil di viewer sekarang. */
  activePdfUrl: string | null;
  textUrl: string | null;
  filename: string | null;
  paper: ReportPaperSize | null;
}

/**
 * Sisi KONSUMEN text mode di viewer.
 *
 * Ketiga URL-nya datang dari job report di backend: satu job menghasilkan PDF
 * grafis, PDF layout text mode, dan .txt ESC/P (lihat ReportJobService di
 * emklnew-nest). Dua yang terakhir HANYA ada kalau modulnya punya template
 * `<nama>TEXT.mrt` di folder `reports` backend — kalau tidak ada, hook ini
 * mengembalikan `available: false` dan viewer tampil persis seperti modul lain.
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
  const textPdfUrl = source.textPdfUrl ?? null;
  const textUrl = source.textUrl ?? null;

  // Butuh DUA-duanya: .txt untuk dicetak dan PDF-nya untuk ditampilkan. Kalau
  // salah satu hilang, tab tidak ditawarkan — lebih baik daripada tab yang
  // menampilkan dokumen yang salah.
  const available = Boolean(textUrl && textPdfUrl);

  // Permintaan user: kalau template TEXT-nya ada, text mode yang jadi default.
  // Tanpa text mode, mode-nya selalu grafis apa pun yang pernah dipilih.
  const mode: ReportViewMode = available ? picked ?? 'text' : 'grafis';

  return {
    available,
    mode,
    setMode: setPicked,
    activePdfUrl: mode === 'text' ? textPdfUrl : pdfUrl,
    textUrl: available ? textUrl : null,
    filename: source.filename ?? null,
    paper: available ? source.paper ?? null : null
  };
}
