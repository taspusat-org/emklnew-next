import { IMeta } from './error.type';

export interface IContainer {
  id: string;
  nama: string;
  keterangan: string;

  statusaktif: string; // id parameter status aktif (varchar UUID), bukan angka
  statusaktif_text: string;
  statusaktif_memo?: string | null; // JSON: { MEMO, SINGKATAN, WARNA, WARNATULISAN }

  modifiedby?: string;
  created_at: string;
  updated_at: string;
}
export interface IAllContainer {
  data: IContainer[];
  type: string;
  pagination: IMeta;
}
