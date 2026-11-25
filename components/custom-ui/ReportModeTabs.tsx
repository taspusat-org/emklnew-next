'use client';

/**
 * Tab mode tampilan laporan di toolbar viewer: Grafis | Text.
 *
 * Dipakai dua toolbar — viewer PDF (HeaderPdfViewer) dan viewer text mode
 * (ReportTextViewer) — supaya tombolnya sama persis di dua mode itu, dan
 * ukurannya sejajar dengan tombol toolbar lain (Download, Print, Export):
 * padding, tinggi, dan aturan "ikon saja di layar sempit" diambil dari sana.
 *
 * `whitespace-nowrap` + `shrink-0` bukan hiasan: tanpa keduanya tombol ini
 * ikut menyusut saat toolbar penuh dan labelnya patah jadi dua baris.
 */

import React from 'react';
import { FaFileAlt, FaImage } from 'react-icons/fa';
import { cn } from '@/lib/utils';
import type { ReportViewMode } from '@/hooks/useReportTextMode';

export interface ReportModeTabsProps {
  mode: ReportViewMode;
  onChange: (mode: ReportViewMode) => void;
  className?: string;
}

const TAB_BASE =
  'flex flex-row items-center gap-1 whitespace-nowrap px-2 py-0.5 text-xs transition-colors lg:gap-2 lg:px-3 lg:py-1 lg:text-sm';

const ReportModeTabs: React.FC<ReportModeTabsProps> = ({
  mode,
  onChange,
  className
}) => {
  const isText = mode === 'text';

  return (
    <div
      className={cn(
        'flex shrink-0 flex-row items-stretch overflow-hidden rounded border border-slate-400',
        className
      )}
      role="tablist"
      aria-label="Mode tampilan laporan"
    >
      <button
        type="button"
        role="tab"
        onClick={() => onChange('grafis')}
        aria-selected={!isText}
        title="Tampilkan & cetak laporan grafis"
        className={cn(
          TAB_BASE,
          !isText
            ? 'bg-slate-600 text-white'
            : 'bg-white text-slate-600 hover:bg-slate-100'
        )}
      >
        <FaImage className="text-xs lg:text-sm" />
        <span className="hidden text-sm lg:inline">Grafis</span>
      </button>
      <button
        type="button"
        role="tab"
        onClick={() => onChange('text')}
        aria-selected={isText}
        title="Tampilkan & cetak laporan text mode (dot matrix)"
        className={cn(
          TAB_BASE,
          isText
            ? 'bg-slate-600 text-white'
            : 'bg-white text-slate-600 hover:bg-slate-100'
        )}
      >
        <FaFileAlt className="text-xs lg:text-sm" />
        <span className="hidden text-sm lg:inline">Text</span>
      </button>
    </div>
  );
};

export default ReportModeTabs;
