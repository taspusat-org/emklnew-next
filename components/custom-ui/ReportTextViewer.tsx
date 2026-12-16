'use client';

/**
 * Viewer TEXT MODE: toolbar + kertas berisi grid karakter.
 *
 * Yang digambar adalah .txt ESC/P yang SAMA dengan yang dikirim ke printer
 * dot-matrix — bukan PDF hasil render kedua. Jadi yang dilihat user memang
 * yang keluar di kertas, dan backend tidak perlu merender laporan dua kali.
 *
 * Toolbar-nya sengaja ditulis ulang di sini (bukan memakai HeaderPdfViewer):
 * toolbar itu milik @react-pdf-viewer dan slot-slotnya — nomor halaman, zoom,
 * download — semuanya bicara ke dokumen PDF, sedangkan di mode ini tidak ada
 * PDF sama sekali. Yang dipakai bersama cuma kelas tampilannya dan komponen
 * ReportModeTabs, supaya tombolnya sama persis di dua mode.
 */

import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  FaArrowDown,
  FaArrowUp,
  FaDownload,
  FaFileAlt,
  FaFileExport,
  FaMinus,
  FaPlus,
  FaPrint,
  FaShare
} from 'react-icons/fa';
import { MdFullscreen } from 'react-icons/md';

import CustomPrintTextModal from '@/components/custom-ui/CustomPrintText';
import ReportModeTabs from '@/components/custom-ui/ReportModeTabs';
import TextModePaper from '@/components/custom-ui/TextModePaper';
import { PRINT_TEXT_MODE, downloadTextBlob } from '@/lib/apis/printAgent';
import { pecahHalamanTeks } from '@/lib/utils/report-text-mode';
import { useAlert } from '@/lib/store/client/useAlert';
import type { ReportTextModeViewer } from '@/hooks/useReportTextMode';
import { cn } from '@/lib/utils';

const ZOOM_MIN = 0.4;
const ZOOM_MAX = 3;
const ZOOM_STEP = 1.15;

export interface ReportTextViewerProps {
  textMode: ReportTextModeViewer;
  /** Export Excel — sama dengan tombol Export di toolbar PDF. */
  onExport?: () => void;
  /** Job yang menghasilkan laporan ini, untuk tombol Designer (dev). */
  jobId?: string | null;
  /**
   * Diisi dengan fungsi cetak text mode selama komponen ini hidup.
   *
   * Ctrl+P dibajak SATU listener global milik HeaderPdfViewer — listener itu
   * tetap terpasang walau toolbar-nya tidak tampil, dan dia memanggil
   * stopImmediatePropagation. Jadi jalur cetaknya dititipkan lewat ref ini,
   * bukan dengan memasang listener kedua yang kalah urutan.
   */
  printRef?: React.MutableRefObject<(() => void) | null>;
  className?: string;
}

/** Byte .txt -> karakter, SATU byte = SATU karakter (bukan UTF-8). */
const decodeBytes = (buffer: ArrayBuffer): string => {
  const bytes = new Uint8Array(buffer);
  let teks = '';
  for (let i = 0; i < bytes.length; i++) teks += String.fromCharCode(bytes[i]);
  return teks;
};

const namaUnduhan = (filename: string | null) =>
  `${(filename ?? 'laporan').replace(/\.pdf$/i, '')}.txt`;

const ReportTextViewer: React.FC<ReportTextViewerProps> = ({
  textMode,
  onExport,
  jobId,
  printRef,
  className
}) => {
  const { textUrl, filename, paper, linesPerPage } = textMode;

  const [pages, setPages] = useState<string[][]>([]);
  const [pesan, setPesan] = useState<string | null>('Menyiapkan pratinjau…');
  const [scale, setScale] = useState(1);
  const [halaman, setHalaman] = useState(1);
  const [isPrintOpen, setIsPrintOpen] = useState(false);

  const { alert } = useAlert();
  const rootRef = useRef<HTMLDivElement>(null);
  const areaRef = useRef<HTMLDivElement>(null);
  const halamanRef = useRef<Array<HTMLDivElement | null>>([]);

  // Tombol Designer: hanya mode dev, lihat HeaderPdfViewer.
  const bisaDesigner = process.env.NODE_ENV === 'development' && Boolean(jobId);

  useEffect(() => {
    if (!textUrl) return;

    let batal = false;
    setPesan('Menyiapkan pratinjau…');

    (async () => {
      try {
        const res = await fetch(textUrl);
        const teks = decodeBytes(await res.arrayBuffer());
        if (batal) return;
        const isi = pecahHalamanTeks(teks);
        halamanRef.current = [];
        setPages(isi);
        setHalaman(1);
        setPesan(isi.length === 0 ? 'Laporan text mode kosong.' : null);
      } catch (error: any) {
        if (batal) return;
        console.error('[report] gagal membaca berkas text mode:', error);
        setPages([]);
        setPesan('Gagal membaca berkas text mode.');
      }
    })();

    return () => {
      batal = true;
    };
  }, [textUrl]);

  /**
   * Cetak text-mode. Tujuannya ditentukan PRINT_TEXT_MODE di printAgent.ts:
   *   'agent'    -> buka dialog pilih printer lalu kirim RAW ke Print Agent.
   *   'download' -> unduh .txt-nya saja, untuk memeriksa isi tanpa printer.
   */
  const handlePrint = useCallback(async () => {
    if (!textUrl) {
      void alert({
        title: 'Laporan text mode belum tersedia',
        variant: 'danger',
        submitText: 'OK'
      });
      return;
    }

    if (PRINT_TEXT_MODE === 'download') {
      try {
        const res = await fetch(textUrl);
        downloadTextBlob(await res.blob(), namaUnduhan(filename));
      } catch (error) {
        console.error('Error downloading report text:', error);
        void alert({
          title: 'Gagal mengunduh file teks laporan',
          variant: 'danger',
          submitText: 'OK'
        });
      }
      return;
    }

    setIsPrintOpen(true);
  }, [textUrl, filename, alert]);

  // Jalur cetak untuk Ctrl+P: yang membajak pintasannya listener global milik
  // HeaderPdfViewer, viewer induk yang mengarahkannya ke sini saat mode text.
  // Diisi tiap render supaya selalu versi terbaru handlePrint.
  useEffect(() => {
    if (!printRef) return;
    printRef.current = () => void handlePrint();
    return () => {
      printRef.current = null;
    };
  }, [printRef, handlePrint]);

  const handleDownload = async () => {
    if (!textUrl) return;
    try {
      const res = await fetch(textUrl);
      downloadTextBlob(await res.blob(), namaUnduhan(filename));
    } catch (error) {
      console.error('Error downloading report text:', error);
      void alert({
        title: 'Gagal mengunduh file teks laporan',
        variant: 'danger',
        submitText: 'OK'
      });
    }
  };

  const handleShare = async () => {
    if (!textUrl) return;
    try {
      const blob = await (await fetch(textUrl)).blob();
      const file = new File([blob], namaUnduhan(filename), {
        type: 'text/plain'
      });

      if (navigator.canShare && navigator.canShare({ files: [file] })) {
        await navigator.share({ files: [file], title: 'Laporan text mode' });
        return;
      }

      await handleDownload();
    } catch (error) {
      console.error('Error sharing report text:', error);
    }
  };

  const keHalaman = (nomor: number) => {
    const batas = Math.min(Math.max(nomor, 1), Math.max(pages.length, 1));
    setHalaman(batas);
    halamanRef.current[batas - 1]?.scrollIntoView({ block: 'start' });
  };

  // Nomor halaman ikut posisi scroll, supaya angkanya tidak bohong setelah
  // user menggulung sendiri. Dibatasi satu hitungan per frame: membaca posisi
  // tiap halaman memaksa layout, dan scroll bisa memicu puluhan event.
  const hitungRef = useRef(false);
  const onScroll = () => {
    if (hitungRef.current || pages.length < 2) return;
    hitungRef.current = true;
    requestAnimationFrame(() => {
      hitungRef.current = false;
      const area = areaRef.current;
      if (!area) return;
      const atas = area.getBoundingClientRect().top;
      let aktif = 1;
      halamanRef.current.forEach((el, i) => {
        if (el && el.getBoundingClientRect().top - atas <= 24) aktif = i + 1;
      });
      setHalaman(aktif);
    });
  };

  const fullscreen = () => {
    const el = rootRef.current;
    if (!el) return;
    if (document.fullscreenElement) void document.exitFullscreen();
    else void el.requestFullscreen?.();
  };

  const ikon =
    'flex h-6 w-6 items-center justify-center rounded transition-colors hover:bg-gray-200 disabled:cursor-not-allowed disabled:opacity-40 sm:h-7 sm:w-7';
  const aksi =
    'flex flex-row items-center gap-1 whitespace-nowrap rounded px-2 py-0.5 text-white transition-colors lg:gap-2 lg:px-3 lg:py-1';

  return (
    <div
      ref={rootRef}
      className={cn('flex h-full min-h-0 w-full flex-col bg-white', className)}
    >
      <div className="flex h-8 w-full items-center justify-between border-b border-gray-300 bg-gray-100 px-1 sm:h-9 sm:px-2 md:h-10">
        {/* Kiri: navigasi halaman */}
        <div className="flex flex-1 items-center gap-0.5 sm:gap-1">
          <div className="flex items-center">
            <button
              onClick={() => keHalaman(halaman - 1)}
              disabled={halaman <= 1}
              aria-label="Previous page"
              className={ikon}
            >
              <FaArrowUp className="text-xs text-gray-600 sm:text-sm" />
            </button>

            <span className="px-0.5 text-xs text-gray-600 sm:text-sm">|</span>

            <button
              onClick={() => keHalaman(halaman + 1)}
              disabled={halaman >= pages.length}
              aria-label="Next page"
              className={ikon}
            >
              <FaArrowDown className="text-xs text-gray-600 sm:text-sm" />
            </button>
          </div>

          <div className="flex items-center gap-0.5 px-1 text-sm text-gray-600 sm:gap-1 sm:px-2">
            <span className="tabular-nums">{halaman}</span>
            <span>/</span>
            <span className="tabular-nums">{pages.length}</span>
          </div>
        </div>

        {/* Tengah: zoom */}
        <div className="flex flex-1 items-center justify-center gap-0.5 sm:gap-1">
          <button
            onClick={() => setScale((s) => Math.max(ZOOM_MIN, s / ZOOM_STEP))}
            aria-label="Zoom out"
            className={ikon}
          >
            <FaMinus className="text-xs text-gray-600 sm:text-sm" />
          </button>

          <span className="px-0.5 text-xs text-gray-600 sm:text-sm">|</span>

          <button
            onClick={() => setScale((s) => Math.min(ZOOM_MAX, s * ZOOM_STEP))}
            aria-label="Zoom in"
            className={ikon}
          >
            <FaPlus className="text-xs text-gray-600 sm:text-sm" />
          </button>

          <button
            onClick={() => setScale(1)}
            title="Kembalikan ke 100%"
            className="flex h-6 min-w-[60px] items-center justify-center rounded border border-gray-300 bg-white px-1.5 py-0.5 text-sm tabular-nums text-gray-700 hover:border-blue-500 sm:h-7 sm:min-w-[80px] sm:px-2"
          >
            {Math.round(scale * 100)}%
          </button>
        </div>

        {/* Kanan: tombol aksi */}
        <div className="flex flex-1 items-center justify-end gap-0.5 sm:gap-1 md:gap-2">
          <div className="hidden items-center gap-1 sm:flex lg:gap-2">
            <button
              onClick={() => void handleDownload()}
              aria-label="Download"
              title="Unduh berkas .txt text mode"
              className={cn(aksi, 'bg-green-600 hover:bg-green-800')}
            >
              <FaDownload className="text-xs lg:text-sm" />
              <span className="hidden text-sm lg:inline">Download</span>
            </button>

            {bisaDesigner ? (
              <button
                onClick={() =>
                  window.open(
                    `/reports/designer?job=${encodeURIComponent(jobId!)}`,
                    '_blank'
                  )
                }
                title="Desain template text mode dari laporan ini"
                className={cn(aksi, 'bg-slate-600 hover:bg-slate-700')}
              >
                <FaFileAlt className="text-xs lg:text-sm" />
                <span className="hidden text-sm lg:inline">Designer</span>
              </button>
            ) : null}

            <ReportModeTabs mode="text" onChange={textMode.setMode} />

            <button
              onClick={() => void handlePrint()}
              title="Cetak text mode ke printer dot matrix"
              className={cn(aksi, 'bg-cyan-500 hover:bg-cyan-700')}
            >
              <FaPrint className="text-xs lg:text-sm" />
              <span className="hidden text-sm lg:inline">Print</span>
            </button>

            {onExport ? (
              <button
                onClick={onExport}
                className={cn(aksi, 'bg-orange-500 hover:bg-orange-700')}
              >
                <FaFileExport className="text-xs lg:text-sm" />
                <span className="hidden text-sm lg:inline">Export</span>
              </button>
            ) : null}

            <button
              onClick={() => void handleShare()}
              className={cn(aksi, 'bg-purple-500 hover:bg-purple-700')}
            >
              <FaShare className="text-xs lg:text-sm" />
              <span className="hidden text-sm lg:inline">Share</span>
            </button>
          </div>

          {/* Layar sempit: tab mode tetap ada supaya user bisa kembali ke
              grafis, sisanya diwakili tombol Print. */}
          <div className="flex items-center gap-1 sm:hidden">
            <ReportModeTabs mode="text" onChange={textMode.setMode} />
            <button
              onClick={() => void handlePrint()}
              aria-label="Print"
              className={ikon}
            >
              <FaPrint className="text-xs text-gray-600 sm:text-sm" />
            </button>
          </div>

          <button onClick={fullscreen} className={ikon} title="Fullscreen">
            <MdFullscreen className="text-lg text-gray-600 sm:text-2xl md:text-3xl" />
          </button>
        </div>
      </div>

      {/* Kertas */}
      <div
        ref={areaRef}
        onScroll={onScroll}
        className="min-h-0 flex-1 overflow-auto bg-slate-100 p-4"
      >
        {pages.length === 0 ? (
          <div className="flex h-full items-center justify-center text-gray-500">
            {pesan}
          </div>
        ) : (
          <div className="mx-auto w-max">
            <TextModePaper
              pages={pages}
              linesPerPage={linesPerPage}
              scale={scale}
              onHalamanRef={(index, el) => {
                halamanRef.current[index] = el;
              }}
            />
          </div>
        )}
      </div>

      {textUrl ? (
        <CustomPrintTextModal
          isOpen={isPrintOpen}
          onClose={() => setIsPrintOpen(false)}
          textUrl={textUrl}
          paper={paper}
        />
      ) : null}
    </div>
  );
};

export default ReportTextViewer;
