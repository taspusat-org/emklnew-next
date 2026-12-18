import { IMeta } from './error.type';

export interface IAsalKapal {
  id: string;
  cabang_id: string;
  cabang: string | null;
  keterangan: string;
  // numeric Postgres keluar sebagai string, mis. "10000.0".
  nominal: string | number | null;
  container_id: string;
  container: string | null;
  statusaktif: string;
  text: string | null;
  memo: string | null;
  modifiedby: string | null;
  created_at: string;
  updated_at: string;
}

export interface IAsalKapalFilter {
  cabang: string;
  keterangan: string;
  nominal: string;
  container: string;
  statusaktif: string;
  modifiedby: string;
  created_at: string;
  updated_at: string;
}

export interface IAllAsalKapal {
  data: IAsalKapal[];
  type: string;
  total?: number;
  pagination: IMeta;
}

/** Window halaman di sekitar baris yang baru disimpan (lihat backend buildGridPosition). */
export interface IAsalKapalGridPosition {
  itemIndex: number;
  pageNumber: number;
  fetchedPages: number[];
  pagedData: Record<string, IAsalKapal[]>;
  totalPages?: number;
  totalItems?: number;
}

export interface ICreateAsalKapalResponse extends IAsalKapalGridPosition {
  newItem: IAsalKapal;
}

export interface IUpdateAsalKapalResponse extends IAsalKapalGridPosition {
  updatedItem: IAsalKapal;
}
