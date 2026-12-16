import { IMeta } from './error.type';

export interface IJenisMuatan {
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

export interface IAllJenisMuatan {
  data: IJenisMuatan[];
  type: string;
  pagination: IMeta;
}
