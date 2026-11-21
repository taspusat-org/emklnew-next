'use client';

import { useEffect, useState } from 'react';
import type { ReportTextPayload } from '@/lib/apis/report.api';
import { REPORT_TEXT_KEYS } from '@/lib/utils/report-text-mode';

/** Mode tampilan viewer: PDF grafis atau PDF layout text mode. */
export type ReportViewMode = 'grafis' | 'text';

/**
 * Satu objek berisi seluruh keadaan text mode untuk viewer. Dioper apa adanya
 * sebagai argumen ke-6 HeaderPdfViewer — modul tidak perlu merakit apa pun.
 */
export interface ReportTextModeViewer {
  /** Template text mode-nya ada: tombol TEXT MODE boleh ditampilkan. */
  available: boolean;
  /** Mode yang sedang aktif. Default 'text' kalau available. */
  mode: ReportViewMode;
  setMode: (mode: ReportViewMode) => void;
  /** PDF yang harus tampil di viewer sekarang. */
  activePdfUrl: string | null;
  /** .txt ESC/P untuk Print Agent. */
  textUrl: string | null;
  /** .txt murni Stimulsoft (mode develop). */
  originalUrl: string | null;
  payload: ReportTextPayload | null;
}

const read = (key: string): string | null => {
  try {
    return sessionStorage.getItem(key);
  } catch {
    // sessionStorage diblokir (mode privat) -> anggap tidak ada text mode.
    return null;
  }
};

/**
 * Sisi KONSUMEN text mode: baca hasil cetakan yang dititipkan
 * renderReportWithTextMode, lalu kelola tombol GRAPHIC MODE / TEXT MODE.
 *
 * Dipakai di halaman viewer (app/reports/<modul>/page.tsx):
 *
 *   const textMode = useReportTextMode(pdfUrl);
 *   const layoutPluginInstance = HeaderPdfViewer(
 *     handleExport,
 *     onPrint,
 *     printPluginInstance,
 *     zoomPluginInstance,
 *     textMode.activePdfUrl,
 *     textMode
 *   );
 *
 * Lalu pakai `textMode.activePdfUrl` sebagai fileUrl Viewer-nya. Modul yang
 * templatenya tidak punya versi TEXT tetap boleh memanggil hook ini: hasilnya
 * `available: false`, `activePdfUrl` = PDF grafis, dan tombolnya tidak muncul.
 *
 * @param graphicPdfUrl PDF grafis yang sudah dibaca halaman dari sessionStorage
 */
export function useReportTextMode(
  graphicPdfUrl: string | null
): ReportTextModeViewer {
  const [textPdfUrl, setTextPdfUrl] = useState<string | null>(null);
  const [textUrl, setTextUrl] = useState<string | null>(null);
  const [originalUrl, setOriginalUrl] = useState<string | null>(null);
  const [payload, setPayload] = useState<ReportTextPayload | null>(null);
  // null = user belum menyentuh tombolnya, jadi mode-nya masih ikut default.
  // Disimpan terpisah dari mode efektif supaya default bisa dihitung sesudah
  // sessionStorage terbaca TANPA menimpa pilihan user.
  const [picked, setPicked] = useState<ReportViewMode | null>(null);

  // sessionStorage tidak ada saat render di server, jadi dibaca di effect.
  useEffect(() => {
    setTextPdfUrl(read(REPORT_TEXT_KEYS.textPdf));
    setTextUrl(read(REPORT_TEXT_KEYS.text));
    setOriginalUrl(read(REPORT_TEXT_KEYS.textOriginal));

    const raw = read(REPORT_TEXT_KEYS.payload);
    if (!raw) return;
    try {
      setPayload(JSON.parse(raw));
    } catch {
      setPayload(null);
    }
  }, []);

  // Text mode baru bisa ditawarkan kalau TIGA-tiganya benar: .txt untuk
  // dicetak, PDF-nya untuk ditampilkan, dan keduanya memang milik PDF grafis
  // yang sedang tampil. Pencocokan pdfUrl itu yang membuat modul TANPA
  // template *TEXT.mrt tidak pernah mewarisi .txt modul lain yang kebetulan
  // dicetak lebih dulu di tab yang sama — jadi halaman viewer mana pun boleh
  // memanggil hook ini tanpa menyentuh grid-nya.
  const available = Boolean(
    textUrl && textPdfUrl && graphicPdfUrl && payload?.pdfUrl === graphicPdfUrl
  );

  // Permintaan user: kalau MRT text-nya ada, text mode yang jadi default.
  // Tanpa text mode, mode-nya selalu grafis apa pun yang pernah dipilih.
  const mode: ReportViewMode = available ? picked ?? 'text' : 'grafis';

  const activePdfUrl = mode === 'text' ? textPdfUrl : graphicPdfUrl;

  return {
    available,
    mode,
    setMode: setPicked,
    activePdfUrl,
    // Dikosongkan kalau tidak available, supaya pemanggil tidak pernah
    // memegang .txt milik dokumen lain: apa pun yang bukan null di sini
    // dijamin milik laporan yang sedang tampil.
    textUrl: available ? textUrl : null,
    originalUrl: available ? originalUrl : null,
    payload: available ? payload : null
  };
}
