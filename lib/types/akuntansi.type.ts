import { IMeta } from './error.type';

export interface IAkuntansi {
  id: string;
  nama: string;
  keterangan: string;
  statusaktif: string;
  text: string | null;
  memo: string | null;
  modifiedby: string | null;
  created_at: string;
  updated_at: string;
}

export interface IAkuntansiFilter {
  nama: string;
  keterangan: string;
  statusaktif: string;
  modifiedby: string;
  created_at: string;
  updated_at: string;
}

export interface IAllAkuntansi {
  data: IAkuntansi[];
  type: string;
  total?: number;
  pagination: IMeta;
}

/** Window halaman di sekitar baris yang baru disimpan (lihat backend buildGridPosition). */
export interface IAkuntansiGridPosition {
  itemIndex: number;
  pageNumber: number;
  fetchedPages: number[];
  pagedData: Record<string, IAkuntansi[]>;
  totalPages?: number;
  totalItems?: number;
}

export interface ICreateAkuntansiResponse extends IAkuntansiGridPosition {
  newItem: IAkuntansi;
}

export interface IUpdateAkuntansiResponse extends IAkuntansiGridPosition {
  updatedItem: IAkuntansi;
}
