'use client';

/**
 * Pratinjau cetak text-mode DI DESIGNER: kertas (TextModePaper) + alat ukur di
 * sekelilingnya — jumlah halaman, tinggi form, pitch, lebar terpanjang,
 * penggaris kolom, dan peringatan kalau ada halaman yang kelebihan baris.
 *
 * Yang digambar BUKAN PDF, melainkan baris yang sama persis dengan yang dirakit
 * untuk printer (lihat buildReportTextPages di CustomPrintText) — jadi yang
 * terlihat di sini itulah yang keluar di kertas. Viewer laporan memakai kertas
 * yang sama tanpa alat ukur apa pun (lihat ReportTextViewer).
 */

import React, {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState
} from 'react';
import { FaMinus, FaPlus, FaRulerCombined } from 'react-icons/fa';
import { cn } from '@/lib/utils';
import TextModePaper, {
  lebarKolomMaks
} from '@/components/custom-ui/TextModePaper';

const ZOOM_MIN = 0.3;
const ZOOM_MAX = 3;
const ZOOM_STEP = 1.15;

export interface TextModePreviewProps {
  /** Baris per halaman, dari buildReportTextPages. */
  pages: string[][];
  /** Tinggi form dalam baris (TEXT_MODE_DEFAULTS.linesPerPage). */
  linesPerPage: number;
  /** Pitch printer, untuk keterangan lebar di info bar. */
  cpi: number;
  /** Pesan di atas pratinjau, mis. saat masih menyiapkan atau gagal. */
  notice?: string | null;
  className?: string;
}

const TextModePreview: React.FC<TextModePreviewProps> = ({
  pages,
  linesPerPage,
  cpi,
  notice,
  className
}) => {
  const scrollRef = useRef<HTMLDivElement>(null);
  const paperRef = useRef<HTMLDivElement>(null);
  // null = "lebar layar": skala dihitung ulang tiap area atau isinya berubah.
  const [zoom, setZoom] = useState<number | null>(null);
  const [fitZoom, setFitZoom] = useState(1);
  const [showRuler, setShowRuler] = useState(true);

  const scale = zoom ?? fitZoom;
  // Lebar kertas ikut skala (zoom-nya font-size), jadi lebar aslinya harus
  // dibagi skala yang sedang terpasang — kalau tidak, menghitung ulang "lebar
  // layar" akan mengecilkan kertas terus-menerus.
  const scaleRef = useRef(scale);
  scaleRef.current = scale;

  const lebarKolom = useMemo(() => lebarKolomMaks(pages), [pages]);
  const rejected = pages.filter((p) => p.length > linesPerPage).length;

  const recalcFit = useCallback(() => {
    const area = scrollRef.current;
    const paper = paperRef.current;
    if (!area || !paper || area.clientWidth === 0) return;
    const natural = paper.scrollWidth / (scaleRef.current || 1);
    if (natural <= 0) return;
    const fit = (area.clientWidth - 24) / natural;
    setFitZoom(Math.min(ZOOM_MAX, Math.max(ZOOM_MIN, fit)));
  }, []);

  useEffect(() => {
    recalcFit();
    const area = scrollRef.current;
    if (!area || typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver(recalcFit);
    ro.observe(area);
    return () => ro.disconnect();
  }, [recalcFit, pages]);

  const tombol =
    'flex h-6 items-center justify-center rounded border border-gray-300 bg-white px-1.5 text-gray-600 hover:bg-gray-50';

  return (
    <div className={cn('flex h-full min-h-0 flex-col bg-white', className)}>
      {/* Satu baris info + kendali. Angka yang dipakai saat mendesain ada di
          sini: tinggi form, pitch, dan lebar terpanjang dalam kolom & inci. */}
      <div className="flex flex-row items-center gap-3 border-b border-gray-200 px-3 py-1.5 text-xs text-gray-600">
        <span className="tmp-paper">
          <strong className="font-semibold text-gray-800">
            {pages.length}
          </strong>{' '}
          halaman
          <span className="mx-1.5 text-gray-300">|</span>
          form <strong className="font-semibold">{linesPerPage}</strong> baris
          <span className="mx-1.5 text-gray-300">|</span>
          {cpi} CPI
          <span className="mx-1.5 text-gray-300">|</span>
          terpanjang <strong className="font-semibold">
            {lebarKolom}
          </strong>{' '}
          kolom
          {' ('}
          {(lebarKolom / cpi).toFixed(1).replace('.', ',')} inci{')'}
        </span>

        <span className="ml-auto flex flex-row items-center gap-1">
          <button
            type="button"
            onClick={() => setShowRuler((v) => !v)}
            className={cn(tombol, showRuler && 'bg-gray-100 text-gray-800')}
            title="Penggaris kolom"
            aria-pressed={showRuler}
          >
            <FaRulerCombined />
          </button>
          <button
            type="button"
            onClick={() => setZoom(Math.max(ZOOM_MIN, scale / ZOOM_STEP))}
            className={tombol}
            aria-label="Perkecil"
          >
            <FaMinus />
          </button>
          <button
            type="button"
            onClick={() => setZoom(null)}
            className={cn(tombol, 'tmp-paper min-w-[70px] tabular-nums')}
            title="Pas-kan ke lebar layar"
          >
            {zoom === null ? 'Lebar layar' : `${Math.round(scale * 100)}%`}
          </button>
          <button
            type="button"
            onClick={() => setZoom(Math.min(ZOOM_MAX, scale * ZOOM_STEP))}
            className={tombol}
            aria-label="Perbesar"
          >
            <FaPlus />
          </button>
        </span>
      </div>

      {/* Peringatan hanya muncul kalau memang ada halaman yang akan ditolak. */}
      {rejected > 0 ? (
        <div className="tmp-paper border-b border-red-200 bg-red-50 px-3 py-1.5 text-xs text-red-700">
          <strong className="font-semibold">
            {rejected} halaman melebihi {linesPerPage} baris
          </strong>{' '}
          — cetak akan ditolak. Kurangi tinggi band, atau sesuaikan{' '}
          <code className="rounded bg-red-100 px-1">tableBodyRows</code>.
        </div>
      ) : null}

      {notice ? (
        <div className="tmp-paper border-b border-gray-200 bg-gray-50 px-3 py-1.5 text-xs text-gray-600">
          {notice}
        </div>
      ) : null}

      {/* Kertas */}
      <div
        ref={scrollRef}
        className="min-h-0 flex-1 overflow-auto bg-slate-100 p-3"
      >
        {pages.length === 0 ? (
          <div className="tmp-paper px-1 py-2 text-xs text-gray-500">
            {notice ? null : 'Belum ada pratinjau.'}
          </div>
        ) : (
          <div ref={paperRef} className="w-max">
            <TextModePaper
              pages={pages}
              linesPerPage={linesPerPage}
              scale={scale}
              penanda
              penggaris={showRuler}
            />
          </div>
        )}
      </div>

      {/* Keterangan warna ditaruh paling bawah dan dibuat redup: dibaca sekali,
          sesudah itu cuma mengganggu. */}
      <div className="tmp-paper flex flex-row flex-wrap items-center gap-3 border-t border-gray-200 px-3 py-1 text-[11px] text-gray-500">
        <span className="flex items-center gap-1">
          <i className="inline-block h-2.5 w-2.5 rounded-sm border border-slate-300 bg-[#fafbfc]" />
          sisa form
        </span>
        <span className="flex items-center gap-1">
          <i className="inline-block h-2.5 w-2.5 rounded-sm border border-red-200 bg-[#fef2f2]" />
          kelebihan baris
        </span>
        <span className="flex items-center gap-1">
          <i className="inline-block h-2.5 w-2.5 rounded-sm border border-amber-300 bg-[#fde68a]" />
          non-ASCII
        </span>
        <span className="ml-auto">
          tebal / miring / garis bawah = penanda @B @I @U di template
        </span>
      </div>
    </div>
  );
};

export default TextModePreview;
