'use client';
import React, { useEffect, useState, useRef } from 'react';
import { pdfjs } from 'react-pdf';
import { Worker, Viewer } from '@react-pdf-viewer/core';

// Styles
import '@react-pdf-viewer/core/lib/styles/index.css';
import '@react-pdf-viewer/default-layout/lib/styles/index.css';
import '@react-pdf-viewer/zoom/lib/styles/index.css';
import '@react-pdf-viewer/print/lib/styles/index.css';

// Icons
import { FaDownload, FaFileExport, FaPrint } from 'react-icons/fa';

// Plugins
import {
  defaultLayoutPlugin,
  ToolbarProps,
  ToolbarSlot
} from '@react-pdf-viewer/default-layout';
import { zoomPlugin } from '@react-pdf-viewer/zoom';
import { printPlugin } from '@react-pdf-viewer/print';
import CustomPrintModal from '@/components/custom-ui/CustomPrint';

// API
import {
  getPrintersFn,
  getPaperSizesFn,
  printFileFn,
  PrinterInfo,
  PrintOptions
} from '@/lib/apis/print.api';
import { exportHutangFn } from '@/lib/apis/hutang.api';
import { HeaderPdfViewer } from '@/components/custom-ui/HeaderPdfViewer';
import { useReportTextMode } from '@/hooks/useReportTextMode';
interface PaperSize {
  id: number;
  name: string;
}

const ReportMenuPage: React.FC = () => {
  // ===== STATE =====
  const [pdfUrl, setPdfUrl] = useState<string | null>(null);
  const [savedFilters, setSavedFilters] = useState<any>({});
  // id hutangheader bertipe text (uuid v7), bukan angka — Number() di sini
  // menghasilkan NaN dan URL export jadi /export/NaN.
  const [savedId, setSavedId] = useState<string | null>(null);

  // ===== TEXT MODE =====
  // Tombol TEXT MODE / GRAPHIC MODE di toolbar. Hook ini yang membaca hasil
  // renderReportWithTextMode dari sessionStorage, memutuskan tombolnya muncul
  // atau tidak (template *TEXT.mrt ada atau tidak), dan memilih PDF mana yang
  // tampil. Tiga baris ini satu-satunya yang perlu ditambah per modul.
  const textMode = useReportTextMode(pdfUrl);
  const activePdfUrl = textMode.activePdfUrl;

  // ===== PLUGINS =====
  const zoomPluginInstance = zoomPlugin();
  const { ZoomPopover } = zoomPluginInstance;
  const printPluginInstance = printPlugin();

  // ===== FETCH DATA PDF DAN FILTER =====
  useEffect(() => {
    const storedPdf = sessionStorage.getItem('pdfUrl');
    if (storedPdf) setPdfUrl(storedPdf);

    const storedFilters = sessionStorage.getItem('filtersWithoutLimit');
    if (storedFilters) {
      try {
        setSavedFilters(JSON.parse(storedFilters));
      } catch {
        setSavedFilters({});
      }
    }

    const storedId = sessionStorage.getItem('dataId');
    if (storedId) setSavedId(storedId);
  }, []);

  const handleExport = async () => {
    try {
      const exportPayload = { ...savedFilters };
      const response = await exportHutangFn(String(savedId), exportPayload);
      const url = window.URL.createObjectURL(new Blob([response]));
      const link = document.createElement('a');
      link.href = url;
      link.download = `laporan_hutang${Date.now()}.xlsx`;
      document.body.appendChild(link);
      link.click();
      window.URL.revokeObjectURL(url);
      document.body.removeChild(link);
    } catch (error) {
      console.error('Error exporting hutang emkl header data:', error);
    }
  };

  const handleDownload = () => {
    if (!activePdfUrl) {
      return;
    }
    const link = document.createElement('a');
    link.href = activePdfUrl;
    link.download = `laporan_${Date.now()}.pdf`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const [isPrintModalOpen, setIsPrintModalOpen] = useState(false);

  const onPrint = () => {
    setIsPrintModalOpen(true);
  };
  const layoutPluginInstance = HeaderPdfViewer(
    handleExport, // Pass callback export dinamis
    onPrint,
    printPluginInstance, // Pass instance print
    zoomPluginInstance, // Pass instance zoom
    activePdfUrl,
    textMode
  );

  // ===== PDF WORKER =====
  useEffect(() => {
    if (typeof window !== 'undefined') {
      pdfjs.GlobalWorkerOptions.workerSrc = '/pdf.worker.min.js';
    }
  }, []);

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
      <div className="flex h-screen w-screen flex-col">
        <main className="flex-1 overflow-hidden">
          {activePdfUrl && (
            <CustomPrintModal
              isOpen={isPrintModalOpen}
              onClose={() => setIsPrintModalOpen(false)}
              docUrl={activePdfUrl ?? ''}
              showPages={false}
            />
          )}

          {activePdfUrl ? (
            <Worker workerUrl="/pdf.worker.min.js">
              <Viewer
                // Dokumen berganti saat mode dipindah; tanpa key, pdf.js
                // menahan dokumen yang lama.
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
            <div className="flex h-full items-center justify-center text-gray-500">
              Loading PDF…
            </div>
          )}
        </main>
      </div>
    </>
  );
};

export default ReportMenuPage;
