import { IMeta } from './error.type';

export interface IKapal {
  id: string;
  nama: string;
  keterangan: string;

  pelayaran_id: string;
  pelayaran_nama: string;

  statusaktif?: string;
  text?: string;
  memo?: string;

  info?: string;
  modifiedby?: string;
  editing_by?: string;
  editing_at?: string;
  created_at: string;
  updated_at: string;
}
export interface IAllKapal {
  data: IKapal[];
  type: string;
  pagination: IMeta;
}
export const filterKapal = {
  nama: '',
  keterangan: '',
  pelayaran_nama: '',
  statusaktif: '',
  text: '',
  created_at: '',
  updated_at: '',
  modifiedby: ''
};
