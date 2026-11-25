import { act, renderHook } from '@testing-library/react';
import { useReportTextMode } from '@/hooks/useReportTextMode';

const GRAFIS = 'blob:grafis';
const TEXT_PDF = 'blob:text-pdf';
const TEXT_TXT = 'blob:text-txt';

describe('useReportTextMode', () => {
  it('tanpa berkas text mode: tab tidak tersedia, PDF grafis yang tampil', () => {
    const { result } = renderHook(() => useReportTextMode({ pdfUrl: GRAFIS }));

    expect(result.current.available).toBe(false);
    expect(result.current.mode).toBe('grafis');
    expect(result.current.activePdfUrl).toBe(GRAFIS);
    expect(result.current.textUrl).toBeNull();
  });

  it('berkas text mode lengkap: tersedia dan DEFAULT-nya text mode', () => {
    const { result } = renderHook(() =>
      useReportTextMode({
        pdfUrl: GRAFIS,
        textPdfUrl: TEXT_PDF,
        textUrl: TEXT_TXT
      })
    );

    expect(result.current.available).toBe(true);
    expect(result.current.mode).toBe('text');
    expect(result.current.activePdfUrl).toBe(TEXT_PDF);
    expect(result.current.textUrl).toBe(TEXT_TXT);
  });

  it('user boleh pindah manual ke grafis, dan pilihannya bertahan', () => {
    const { result } = renderHook(() =>
      useReportTextMode({
        pdfUrl: GRAFIS,
        textPdfUrl: TEXT_PDF,
        textUrl: TEXT_TXT
      })
    );
    act(() => result.current.setMode('grafis'));

    expect(result.current.mode).toBe('grafis');
    expect(result.current.activePdfUrl).toBe(GRAFIS);
  });

  it('PDF text hilang padahal .txt ada: tab tidak ditawarkan', () => {
    const { result } = renderHook(() =>
      useReportTextMode({ pdfUrl: GRAFIS, textUrl: TEXT_TXT })
    );

    expect(result.current.available).toBe(false);
    expect(result.current.activePdfUrl).toBe(GRAFIS);
  });
});
