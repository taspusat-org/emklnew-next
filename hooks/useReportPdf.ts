'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { io, Socket } from 'socket.io-client';
import {
  downloadReportFileFn,
  EXCEL_MIME,
  PDF_MIME
} from '@/lib/apis/report.api';

const WS_BASE = process.env.NEXT_PUBLIC_BASE_URL2 ?? 'http://localhost:5004';

/**
 * Id sementara toast, dipakai hanya sampai jobId asli datang dari backend.
 *
 * `crypto.randomUUID` cuma tersedia di secure context (https / localhost).
 * Saat app dibuka lewat IP LAN (http://192.168.x.x:5000) fungsinya undefined,
 * dan dulu itu membuat tombol Cetak/Export mati total tanpa pesan apa pun.
 */
function createTempJobId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function')
    return crypto.randomUUID();
  return `tmp-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

export type ReportToastStatus =
  | 'connecting'
  | 'processing'
  | 'fetching'
  | 'done'
  | 'error';

export type ReportToastKind = 'pdf' | 'excel';

export type ReportExportHandler = () => void | Promise<void>;

export interface ReportToast {
  jobId: string;
  label: string;
  kind: ReportToastKind;
  step: string;
  percent: number;
  status: ReportToastStatus;
  blobUrl?: string;
  /** PDF grafis yang belum diunduh, lihat ReportViewer.pdfPath. */
  pdfPath?: string;
  filename?: string;
  onExport?: ReportExportHandler;
  error?: string;
  /** Berkas text mode, hanya terisi kalau modulnya punya template TEXT. */
  textUrl?: string;
  paper?: { widthMm: number; heightMm: number };
  linesPerPage?: number;
  cpi?: number;
  /** Boleh memilih halaman di dialog cetak. Lihat GenerateReportOptions. */
  showPages?: boolean;
}

export interface ReportViewer {
  /** Kosong untuk laporan text mode: PDF-nya diunduh lewat pdfPath. */
  url?: string;
  /**
   * Alamat unduh PDF grafis laporan text mode. Backend baru merendernya saat
   * diunduh, dan viewer baru mengunduhnya saat tab Grafis dibuka.
   */
  pdfPath?: string;
  title: string;
  onExport?: ReportExportHandler;
  /**
   * .txt ESC/P: digambar di tab Text Mode DAN dikirim ke Print Agent saat
   * dicetak — satu berkas untuk dua-duanya, jadi yang dilihat = yang dicetak.
   */
  textUrl?: string;
  filename?: string;
  /** Ukuran halaman template .mrt, diteruskan ke Print Agent. */
  paper?: { widthMm: number; heightMm: number };
  /** Tinggi form & pitch yang dipakai backend saat merakit .txt-nya. */
  linesPerPage?: number;
  cpi?: number;
  /**
   * Job yang menghasilkan laporan ini. Dipakai tombol Designer di toolbar
   * viewer untuk mengambil template + data yang PERSIS dirender job itu.
   */
  jobId?: string;
  /** Boleh memilih halaman di dialog cetak. Lihat GenerateReportOptions. */
  showPages?: boolean;
}

export interface GenerateReportOptions {
  label: string;
  payload: any | (() => Promise<any>);
  apiFn: (payload: any) => Promise<{ jobId: string }>;
  onExport?: ReportExportHandler;
  /**
   * Pilihan halaman (All / ganjil / genap / sebagian) di dialog cetak.
   * Default true — laporan daftar master memang wajar dicetak sebagian.
   *
   * Kirim `false` di modul master-detail: satu bukti itu satu dokumen utuh,
   * mencetak sebagian halamannya menghasilkan bukti yang tidak sah.
   */
  showPages?: boolean;
}

export type GenerateExportOptions = Omit<GenerateReportOptions, 'onExport'>;

const KIND_MIME: Record<ReportToastKind, string> = {
  pdf: PDF_MIME,
  excel: EXCEL_MIME
};

const KIND_LABEL: Record<ReportToastKind, string> = {
  pdf: 'PDF',
  excel: 'Excel'
};

export function useReportPdf() {
  const [toasts, setToasts] = useState<ReportToast[]>([]);
  const [viewer, setViewer] = useState<ReportViewer | null>(null);
  const socketsRef = useRef<Map<string, Socket>>(new Map());

  const updateToast = useCallback(
    (jobId: string, patch: Partial<ReportToast>) => {
      setToasts((prev) =>
        prev.map((t) => (t.jobId === jobId ? { ...t, ...patch } : t))
      );
    },
    []
  );

  const disconnectJob = useCallback((jobId: string) => {
    const sock = socketsRef.current.get(jobId);
    if (sock) {
      sock.disconnect();
      socketsRef.current.delete(jobId);
    }
  }, []);

  // Putuskan semua socket yang masih hidup saat provider di-unmount supaya
  // tidak ada koneksi menggantung setelah pindah halaman.
  useEffect(() => {
    const sockets = socketsRef.current;
    return () => {
      sockets.forEach((sock) => sock.disconnect());
      sockets.clear();
    };
  }, []);

  const fetchAndStoreFile = useCallback(
    async (
      jobId: string,
      downloadPath: string,
      kind: ReportToastKind,
      textPaths?: {
        textUrl?: string;
        paper?: { widthMm: number; heightMm: number };
        linesPerPage?: number;
        cpi?: number;
      }
    ) => {
      // Laporan text mode: tab Text yang pertama tampil, jadi cukup .txt-nya
      // yang diunduh. Kegagalannya tidak membatalkan laporan: PDF grafisnya
      // diunduh seperti biasa, cuma tab Text Mode yang tidak muncul.
      if (textPaths?.textUrl) {
        updateToast(jobId, { status: 'fetching', step: 'Mengunduh laporan…' });
        try {
          const text = await downloadReportFileFn(
            textPaths.textUrl,
            'text/plain'
          );
          updateToast(jobId, {
            status: 'done',
            step: 'Laporan siap!',
            percent: 100,
            pdfPath: downloadPath,
            filename: text.filename?.replace(/\.txt$/i, '.pdf'),
            textUrl: URL.createObjectURL(text.blob),
            paper: textPaths.paper,
            linesPerPage: textPaths.linesPerPage,
            cpi: textPaths.cpi
          });
          return;
        } catch (err) {
          console.error('[report] gagal mengunduh berkas text mode:', err);
        }
      }

      const berkas = KIND_LABEL[kind];
      updateToast(jobId, {
        status: 'fetching',
        step: `Mengunduh ${berkas}…`
      });
      try {
        const { blob, filename } = await downloadReportFileFn(
          downloadPath,
          KIND_MIME[kind]
        );
        updateToast(jobId, {
          status: 'done',
          step: `${berkas} siap!`,
          percent: 100,
          blobUrl: URL.createObjectURL(blob),
          filename
        });
      } catch (err: any) {
        updateToast(jobId, {
          status: 'error',
          step: `Gagal mengunduh ${berkas}`,
          error: err?.message ?? 'Unknown error'
        });
      }
    },
    [updateToast]
  );

  const dismissToast = useCallback(
    (jobId: string) => {
      disconnectJob(jobId);
      setToasts((prev) =>
        prev.filter((t) => {
          if (t.jobId !== jobId) return true;
          if (t.kind === 'excel' && t.blobUrl) URL.revokeObjectURL(t.blobUrl);
          return false;
        })
      );
    },
    [disconnectJob]
  );

  const openViewer = useCallback((next: ReportViewer) => {
    setViewer(next);
  }, []);

  const closeViewer = useCallback(() => {
    setViewer((current) => {
      // Kedua blob milik satu laporan dilepas bersama: sesudah viewer
      // ditutup tidak ada lagi yang memakainya.
      if (current?.url) URL.revokeObjectURL(current.url);
      if (current?.textUrl) URL.revokeObjectURL(current.textUrl);
      return null;
    });
  }, []);

  const runJob = useCallback(
    async (opts: GenerateReportOptions, kind: ReportToastKind) => {
      // Toast muncul sebelum jobId ada supaya user langsung dapat feedback;
      // id sementara ini ditukar dengan jobId asli begitu request balas.
      const tempId = createTempJobId();

      setToasts((prev) => [
        ...prev,
        {
          jobId: tempId,
          label: opts.label,
          kind,
          step: 'Mempersiapkan…',
          percent: 0,
          status: 'connecting',
          onExport: opts.onExport,
          showPages: opts.showPages
        }
      ]);

      try {
        const resolvedPayload =
          typeof opts.payload === 'function'
            ? await opts.payload()
            : opts.payload;

        const { jobId } = await opts.apiFn(resolvedPayload);

        setToasts((prev) =>
          prev.map((t) =>
            t.jobId === tempId
              ? { ...t, jobId, step: 'Memulai proses…', percent: 5 }
              : t
          )
        );

        const socket = io(`${WS_BASE}/report`, {
          transports: ['websocket']
        });

        socketsRef.current.set(jobId, socket);

        // `join` dikirim di setiap connect (termasuk reconnect): render
        // Stimulsoft memblokir event loop backend sehingga koneksi bisa
        // sempat putus di tengah jalan. Gateway membalas state akhir kalau
        // job ternyata sudah selesai saat kita join ulang.
        socket.on('connect', () => {
          socket.emit('join', jobId);
        });

        socket.on('connect_error', (err) => {
          updateToast(jobId, {
            status: 'error',
            step: 'Gagal terhubung ke server',
            error: err.message
          });
          disconnectJob(jobId);
        });

        socket.on(
          'report:progress',
          (data: {
            step: string;
            percent: number;
            status: 'processing' | 'done' | 'error';
            downloadUrl?: string;
            textUrl?: string;
            paperWidthMm?: number;
            paperHeightMm?: number;
            linesPerPage?: number;
            cpi?: number;
            error?: string;
          }) => {
            if (data.status === 'done') {
              updateToast(jobId, { percent: 100, step: data.step });
              disconnectJob(jobId);
              void fetchAndStoreFile(jobId, data.downloadUrl!, kind, {
                textUrl: data.textUrl,
                paper:
                  data.paperWidthMm && data.paperHeightMm
                    ? {
                        widthMm: data.paperWidthMm,
                        heightMm: data.paperHeightMm
                      }
                    : undefined,
                linesPerPage: data.linesPerPage,
                cpi: data.cpi
              });
              return;
            }

            if (data.status === 'error') {
              updateToast(jobId, {
                step: data.step,
                percent: data.percent,
                status: 'error',
                error: data.error
              });
              disconnectJob(jobId);
              return;
            }

            updateToast(jobId, {
              step: data.step,
              percent: data.percent,
              status: 'processing'
            });
          }
        );
      } catch (err: any) {
        const message =
          err?.response?.data?.message ?? err?.message ?? 'Terjadi kesalahan';
        setToasts((prev) =>
          prev.map((t) =>
            t.jobId === tempId
              ? { ...t, status: 'error', step: message, error: message }
              : t
          )
        );
      }
    },
    [updateToast, disconnectJob, fetchAndStoreFile]
  );

  const generateReport = useCallback(
    (opts: GenerateReportOptions) => runJob(opts, 'pdf'),
    [runJob]
  );

  const generateExport = useCallback(
    (opts: GenerateExportOptions) => runJob(opts, 'excel'),
    [runJob]
  );

  return {
    toasts,
    viewer,
    generateReport,
    generateExport,
    dismissToast,
    openViewer,
    closeViewer
  };
}
