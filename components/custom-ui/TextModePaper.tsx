'use client';

/**
 * Kertas pratinjau cetak text-mode (dot-matrix).
 *
 * Yang digambar BUKAN PDF, melainkan baris yang sama persis dengan yang
 * dikirim ke printer — jadi yang terlihat di sini itulah yang keluar di
 * kertas. Dipakai dua tempat dengan tampilan berbeda:
 *
 *   penanda = false  viewer laporan: kertas dan isinya saja.
 *   penanda = true   designer: penggaris kolom, nomor baris, arsir sisa form
 *                    dan baris yang kelebihan — alat ukur saat menggeser
 *                    komponen template.
 *
 * CATATAN PENTING soal gaya: globals.css memasang `text-transform: uppercase`
 * dan `font-size: 14px` ke SEMUA elemen (`@layer base { * { ... } }`). Dua-duanya
 * harus dimatikan di dalam kertas pratinjau — kalau tidak, teks huruf kecil
 * tampil sebagai huruf besar dan grid karakternya tidak lagi mewakili hasil
 * cetak. Itulah guna `.tmp-paper` di bawah, bukan sekadar rapi-rapi.
 *
 * Zoom diterapkan sebagai FONT-SIZE, bukan `transform: scale()`: transform
 * tidak mengubah kotak layout, jadi saat diperbesar separuh kertas tidak bisa
 * di-scroll.
 */

import React, { useMemo } from 'react';
import { cn } from '@/lib/utils';
import {
  parsePreviewLine,
  type PreviewLine
} from '@/lib/utils/report-text-mode';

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

export const BASE_FONT_PX = 12.5;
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
.tmp-isi { color: #111827; }
.tmp-penanda .tmp-isi { padding-left: 0.75ch; }
.tmp-ruler .tmp-isi { color: #9aa3b0; }
.tmp-sisa { background: #fafbfc; }
.tmp-luber { background: #fef2f2; }
.tmp-luber .tmp-isi { color: #b91c1c; }
.tmp-odd { background: #fde68a; border-radius: 1px; }
.tmp-lembar { background: #ffffff; border: 1px solid #cbd5e1; }
.tmp-polos .tmp-lembar { padding: 0.9em 1.5ch; }
`;

/** Lebar kolom TERCETAK terpanjang — kode ESC tidak ikut dihitung. */
export function lebarKolomMaks(pages: string[][]): number {
  return pages.reduce(
    (max, lines) =>
      lines.reduce((m, l) => Math.max(m, parsePreviewLine(l).width), max),
    0
  );
}

export interface TextModePaperProps {
  /** Baris per halaman — dari pecahHalamanTeks / buildReportTextPages. */
  pages: string[][];
  /** Tinggi form dalam baris (TEXT_MODE_DEFAULTS.linesPerPage). */
  linesPerPage: number;
  /** 1 = 100%. Diterapkan sebagai font-size supaya scroll ikut benar. */
  scale?: number;
  /** Nomor baris, arsir sisa form, dan tanda non-ASCII: khusus designer. */
  penanda?: boolean;
  /** Penggaris kolom di atas tiap halaman. Default: ikut `penanda`. */
  penggaris?: boolean;
  /** Elemen tiap halaman, dipakai tombol halaman di toolbar viewer. */
  onHalamanRef?: (index: number, el: HTMLDivElement | null) => void;
  className?: string;
}

const TextModePaper: React.FC<TextModePaperProps> = ({
  pages,
  linesPerPage,
  scale = 1,
  penanda = false,
  penggaris,
  onHalamanRef,
  className
}) => {
  const pakaiPenggaris = penggaris ?? penanda;
  const parsed = useMemo(
    () => pages.map((lines) => lines.map(parsePreviewLine)),
    [pages]
  );

  const maxWidth = parsed.reduce(
    (max, page) => page.reduce((m, l) => Math.max(m, l.width), max),
    1
  );
  const columns = Math.max(Math.ceil(maxWidth / 10) * 10, 10);
  const [tens, ones] = columnRuler(columns);

  const renderRow = (
    line: PreviewLine | undefined,
    index: number,
    overflow: boolean
  ) => (
    <div
      key={index}
      className={cn(
        'tmp-row',
        penanda && overflow && 'tmp-luber',
        penanda && !overflow && !line && 'tmp-sisa'
      )}
    >
      {penanda ? <span className="tmp-no">{index + 1}</span> : null}
      <span className="tmp-isi">
        {line?.segments.map((s, i) => (
          <span
            key={i}
            className={cn(
              s.bold && 'font-bold',
              s.italic && 'italic',
              s.underline && 'underline',
              penanda && s.odd && 'tmp-odd'
            )}
          >
            {s.text}
          </span>
        ))}
        {/* Baris kosong tetap setinggi satu baris penuh. */}
        {line && line.segments.length > 0 ? null : ' '}
      </span>
    </div>
  );

  return (
    <div
      className={cn(
        'tmp-paper font-mono',
        penanda ? 'tmp-penanda' : 'tmp-polos',
        className
      )}
      style={{
        fontSize: BASE_FONT_PX * scale,
        lineHeight: LINE_HEIGHT,
        width: 'max-content'
      }}
    >
      <style>{PAPER_CSS}</style>

      {parsed.map((page, p) => {
        const over = page.length - linesPerPage;
        return (
          <div
            key={p}
            ref={(el) => onHalamanRef?.(p, el)}
            className={penanda ? 'mb-4' : 'mb-6 last:mb-0'}
          >
            {penanda ? (
              <div className="mb-1 flex flex-row items-center gap-2 text-[11px] text-slate-500">
                <span>
                  Halaman {p + 1}/{parsed.length}
                </span>
                <span
                  className={cn(
                    'tabular-nums',
                    over > 0 ? 'font-semibold text-red-600' : 'text-slate-400'
                  )}
                >
                  {page.length}/{linesPerPage} baris
                  {over > 0 ? ` (+${over})` : ''}
                </span>
              </div>
            ) : null}

            <div className="tmp-lembar shadow-sm">
              {pakaiPenggaris ? (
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
  );
};

export default TextModePaper;
