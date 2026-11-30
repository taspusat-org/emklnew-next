import { api2 } from '../utils/AxiosInstance';

/**
 * Template .mrt tinggal di backend (folder `reports` milik emklnew-nest), jadi
 * designer mengambil & menyimpannya lewat sini — bukan dari `public/reports`.
 */
export interface ReportTemplate {
  name: string;
  /** false = belum ada; designer memakai template grafis sebagai titik awal. */
  exists: boolean;
  content: string | null;
  /**
   * Hasil autosave designer yang BELUM naik jadi template sungguhan.
   * Ada selama user belum menyimpan sendiri dan belum membuangnya.
   */
  draft: { content: string; savedAt: string } | null;
  /** Setelan cetak yang dipakai backend, supaya pratinjau memakai angka sama. */
  textModeDefaults: {
    linesPerPage: number;
    tableBodyRows: number[];
    cpi: number;
    useZoomX: boolean;
    preserveTableBlanks: boolean;
  };
  /** Versi mrt-converter di server, untuk dicocokkan dengan salinan browser. */
  converterVersion: number;
}

export const getReportTemplateFn = async (
  name: string
): Promise<ReportTemplate> => {
  const response = await api2.get(
    `/report/template/${encodeURIComponent(name)}`
  );
  return response.data;
};

/**
 * `draft: true` menyimpan ke folder sementara di backend, bukan ke template
 * yang dipakai mencetak. Dipakai autosave Stimulsoft; simpanan sungguhan cuma
 * terjadi kalau user menekan Ctrl+S / tombol Save.
 *
 * Menyimpan ditolak backend di production — lihat ReportTemplateController.
 */
export const saveReportTemplateFn = async (
  name: string,
  content: string,
  draft = false
): Promise<{ name: string; draft: boolean; message: string }> => {
  const response = await api2.post(
    `/report/template/${encodeURIComponent(name)}`,
    { content, draft }
  );
  return response.data;
};

/**
 * Template + data yang dipakai sebuah job report, untuk membuka designer dari
 * viewer. Hanya tersedia di luar production — lihat DESIGNER_ENABLED di
 * backend. Job-nya kedaluwarsa bersama TTL job store (10 menit).
 */
export interface ReportJobDesignerData {
  /** Template grafis yang dirender job ini, apa adanya. */
  mrtName: string;
  /** Nama template text-mode menurut konvensi backend. */
  textMrtName: string;
  /** Tabel yang dirender: { data: [...], detail: [...] }. */
  tables: Record<string, any[]>;
}

export const getReportJobDesignerDataFn = async (
  jobId: string
): Promise<ReportJobDesignerData> => {
  const response = await api2.get(`/report/job/${jobId}/data`);
  return response.data;
};
