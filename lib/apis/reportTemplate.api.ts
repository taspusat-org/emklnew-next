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

/** Menyimpan ditolak backend di production — lihat ReportTemplateController. */
export const saveReportTemplateFn = async (
  name: string,
  content: string
): Promise<{ name: string; message: string }> => {
  const response = await api2.post(
    `/report/template/${encodeURIComponent(name)}`,
    { content }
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
