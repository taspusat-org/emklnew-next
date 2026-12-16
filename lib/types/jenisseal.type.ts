import { IMeta } from './error.type';

export interface IJenisseal {
  id: string;
  nama: string;
  keterangan: string;

  statusaktif: string;
  text?: string;
  memo?: string;

  modifiedby?: string;
  created_at: string;
  updated_at: string;
}
export interface IAllJenisseal {
  data: IJenisseal[];
  type: string;
  pagination: IMeta;
}
export const filterJenisseal = {
  nama: '',
  keterangan: '',
  statusaktif: '',
  text: '',
  modifiedby: '',
  created_at: '',
  updated_at: ''
};
