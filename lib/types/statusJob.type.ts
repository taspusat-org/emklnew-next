import { IMeta } from './error.type';

/**
 * Satu baris grid header = satu kelompok status job (tanggal + jenis order +
 * jenis status). `id` adalah kunci kelompok 'YYYY-MM-DD|<jenisorder_id>|<statusjob>',
 * bukan id baris tabel; semua id referensi berupa teks (uuid), bukan angka.
 */
export interface statusJob {
  id: string;
  tglstatus: string; // DD-MM-YYYY
  jenisorder_id: string;
  jenisorder_nama: string | null;
  statusjob: string;
  statusjob_nama: string | null;
}

export interface IAllStatusJob {
  data: statusJob[];
  type: string;
  pagination: IMeta;
}

/** Satu job (baris tabel `statusjob`) di dalam kelompok. */
export interface StatusJobMasukGudang {
  id: string;
  tglstatus: string;
  statusjob: string | null;
  statusjob_nama: string | null;
  job: string | null;
  job_nama: string | null;
  jenisorder_id: string | null;
  jenisorder_nama: string | null;
  tglorder: string | null;
  nocontainer: string | null;
  noseal: string | null;
  shipper_id: string | null;
  shipper_nama: string | null;
  nosp: string | null;
  lokasistuffing: string | null;
  lokasistuffing_nama: string | null;
  keterangan: string | null;
  modifiedby: string | null;
  created_at: string | null;
  updated_at: string | null;
  [key: string]: string | number | boolean | null | undefined;
}

export interface IAllStatusJobMasukGudang {
  data: StatusJobMasukGudang[];
  type: string;
  pagination: IMeta;
}

export interface IErrorResponse {
  // Array issue zod (400 validasi) atau teks (409/404/500).
  message: string | { path?: (string | number)[]; message: string }[];
  errors: Record<string, string[]>;
  statusCode: number;
}

/** Filter grid header; key-nya sama dengan yang dibaca backend. */
export const filterStatusJob = {
  tglstatus: '',
  jenisOrderan: '',
  jenisStatusJob: '',
  tglDari: '',
  tglSampai: ''
};

/** Filter grid detail; key `*_text` dipetakan backend ke kolom view. */
export const filterStatusJobMasukGudang = {
  job_text: '',
  tglorder: '',
  nocontainer: '',
  noseal: '',
  shipper_text: '',
  nosp: '',
  lokasistuffing_text: '',
  keterangan: '',
  jenisOrderan: '',
  jenisStatusJob: ''
};
