import { IMeta } from './error.type';

export interface IRelasi {
  id: string;
  statusrelasi: string;
  statusrelasi_text: string | null;
  statusrelasi_memo: string | null;
  nama: string;
  coagiro: string | null;
  coagiro_ket: string | null;
  coapiutang: string | null;
  coapiutang_ket: string | null;
  coahutang: string | null;
  coahutang_ket: string | null;
  statustitip: string | null;
  statustitip_text: string | null;
  statustitip_memo: string | null;
  titipcabang_id: string | null;
  titipcabang: string | null;
  alamat: string | null;
  npwp: string | null;
  namapajak: string | null;
  alamatpajak: string | null;
  statusaktif: string;
  statusaktif_text: string | null;
  statusaktif_memo: string | null;
  info: string | null;
  modifiedby: string | null;
  created_at: string;
  updated_at: string;
}

export interface IRelasiFilter {
  nama: string;
  statusrelasi: string;
  coagiro_ket: string;
  coapiutang_ket: string;
  coahutang_ket: string;
  statustitip: string;
  titipcabang: string;
  alamat: string;
  npwp: string;
  namapajak: string;
  alamatpajak: string;
  statusaktif: string;
  modifiedby: string;
  created_at: string;
  updated_at: string;
}

export interface IAllRelasi {
  data: IRelasi[];
  type: string;
  total?: number;
  pagination: IMeta;
}

/** Window halaman di sekitar baris yang baru disimpan (lihat backend buildGridPosition). */
export interface IRelasiGridPosition {
  itemIndex: number;
  pageNumber: number;
  fetchedPages: number[];
  pagedData: Record<string, IRelasi[]>;
  totalPages?: number;
  totalItems?: number;
}

export interface ICreateRelasiResponse extends IRelasiGridPosition {
  id: string;
  newItem: IRelasi;
}

export interface IUpdateRelasiResponse extends IRelasiGridPosition {
  updatedItem: IRelasi;
}
