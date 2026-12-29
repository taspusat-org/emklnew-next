'use client';

import React, { useEffect, useRef, useState } from 'react';
import { Worker, Viewer } from '@react-pdf-viewer/core';
import '@react-pdf-viewer/core/lib/styles/index.css';
import '@react-pdf-viewer/default-layout/lib/styles/index.css';
import { printPlugin } from '@react-pdf-viewer/print';
import '@react-pdf-viewer/print/lib/styles/index.css';
import { zoomPlugin } from '@react-pdf-viewer/zoom';
import '@react-pdf-viewer/zoom/lib/styles/index.css';

import { IoMdClose } from 'react-icons/io';
import { Dialog, DialogContent, DialogTitle } from '@/components/ui/dialog';
import CustomPrintModal from '@/components/custom-ui/CustomPrint';
import { HeaderPdfViewer } from '@/components/custom-ui/HeaderPdfViewer';
import ReportModeTabs from '@/components/custom-ui/ReportModeTabs';
import ReportTextViewer from '@/components/custom-ui/ReportTextViewer';
import { useReportTextMode } from '@/hooks/useReportTextMode';
import { downloadReportPdfFn } from '@/lib/apis/report.api';
import { useAlert } from '@/lib/store/client/useAlert';
import * as pdfjs from 'pdfjs-dist/package.json';

interface ReportPdfViewerProps {
  isOpen: boolean;
  onClose: () => void;
  url: string;
  /** Alamat unduh PDF kalau `url` kosong; diunduh saat tab Grafis dibuka. */
  pdfPath?: string;
  title?: string;
  onExport?: () => void | Promise<void>;
  /**
   * Berkas text mode dari job yang sama. Hanya terisi kalau modulnya punya
   * template `<nama>TEXT.mrt` di backend; kalau kosong, tab Grafis/Text tidak
   * muncul dan viewer ini sama persis seperti sebelumnya.
   */
  textUrl?: string;
  filename?: string;
  paper?: { widthMm: number; heightMm: number };
  /** Tinggi form & pitch yang dipakai backend saat merakit .txt-nya. */
  linesPerPage?: number;
  cpi?: number;
  /** Job yang menghasilkan laporan ini, untuk tombol Designer (dev). */
  jobId?: string;
  /**
   * Pilihan halaman di dialog cetak. Default true; modul master-detail
   * mengirim false lewat generateReport({ showPages: false }).
   */
  showPages?: boolean;
}

/**
 * Isi viewer. Sengaja dipisah dari komponen luar dan HANYA di-mount saat modal
 * terbuka, karena HeaderPdfViewer memasang listener global (menonaktifkan
 * klik kanan, F12, dan membajak Ctrl+P). Kalau ikut ter-mount permanen di
 * layout dashboard, listener itu akan aktif di seluruh aplikasi.
 */
function ReportPdfViewerContent({
  url,
  pdfPath,
  onExport,
  onClose,
  title,
  textUrl,
  filename,
  paper,
  linesPerPage,
  cpi,
  jobId,
  showPages = true
}: {
  url: string;
  pdfPath?: string;
  onExport?: () => void | Promise<void>;
  onClose: () => void;
  title: string;
  textUrl?: string;
  filename?: string;
  paper?: { widthMm: number; heightMm: number };
  linesPerPage?: number;
  cpi?: number;
  jobId?: string;
  showPages?: boolean;
}) {
  const [isPrintModalOpen, setIsPrintModalOpen] = useState(false);
  const [pdfUnduhan, setPdfUnduhan] = useState('');
  const { alert } = useAlert();

  const printPluginInstance = printPlugin();
  const zoomPluginInstance = zoomPlugin();

  const textMode = useReportTextMode({
    pdfUrl: url || pdfUnduhan,
    textUrl,
    filename,
    paper,
    linesPerPage,
    cpi
  });
  // Text mode tidak punya PDF: yang tampil kertas berisi grid karakter.
  const isTextMode = textMode.mode === 'text';
  const activePdfUrl = textMode.pdfUrl ?? url;

  const { setMode } = textMode;
  const perluPdf = !isTextMode && !activePdfUrl && Boolean(pdfPath);
  useEffect(() => {
    if (!perluPdf) return;

    let batal = false;
    downloadReportPdfFn(pdfPath!)
      .then((blob) => {
        if (!batal) setPdfUnduhan(URL.createObjectURL(blob));
      })
      .catch((err) => {
        if (batal) return;
        console.error('[report] gagal mengunduh PDF grafis:', err);
        setMode('text');
        void alert({
          title:
            err?.response?.status === 404
              ? 'LAPORAN SUDAH KEDALUWARSA. SILAKAN CETAK ULANG.'
              : 'GAGAL MEMBUAT LAPORAN GRAFIS. SILAKAN COBA LAGI.',
          variant: 'danger',
          submitText: 'OK'
        });
      });

    return () => {
      batal = true;
    };
  }, [perluPdf, pdfPath, setMode, alert]);

  useEffect(
    () => () => {
      if (pdfUnduhan) URL.revokeObjectURL(pdfUnduhan);
    },
    [pdfUnduhan]
  );

  // Cetak text mode milik ReportTextViewer (dialog pilih printernya ada di
  // sana). Ctrl+P dibajak listener global HeaderPdfViewer yang tetap hidup di
  // kedua mode, jadi di sinilah pintasan itu diarahkan sesuai mode aktif.
  const printTextRef = useRef<(() => void) | null>(null);

  // Toolbar yang sama persis dengan halaman /reports/* — navigasi halaman,
  // zoom popover, Download / Print / Export / Share, fullscreen, dan burger
  // menu versi mobile.
  const layoutPluginInstance = HeaderPdfViewer(
    () => {
      void onExport?.();
    },
    () => {
      if (isTextMode) {
        printTextRef.current?.();
        return;
      }
      if (activePdfUrl) setIsPrintModalOpen(true);
    },
    printPluginInstance,
    zoomPluginInstance,
    activePdfUrl,
    textMode,
    jobId
  );

  return (
    <>
      <style jsx global>{`
        @media print {
          body * {
            visibility: hidden !important;
          }
          body::before {
            content: '' !important;
            visibility: visible !important;
            position: fixed !important;
            top: 0 !important;
            left: 0 !important;
            width: 100% !important;
            height: 100% !important;
            background: white !important;
            z-index: 9998 !important;
          }
          @page {
            margin: 0;
            size: auto;
          }
        }

        @media print {
          .print-warning-box {
            visibility: visible !important;
            display: block !important;
            position: fixed !important;
            top: 50% !important;
            left: 50% !important;
            transform: translate(-50%, -50%) !important;
            width: auto !important;
            max-width: 500px !important;
            padding: 0 !important;
            background: white !important;
            text-align: center !important;
            z-index: 10000 !important;
          }

          .print-warning-title {
            color: #dc2626 !important;
            font-size: 16px !important;
            font-weight: bold !important;
            margin-bottom: 12px !important;
            visibility: visible !important;
            display: block !important;
            line-height: 1.3 !important;
            -webkit-print-color-adjust: exact !important;
            print-color-adjust: exact !important;
            color-adjust: exact !important;
          }

          .print-warning-text {
            color: #000000 !important;
            font-size: 16px !important;
            font-weight: normal !important;
            margin-bottom: 15px !important;
            visibility: visible !important;
            display: block !important;
            line-height: 1.3 !important;
            -webkit-print-color-adjust: exact !important;
            print-color-adjust: exact !important;
            color-adjust: exact !important;
          }

          .print-warning-instruction-box {
            border: 2px solid #000000 !important;
            padding: 12px 16px !important;
            margin-top: 15px !important;
            margin-left: auto !important;
            margin-right: auto !important;
            visibility: visible !important;
            display: inline-block !important;
            -webkit-print-color-adjust: exact !important;
            print-color-adjust: exact !important;
            color-adjust: exact !important;
          }

          .print-warning-instruction {
            color: #2563eb !important;
            font-size: 16px !important;
            font-weight: normal !important;
            visibility: visible !important;
            display: block !important;
            margin: 0 !important;
            line-height: 1.3 !important;
            -webkit-print-color-adjust: exact !important;
            print-color-adjust: exact !important;
            color-adjust: exact !important;
          }
        }
      `}</style>

      <div className="print-warning-box" style={{ display: 'none' }}>
        <div className="print-warning-title">WARNING ( PERHATIAN )</div>
        <div className="print-warning-text">
          DILARANG MENCETAK LAPORAN MELALUI INI
        </div>
        <div className="print-warning-instruction-box">
          <div className="print-warning-instruction">
            GUNAKAN TOMBOL PRINT ATAU CTRL + P
          </div>
        </div>
      </div>

      <div className="flex h-full min-h-0 w-full flex-col">
        {/* Header modal — satu-satunya beda dengan halaman /reports/*:
            di sini butuh judul + tombol tutup. */}
        <div className="flex flex-row items-center justify-between bg-[#e0ecff] px-3 py-2">
          <p className="text-base font-bold text-gray-800">{title}</p>
          <div
            className="cursor-pointer rounded-md border border-zinc-200 bg-red-500 p-0 hover:bg-red-400"
            onClick={onClose}
          >
            <IoMdClose className="h-5 w-5 font-bold text-white" />
          </div>
        </div>

        <main className="min-h-0 flex-1 overflow-hidden">
          {isTextMode ? (
            <ReportTextViewer
              textMode={textMode}
              jobId={jobId}
              printRef={printTextRef}
              onExport={
                onExport
                  ? () => {
                      void onExport();
                    }
                  : undefined
              }
            />
          ) : (
            <>
              <CustomPrintModal
                isOpen={isPrintModalOpen}
                onClose={() => setIsPrintModalOpen(false)}
                docUrl={activePdfUrl}
                showPages={showPages}
              />

              {activePdfUrl ? (
                <Worker
                  workerUrl={`https://unpkg.com/pdfjs-dist@${pdfjs.version}/build/pdf.worker.min.js`}
                >
                  <Viewer
                    key={activePdfUrl}
                    fileUrl={activePdfUrl}
                    defaultScale={1}
                    plugins={[
                      printPluginInstance,
                      layoutPluginInstance,
                      zoomPluginInstance
                    ]}
                    theme="light"
                  />
                </Worker>
              ) : (
                <div className="flex h-full flex-col items-center justify-center gap-3 text-gray-500">
                  Loading PDF…
                  {textMode.available ? (
                    <ReportModeTabs mode="grafis" onChange={setMode} />
                  ) : null}
                </div>
              )}
            </>
          )}
        </main>
      </div>
    </>
  );
}

const ReportPdfViewer: React.FC<ReportPdfViewerProps> = ({
  isOpen,
  onClose,
  url,
  pdfPath,
  title = 'Laporan PDF',
  onExport,
  textUrl,
  filename,
  paper,
  linesPerPage,
  cpi,
  jobId,
  showPages
}) => {
  if (!isOpen) return null;

  return (
    <Dialog
      open={isOpen}
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
    >
      <DialogTitle hidden={true}>{title}</DialogTitle>
      <DialogContent
        className="min-w-full bg-white p-0"
        // Toast export dirender di luar dialog (level provider). Tanpa ini,
        // klik tombol Download-nya dianggap klik di luar modal dan ikut
        // menutup viewer.
        onInteractOutside={(event) => {
          const target = (event.detail?.originalEvent?.target ??
            event.target) as HTMLElement | null;
          if (target?.closest?.('[data-report-toast]')) event.preventDefault();
        }}
        style={{
          height: '100dvh',
          maxHeight: '100dvh',
          gridTemplateRows: 'minmax(0, 1fr)',
          overflow: 'hidden'
        }}
      >
        <ReportPdfViewerContent
          url={url}
          pdfPath={pdfPath}
          textUrl={textUrl}
          filename={filename}
          paper={paper}
          linesPerPage={linesPerPage}
          cpi={cpi}
          jobId={jobId}
          showPages={showPages}
          title={title}
          onExport={onExport}
          onClose={onClose}
        />
      </DialogContent>
    </Dialog>
  );
};

export default ReportPdfViewer;
