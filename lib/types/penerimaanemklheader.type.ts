import { IMeta } from './error.type';

export interface PenerimaanEmklHeader {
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
  nowarkat: string | null;
  penerimaan_nobukti: string | null;
  pengeluaran_nobukti: string | null;
  hutang_nobukti: string | null;
  statusformat: string | null;
  statusformat_nama: string | null;
  penerimaanemkl_id: string | null;
  info: string | null;
  modifiedby: string | null;
  created_at: string;
  updated_at: string;
  link: string | null;
}

export interface PenerimaanEmklDetail {
  id: string;
  penerimaanemklheader_id: string;
  nobukti: string;
  keterangan: string | null;
  nominal: string | null;
  pengeluaranemkl_nobukti: string | null;
  penerimaanemkl_nobukti: string | null;
  info: string | null;
  modifiedby: string | null;
  created_at: string;
  updated_at: string;
  [key: string]: string | number | boolean | null | undefined;
}

export interface IAllPenerimaanEmklHeader {
  data: PenerimaanEmklHeader[];
  pagination: IMeta;
}

export interface IAllPenerimaanEmklDetail {
  data: PenerimaanEmklDetail[];
  pagination: IMeta;
}

export const filterPenerimaanEmklHeader = {
  nobukti: '',
  tglbukti: '',
  tgljatuhtempo: '',
  bank_nama: '',
  karyawan_nama: '',
  keterangan: '',
  jenisposting_nama: '',
  nowarkat: '',
  penerimaan_nobukti: '',
  pengeluaran_nobukti: '',
  hutang_nobukti: '',
  statusformat_nama: '',
  modifiedby: '',
  created_at: '',
  updated_at: '',
  tglDari: '',
  tglSampai: ''
};

export const filterPenerimaanEmklDetail = {
  nobukti: '',
  keterangan: '',
  nominal: '',
  pengeluaranemkl_nobukti: '',
  penerimaanemkl_nobukti: '',
  info: '',
  modifiedby: '',
  created_at: '',
  updated_at: ''
};
