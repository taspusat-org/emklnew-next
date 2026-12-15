import { IMeta } from './error.type';

export interface PengeluaranEmklGantungHeader {
  id: string;
  nobukti: string;
  tglbukti: string;
  tgljatuhtempo: string;
  keterangan: string | null;
  // bank_id / karyawan_id bertipe text di DB (UUID berprefiks cabang), bukan
  // angka. Menyatakannya number membuat String(...)/perbandingan id meleset.
  bank_id: string | null;
  bank_nama: string | null;
  karyawan_id: string | null;
  karyawan_nama: string | null;
  jenisposting: string | null;
  jenisposting_nama: string | null;
  kasgantung_nobukti: string | null;
  pengeluaranemklgantung_id: string | null;
  statusformat: string | null;
  statusformat_nama: string | null;
  info: string | null;
  modifiedby: string | null;
  created_at: string;
  updated_at: string;
  link: string | null;
}

export interface PengeluaranEmklGantungDetail {
  id: string;
  pengeluaranemklgantungheader_id: string;
  nobukti: string;
  keterangan: string | null;
  nominal: string | null;
  pengeluaranemklgantung_nobukti: string | null;
  penerimaanemklgantung_nobukti: string | null;
  noseal: string | null;
  info: string | null;
  modifiedby: string | null;
  created_at: string;
  updated_at: string;
  [key: string]: string | number | boolean | null | undefined;
}

export interface IAllPengeluaranEmklGantungHeader {
  data: PengeluaranEmklGantungHeader[];
  pagination: IMeta;
}

export interface IAllPengeluaranEmklGantungDetail {
  data: PengeluaranEmklGantungDetail[];
  pagination: IMeta;
}

export const filterPengeluaranEmklGantungHeader = {
  nobukti: '',
  tglbukti: '',
  tgljatuhtempo: '',
  bank_nama: '',
  karyawan_nama: '',
  keterangan: '',
  jenisposting_nama: '',
  kasgantung_nobukti: '',
  statusformat_nama: '',
  modifiedby: '',
  created_at: '',
  updated_at: '',
  tglDari: '',
  tglSampai: ''
};

export const filterPengeluaranEmklGantungDetail = {
  nobukti: '',
  keterangan: '',
  nominal: '',
  pengeluaranemklgantung_nobukti: '',
  penerimaanemklgantung_nobukti: '',
  noseal: '',
  info: '',
  modifiedby: '',
  created_at: '',
  updated_at: ''
};
