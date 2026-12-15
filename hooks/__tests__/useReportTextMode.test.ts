import { act, renderHook } from '@testing-library/react';
import { useReportTextMode } from '@/hooks/useReportTextMode';
import { TEXT_MODE_DEFAULTS } from '@/lib/utils/report-text-mode';

const GRAFIS = 'blob:grafis';
const TEXT_TXT = 'blob:text-txt';

describe('useReportTextMode', () => {
  it('tanpa berkas text mode: tab tidak tersedia, PDF grafis yang tampil', () => {
    const { result } = renderHook(() => useReportTextMode({ pdfUrl: GRAFIS }));

    expect(result.current.available).toBe(false);
    expect(result.current.mode).toBe('grafis');
    expect(result.current.pdfUrl).toBe(GRAFIS);
    expect(result.current.textUrl).toBeNull();
  });

  it('ada .txt text mode: tersedia dan DEFAULT-nya text mode', () => {
    const { result } = renderHook(() =>
      useReportTextMode({ pdfUrl: GRAFIS, textUrl: TEXT_TXT })
    );

    expect(result.current.available).toBe(true);
    expect(result.current.mode).toBe('text');
    expect(result.current.textUrl).toBe(TEXT_TXT);
    // Text mode tidak punya PDF sendiri — PDF-nya tetap yang grafis.
    expect(result.current.pdfUrl).toBe(GRAFIS);
  });

  it('user boleh pindah manual ke grafis, dan pilihannya bertahan', () => {
    const { result } = renderHook(() =>
      useReportTextMode({ pdfUrl: GRAFIS, textUrl: TEXT_TXT })
    );
    act(() => result.current.setMode('grafis'));

    expect(result.current.mode).toBe('grafis');
    expect(result.current.pdfUrl).toBe(GRAFIS);
  });

  it('setelan form dari backend dipakai apa adanya', () => {
    const { result } = renderHook(() =>
      useReportTextMode({
        pdfUrl: GRAFIS,
        textUrl: TEXT_TXT,
        linesPerPage: 66,
        cpi: 10
      })
    );

    expect(result.current.linesPerPage).toBe(66);
    expect(result.current.cpi).toBe(10);
  });

  it('backend tidak mengirim setelan: jatuh ke default, bukan 0', () => {
    const { result } = renderHook(() =>
      useReportTextMode({ pdfUrl: GRAFIS, textUrl: TEXT_TXT })
    );

    expect(result.current.linesPerPage).toBe(TEXT_MODE_DEFAULTS.linesPerPage);
    expect(result.current.cpi).toBe(TEXT_MODE_DEFAULTS.cpi);
  });
});
