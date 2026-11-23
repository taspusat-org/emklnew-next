'use client';

/**
 * Halaman viewer report siap pakai — isi lengkap `app/reports/<modul>/page.tsx`.
 *
 * Boilerplate yang sekarang disalin di ~64 halaman report dikumpulkan di sini:
 * baca `pdfUrl` / filter / id dari sessionStorage, plugin print + zoom,
 * toolbar `HeaderPdfViewer`, dialog `CustomPrintModal`, worker pdf.js, DAN
 * tombol TEXT MODE / GRAPHIC MODE lewat `useReportTextMode`. Halaman modul
 * tinggal menyebut cara export-nya:
 *
 *   'use client';
 *   import ReportViewerPage from '@/components/custom-ui/ReportViewerPage';
 *   import { exportKasGantungFn } from '@/lib/apis/kasgantungheader.api';
 *
 *   export default function Page() {
 *     return (
 *       <ReportViewerPage
 *         namaFile="laporan_kasgantung"
 *         onExport={({ id, filters }) => exportKasGantungFn(id, filters)}
 *       />
 *     );
 *   }
 *
 * Tombol TEXT MODE muncul sendiri begitu modulnya punya template
 * `public/reports/<Nama>TEXT.mrt` — tidak ada kode tambahan di halaman ini.
 */

import React, { useEffect, useState } from 'react';
import { Worker, Viewer } from '@react-pdf-viewer/core';
// @ts-expect-error CSS side-effect import
import '@react-pdf-viewer/core/lib/styles/index.css';
// @ts-expect-error CSS side-effect import
import '@react-pdf-viewer/default-layout/lib/styles/index.css';
import { printPlugin } from '@react-pdf-viewer/print';
// @ts-expect-error CSS side-effect import
import '@react-pdf-viewer/print/lib/styles/index.css';
import { zoomPlugin } from '@react-pdf-viewer/zoom';
// @ts-expect-error CSS side-effect import
import '@react-pdf-viewer/zoom/lib/styles/index.css';
import { pdfjs } from 'react-pdf';
import { useDispatch } from 'react-redux';

import CustomPrintModal from '@/components/custom-ui/CustomPrint';
import { HeaderPdfViewer } from '@/components/custom-ui/HeaderPdfViewer';
import { useReportTextMode } from '@/hooks/useReportTextMode';
import { setProcessed } from '@/lib/store/loadingSlice/loadingSlice';

/** Apa yang dititipkan grid lewat sessionStorage saat membuka viewer. */
export interface ReportExportContext {
  /** Isi `dataId` — id bukti yang sedang ditampilkan. Selalu string. */
  id: string;
  /** Isi `filtersWithoutLimit` — filter grid saat cetak ditekan. */
  filters: Record<string, any>;
}

export interface ReportViewerPageProps {
  /**
   * Export Excel untuk tombol Export di toolbar. Kembalikan Blob/ArrayBuffer
   * apa adanya dari fungsi `export*Fn` modulnya; unduhannya diurus di sini.
   */
  onExport?: (ctx: ReportExportContext) => Promise<any>;
  /** Nama dasar file unduhan, mis. 'laporan_kasgantung'. */
  namaFile?: string;
  /** Tampilkan pilihan halaman di dialog cetak grafis. Default true. */
  showPages?: boolean;
}

const ReportViewerPage: React.FC<ReportViewerPageProps> = ({
  onExport,
  namaFile = 'laporan',
  showPages = true
}) => {
  const dispatch = useDispatch();
  const [pdfUrl, setPdfUrl] = useState<string | null>(null);
  const [filters, setFilters] = useState<Record<string, any>>({});
  // id bukti bertipe TEXT (uuid v7) di seluruh modul — jangan pernah Number().
  const [id, setId] = useState<string>('');
  const [isPrintModalOpen, setIsPrintModalOpen] = useState(false);

  const printPluginInstance = printPlugin();
  const zoomPluginInstance = zoomPlugin();

  // sessionStorage tidak ada saat render di server, jadi dibaca di effect.
  useEffect(() => {
    const storedPdf = sessionStorage.getItem('pdfUrl');
    if (storedPdf) setPdfUrl(storedPdf);

    const storedFilters = sessionStorage.getItem('filtersWithoutLimit');
    if (storedFilters) {
      try {
        setFilters(JSON.parse(storedFilters));
      } catch {
        setFilters({});
      }
    }

    const storedId = sessionStorage.getItem('dataId');
    if (storedId) setId(storedId);
  }, []);

  useEffect(() => {
    if (typeof window !== 'undefined') {
      pdfjs.GlobalWorkerOptions.workerSrc = '/pdf.worker.min.js';
    }
  }, []);

  const textMode = useReportTextMode(pdfUrl);
  const activePdfUrl = textMode.activePdfUrl;

  const handleExport = async () => {
    if (!onExport) return;
    try {
      const response = await onExport({ id, filters });
      const url = window.URL.createObjectURL(new Blob([response]));
      const link = document.createElement('a');
      link.href = url;
      link.download = `${namaFile}_${Date.now()}.xlsx`;
      document.body.appendChild(link);
      link.click();
      window.URL.revokeObjectURL(url);
      document.body.removeChild(link);
    } catch (error) {
      console.error(`Error exporting ${namaFile}:`, error);
    }
  };

  const layoutPluginInstance = HeaderPdfViewer(
    () => void handleExport(),
    () => setIsPrintModalOpen(true),
    printPluginInstance,
    zoomPluginInstance,
    activePdfUrl,
    textMode
  );

  return (
    <div className="flex h-screen w-screen flex-col">
      <main className="flex-1 overflow-hidden">
        {activePdfUrl && (
          <CustomPrintModal
            isOpen={isPrintModalOpen}
            onClose={() => {
              setIsPrintModalOpen(false);
              dispatch(setProcessed());
            }}
            docUrl={activePdfUrl}
            showPages={showPages}
          />
        )}

        {activePdfUrl ? (
          <Worker workerUrl="/pdf.worker.min.js">
            <Viewer
              // Dokumen berganti saat mode dipindah; tanpa key, pdf.js menahan
              // dokumen yang lama.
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
  );
};

export default ReportViewerPage;
