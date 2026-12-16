import { IMeta } from './error.type';

/** Satu baris grid header (view vpanjarheader). Angka berupa teks numeric. */
export interface PanjarHeader {
  id: string;
  nobukti: string;
  tglbukti: string;
  jenisorder_id: string;
  jenisorder_nama: string;
  biayaemkl_id: string;
  biayaemkl_nama: string;
  keterangan: string;
  /** SUM nominal detail, dihitung view. */
  total: string;
  modifiedby: string | null;
  created_at: string | null;
  updated_at: string | null;
}

export interface PanjarMuatanDetail {
  id: string;
  panjar_id: string;
  nobukti: string;
  orderanmuatan_nobukti: string;
  estimasi: string;
  nominal: string;
  keterangan: string | null;
  modifiedby?: string | null;
  created_at?: string | null;
  updated_at?: string | null;
  [key: string]: string | number | boolean | null | undefined;
}

export interface IAllPanjarHeader {
  data: PanjarHeader[];
  type: string;
  total: number;
  pagination: IMeta;
}

export interface IAllPanjarMuatanDetail {
  data: PanjarMuatanDetail[];
  type: string;
  total: number;
  pagination: IMeta;
}

/**
 * Key filter grid header = kolom yang di-whitelist backend
 * (PanjarheaderService.FILTER_COLUMNS) + periode tglDari/tglSampai.
 */
export const filterPanjarHeader = {
  nobukti: '',
  tglbukti: '',
  jenisorder_nama: '',
  biayaemkl_nama: '',
  keterangan: '',
  total: '',
  modifiedby: '',
  created_at: '',
  updated_at: '',
  tglDari: '',
  tglSampai: ''
};

export const filterPanjarMuatanDetail = {
  nobukti: '',
  orderanmuatan_nobukti: '',
  estimasi: '',
  nominal: '',
  keterangan: ''
};
