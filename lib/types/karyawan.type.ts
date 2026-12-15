import { IMeta } from './error.type';

export interface IKaryawan {
  id: string; // Primary key (varchar(200))

  jabatan_id?: string; // Jabatan (jabatan.id varchar)
  jabatan_id_text?: string;
  kodeabsen: string; // Kodeabsen (varchar(200))

  karyawan_id?: string; // Karyawan (karyawan.id varchar)
  karyawan_id_text?: string;
  nama: string; // Nama (text)
  keterangan: string; // Keterangan (text)

  statusaktif?: string; // Statusaktif (id parameter varchar)
  statusaktif_text?: string;
  statusaktif_memo?: string;
  absen_id: string; // Absen (integer)

  info?: string; // Info (text)
  modifiedby?: string; // Modified by (varchar(200))
  editing_by?: string; // Editing by (varchar(200))
  editing_at?: string; // Editing at (datetime)
  created_at: string; // Created at (datetime)
  updated_at: string; // Updated at (datetime)
}
export interface IAllKaryawan {
  data: IKaryawan[];
  type: string;
  pagination: IMeta;
}
