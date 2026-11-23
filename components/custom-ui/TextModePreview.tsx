'use client';

/**
 * Pratinjau cetak text-mode (dot-matrix) di layar.
 *
 * Yang digambar BUKAN PDF, melainkan baris yang sama persis dengan yang dirakit
 * untuk printer (lihat buildReportTextPages di CustomPrintText) — jadi yang
 * terlihat di sini itulah yang keluar di kertas. Dipakai saat mendesain
 * template *TEXT.mrt supaya pergeseran kolom langsung kelihatan:
 *
 *   - satu kotak = satu form, tingginya linesPerPage baris;
 *   - penggaris kolom di atas tiap form: puluhan di baris atas, satuan di bawah;
 *   - baris abu-abu = sisa form yang dilompati form feed (kosong di kertas);
 *   - baris merah = kelebihan baris, halaman itu DITOLAK saat cetak;
 *   - tebal / miring / garis bawah = kode ESC/P dari penanda @B/@I/@U di MRT;
 *   - kuning = karakter non-ASCII: di atas 0xFF tercetak '?', 0x80-0xFF
 *     bentuknya tergantung tabel karakter printer.
 */

import React, { useCallback, useEffect, useRef, useState } from 'react';
import { FaMinus, FaPlus } from 'react-icons/fa';
import { cn } from '@/lib/utils';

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
      if (line[i + 1] === '-') {
        // ESC - n : n = 1 garis bawah nyala, 0 mati.
        style.underline = line[i + 2] === '\x01' || line[i + 2] === '1';
        i += 2;
      } else {
        const ubah = ESC_STYLE[line[i + 1]];
        if (ubah) (style as any)[ubah[0]] = ubah[1];
        i += 1;
      }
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

/** Penggaris kolom dua baris: puluhan di atas, satuan di bawah. */
function columnRuler(columns: number): [string, string] {
  let tens = '';
  let ones = '';
  for (let k = 1; k <= columns; k++) {
    tens += k % 10 === 0 ? String((k / 10) % 10) : ' ';
    ones += String(k % 10);
  }
  return [tens, ones];
}

const ZOOM_MIN = 0.3;
const ZOOM_MAX = 3;
const ZOOM_STEP = 1.1;
const BASE_FONT_PX = 13;

export interface TextModePreviewProps {
  /** Baris per halaman, dari buildReportTextPages. */
  pages: string[][];
  /** Tinggi form dalam baris (TEXT_MODE_DEFAULTS.linesPerPage). */
  linesPerPage: number;
  /** Pitch printer, hanya untuk keterangan di info bar. */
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
  const [showGuides, setShowGuides] = useState(true);

  const parsed = pages.map((lines) => lines.map(parsePreviewLine));
  const maxWidth = parsed.reduce(
    (max, page) => page.reduce((m, l) => Math.max(m, l.width), max),
    1
  );
  const columns = Math.max(Math.ceil(maxWidth / 10) * 10, 10);
  const [tens, ones] = columnRuler(columns);
  const rejected = parsed.filter((p) => p.length > linesPerPage).length;

  // Skala yang membuat kertas pas dengan lebar area.
  const recalcFit = useCallback(() => {
    const area = scrollRef.current;
    const paper = paperRef.current;
    if (!area || !paper || area.clientWidth === 0) return;
    const natural = paper.scrollWidth;
    if (natural <= 0) return;
    // Sisakan sedikit supaya tidak memunculkan scrollbar horizontal 1-2px.
    const fit = (area.clientWidth - 8) / natural;
    setFitZoom(Math.min(ZOOM_MAX, Math.max(ZOOM_MIN, fit)));
  }, []);

  useEffect(() => {
    recalcFit();
    const area = scrollRef.current;
    if (!area || typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver(recalcFit);
    ro.observe(area);
    return () => ro.disconnect();
  }, [recalcFit, columns, pages]);

  const scale = zoom ?? fitZoom;

  if (notice) {
    return (
      <div className={cn('p-3 text-xs text-gray-600', className)}>{notice}</div>
    );
  }

  if (pages.length === 0) {
    return (
      <div className={cn('p-3 text-xs text-gray-600', className)}>
        Report TEXT tidak menghasilkan teks apa pun.
      </div>
    );
  }

  const renderLine = (
    line: PreviewLine | undefined,
    index: number,
    overflow: boolean
  ) => (
    <div
      key={index}
      className={cn(
        'flex flex-row whitespace-pre',
        overflow && 'bg-red-100',
        !overflow && !line && 'bg-gray-100'
      )}
    >
      {showGuides ? (
        <span className="w-7 shrink-0 select-none pr-1 text-right text-gray-400">
          {index + 1}
        </span>
      ) : null}
      <span>
        {line
          ? line.segments.map((s, i) => (
              <span
                key={i}
                className={cn(
                  s.bold && 'font-bold',
                  s.italic && 'italic',
                  s.underline && 'underline',
                  s.odd && 'bg-yellow-200'
                )}
              >
                {s.text}
              </span>
            ))
          : ''}
      </span>
    </div>
  );

  return (
    <div className={cn('flex h-full min-h-0 flex-col', className)}>
      {/* Info + kendali zoom */}
      <div className="flex flex-row items-center gap-2 border-b border-gray-300 bg-gray-100 px-2 py-1 text-[11px] text-gray-700">
        <span>
          {pages.length} halaman &middot; form {linesPerPage} baris &middot;{' '}
          {cpi} CPI &middot; terpanjang {maxWidth} kolom (&plusmn;{' '}
          {(maxWidth / cpi).toFixed(1).replace('.', ',')} inci)
        </span>
        <span className="ml-auto flex flex-row items-center gap-1">
          <button
            type="button"
            onClick={() => setShowGuides((v) => !v)}
            className="rounded border border-gray-300 bg-white px-1.5 py-0.5 hover:bg-gray-50"
            title="Tampilkan / sembunyikan penggaris kolom & nomor baris"
          >
            {showGuides ? 'Sembunyikan penggaris' : 'Tampilkan penggaris'}
          </button>
          <button
            type="button"
            onClick={() => setZoom(Math.max(ZOOM_MIN, scale / ZOOM_STEP))}
            className="flex h-5 w-5 items-center justify-center rounded border border-gray-300 bg-white hover:bg-gray-50"
            aria-label="Perkecil"
          >
            <FaMinus />
          </button>
          <button
            type="button"
            onClick={() => setZoom(null)}
            className="rounded border border-gray-300 bg-white px-1.5 py-0.5 hover:bg-gray-50"
            title="Pas-kan ke lebar layar"
          >
            {zoom === null ? 'Lebar layar' : `${Math.round(scale * 100)}%`}
          </button>
          <button
            type="button"
            onClick={() => setZoom(Math.min(ZOOM_MAX, scale * ZOOM_STEP))}
            className="flex h-5 w-5 items-center justify-center rounded border border-gray-300 bg-white hover:bg-gray-50"
            aria-label="Perbesar"
          >
            <FaPlus />
          </button>
        </span>
      </div>

      {/* Legenda + peringatan */}
      <div className="flex flex-row flex-wrap gap-3 border-b border-gray-200 px-2 py-1 text-[11px] text-gray-600">
        <span>
          <span className="bg-gray-100 px-1">abu-abu</span> = sisa form
        </span>
        <span>
          <span className="bg-red-100 px-1">merah</span> = kelebihan baris,
          cetak ditolak
        </span>
        <span>
          <span className="bg-yellow-200 px-1">kuning</span> = non-ASCII
        </span>
      </div>
      {rejected > 0 ? (
        <div className="border-b border-red-200 bg-red-50 px-2 py-1 text-[11px] font-medium text-red-700">
          {rejected} halaman melebihi form {linesPerPage} baris — cetak akan
          ditolak. Template TEXT atau setelan tableBodyRows perlu disesuaikan.
        </div>
      ) : null}

      {/* Kertas */}
      <div
        ref={scrollRef}
        className="min-h-0 flex-1 overflow-auto bg-gray-50 p-2"
      >
        <div
          ref={paperRef}
          style={{
            fontSize: BASE_FONT_PX,
            transform: `scale(${scale})`,
            transformOrigin: 'top left',
            width: 'max-content'
          }}
          className="font-mono leading-tight"
        >
          {parsed.map((page, p) => {
            const over = page.length - linesPerPage;
            return (
              <div key={p} className="mb-3">
                <div className="mb-0.5 text-[11px] text-gray-600">
                  Halaman {p + 1} dari {parsed.length} &middot; {page.length}/
                  {linesPerPage} baris
                  {over > 0 ? (
                    <span className="ml-1 rounded bg-red-600 px-1 text-white">
                      +{over} baris, DITOLAK
                    </span>
                  ) : null}
                </div>
                <div className="border border-gray-400 bg-white">
                  {showGuides ? (
                    <>
                      {renderLineRuler(tens, 'tens')}
                      {renderLineRuler(ones, 'ones')}
                    </>
                  ) : null}
                  {Array.from({
                    length: Math.max(linesPerPage, page.length)
                  }).map((_, i) => renderLine(page[i], i, i >= linesPerPage))}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};

/** Baris penggaris: tidak punya nomor baris, warnanya dibedakan. */
function renderLineRuler(text: string, key: string) {
  return (
    <div key={key} className="flex flex-row whitespace-pre text-gray-400">
      <span className="w-7 shrink-0 select-none pr-1" />
      <span>{text}</span>
    </div>
  );
}

export default TextModePreview;
