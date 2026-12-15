import { IMeta } from './error.type';

export interface ISandarKapal {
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
export interface IAllSandarKapal {
  data: ISandarKapal[];
  type: string;
  pagination: IMeta;
}
