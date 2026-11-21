import { act, renderHook } from '@testing-library/react';
import { useReportTextMode } from '@/hooks/useReportTextMode';
import { REPORT_TEXT_KEYS } from '@/lib/utils/report-text-mode';

const GRAFIS = 'blob:grafis';
const TEXT_PDF = 'blob:text-pdf';
const TEXT_TXT = 'blob:text-txt';

/** Isi sessionStorage seperti yang ditinggalkan renderReportWithTextMode. */
const seedTextMode = (ownerPdfUrl: string) => {
  sessionStorage.setItem(REPORT_TEXT_KEYS.text, TEXT_TXT);
  sessionStorage.setItem(REPORT_TEXT_KEYS.textPdf, TEXT_PDF);
  sessionStorage.setItem(
    REPORT_TEXT_KEYS.payload,
    JSON.stringify({ pdfUrl: ownerPdfUrl, filename: 'laporan.txt' })
  );
};

describe('useReportTextMode', () => {
  beforeEach(() => {
    sessionStorage.clear();
  });

  it('modul tanpa hasil text mode: tombol tidak tersedia, PDF grafis yang tampil', () => {
    const { result } = renderHook(() => useReportTextMode(GRAFIS));

    expect(result.current.available).toBe(false);
    expect(result.current.mode).toBe('grafis');
    expect(result.current.activePdfUrl).toBe(GRAFIS);
  });

  it('template TEXT ada: tersedia dan DEFAULT-nya text mode', () => {
    seedTextMode(GRAFIS);

    const { result } = renderHook(() => useReportTextMode(GRAFIS));

    expect(result.current.available).toBe(true);
    expect(result.current.mode).toBe('text');
    expect(result.current.activePdfUrl).toBe(TEXT_PDF);
    expect(result.current.textUrl).toBe(TEXT_TXT);
  });

  it('pilihan user mengalahkan default dan tidak dikembalikan sendiri', () => {
    seedTextMode(GRAFIS);

    const { result } = renderHook(() => useReportTextMode(GRAFIS));
    act(() => result.current.setMode('grafis'));

    expect(result.current.mode).toBe('grafis');
    expect(result.current.activePdfUrl).toBe(GRAFIS);
  });

  it('hasil text mode milik dokumen LAIN tidak diwarisi', () => {
    // Satu tab bisa mencetak beberapa modul: .txt laporan sebelumnya masih ada
    // di sessionStorage, tapi pdfUrl pemiliknya bukan yang sedang tampil.
    seedTextMode('blob:laporan-modul-lain');

    const { result } = renderHook(() => useReportTextMode(GRAFIS));

    expect(result.current.available).toBe(false);
    expect(result.current.mode).toBe('grafis');
    expect(result.current.activePdfUrl).toBe(GRAFIS);
  });

  it('PDF text hilang padahal .txt ada: tombol tidak ditawarkan', () => {
    seedTextMode(GRAFIS);
    sessionStorage.removeItem(REPORT_TEXT_KEYS.textPdf);

    const { result } = renderHook(() => useReportTextMode(GRAFIS));

    expect(result.current.available).toBe(false);
  });
});
