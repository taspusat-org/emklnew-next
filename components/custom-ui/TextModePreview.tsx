'use client';

/**
 * Pratinjau cetak text-mode (dot-matrix) di layar.
 *
 * Yang digambar BUKAN PDF, melainkan baris yang sama persis dengan yang dirakit
 * untuk printer (lihat buildReportTextPages di CustomPrintText) — jadi yang
 * terlihat di sini itulah yang keluar di kertas. Dipakai saat mendesain
 * template *TEXT.mrt supaya pergeseran kolom langsung kelihatan.
 *
 * CATATAN PENTING soal gaya: globals.css memasang `text-transform: uppercase`
 * dan `font-size: 14px` ke SEMUA elemen (`@layer base { * { ... } }`). Dua-duanya
 * harus dimatikan di dalam kertas pratinjau — kalau tidak, teks huruf kecil
 * tampil sebagai huruf besar dan grid karakternya tidak lagi mewakili hasil
 * cetak. Itulah guna `.tmp-paper` di bawah, bukan sekadar rapi-rapi.
 */

import React, { useCallback, useEffect, useRef, useState } from 'react';
import { FaMinus, FaPlus, FaRulerCombined } from 'react-icons/fa';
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
const ZOOM_STEP = 1.15;
const BASE_FONT_PX = 12.5;
// Rapat, supaya kotaknya terbaca sebagai grid karakter seperti di kertas —
// bukan sebagai daftar baris yang renggang.
const LINE_HEIGHT = 1.2;
const GUTTER_CH = 3.5;

/**
 * Gaya kertas. Ditulis sebagai CSS biasa, bukan util Tailwind, karena yang
 * dilawan di sini aturan `*` di globals.css — selektor `.tmp-paper *` perlu
 * kekhususan yang setara.
 */
const PAPER_CSS = `
.tmp-paper, .tmp-paper * {
  text-transform: none;
  font-size: inherit;
  letter-spacing: 0;
}
.tmp-row { display: flex; white-space: pre; }
.tmp-no {
  flex: none;
  width: ${GUTTER_CH}ch;
  padding-right: 0.75ch;
  text-align: right;
  color: #b8bfc9;
  user-select: none;
  border-right: 1px solid #eef1f5;
}
.tmp-isi { padding-left: 0.75ch; color: #111827; }
.tmp-ruler .tmp-isi { color: #9aa3b0; }
.tmp-sisa { background: #fafbfc; }
.tmp-luber { background: #fef2f2; }
.tmp-luber .tmp-isi { color: #b91c1c; }
.tmp-odd { background: #fde68a; border-radius: 1px; }
`;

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

  const parsed = pages.map((lines) => lines.map(parsePreviewLine));
  const maxWidth = parsed.reduce(
    (max, page) => page.reduce((m, l) => Math.max(m, l.width), max),
    1
  );
  const columns = Math.max(Math.ceil(maxWidth / 10) * 10, 10);
  const [tens, ones] = columnRuler(columns);
  const rejected = parsed.filter((p) => p.length > linesPerPage).length;

  const recalcFit = useCallback(() => {
    const area = scrollRef.current;
    const paper = paperRef.current;
    if (!area || !paper || area.clientWidth === 0) return;
    const natural = paper.scrollWidth;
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
  }, [recalcFit, columns, pages]);

  const scale = zoom ?? fitZoom;

  const renderRow = (
    line: PreviewLine | undefined,
    index: number,
    overflow: boolean
  ) => (
    <div
      key={index}
      className={cn(
        'tmp-row',
        overflow && 'tmp-luber',
        !overflow && !line && 'tmp-sisa'
      )}
    >
      <span className="tmp-no">{index + 1}</span>
      <span className="tmp-isi">
        {line?.segments.map((s, i) => (
          <span
            key={i}
            className={cn(
              s.bold && 'font-bold',
              s.italic && 'italic',
              s.underline && 'underline',
              s.odd && 'tmp-odd'
            )}
          >
            {s.text}
          </span>
        ))}
      </span>
    </div>
  );

  const tombol =
    'flex h-6 items-center justify-center rounded border border-gray-300 bg-white px-1.5 text-gray-600 hover:bg-gray-50';

  return (
    <div className={cn('flex h-full min-h-0 flex-col bg-white', className)}>
      <style>{PAPER_CSS}</style>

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
          terpanjang <strong className="font-semibold">{maxWidth}</strong> kolom
          {' ('}
          {(maxWidth / cpi).toFixed(1).replace('.', ',')} inci{')'}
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
            {notice
              ? null
              : 'Belum ada pratinjau. Tekan "Segarkan pratinjau" setelah mengubah template.'}
          </div>
        ) : (
          <div
            ref={paperRef}
            className="tmp-paper font-mono"
            style={{
              fontSize: BASE_FONT_PX,
              lineHeight: LINE_HEIGHT,
              transform: `scale(${scale})`,
              transformOrigin: 'top left',
              width: 'max-content'
            }}
          >
            {parsed.map((page, p) => {
              const over = page.length - linesPerPage;
              return (
                <div key={p} className="mb-4">
                  <div className="mb-1 flex flex-row items-center gap-2 text-[11px] text-slate-500">
                    <span>
                      Halaman {p + 1}/{parsed.length}
                    </span>
                    <span
                      className={cn(
                        'tabular-nums',
                        over > 0
                          ? 'font-semibold text-red-600'
                          : 'text-slate-400'
                      )}
                    >
                      {page.length}/{linesPerPage} baris
                      {over > 0 ? ` (+${over})` : ''}
                    </span>
                  </div>

                  <div className="border border-slate-300 bg-white shadow-sm">
                    {showRuler ? (
                      <div className="sticky top-0 z-10 border-b border-slate-200 bg-white">
                        <div className="tmp-row tmp-ruler">
                          <span className="tmp-no" />
                          <span className="tmp-isi">{tens}</span>
                        </div>
                        <div className="tmp-row tmp-ruler">
                          <span className="tmp-no" />
                          <span className="tmp-isi">{ones}</span>
                        </div>
                      </div>
                    ) : null}
                    {Array.from({
                      length: Math.max(linesPerPage, page.length)
                    }).map((_, i) => renderRow(page[i], i, i >= linesPerPage))}
                  </div>
                </div>
              );
            })}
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
