import { IMeta } from './error.type';

export interface IPengeluaranEmklGantung {
  id: string; // Primary key (varchar(200))
  uuid: string; // Unique identifier
  nama: string; // Nama (nvarchar(max))
  keterangan: string; // Keterangan (nvarchar(max))

  format?: string; // Format nomor bukti (id parameter varchar)
  format_uuid?: string;
  format_text?: string; // Format text
  format_memo?: string; // Memo format (JSON)

  statusaktif?: string; // Status Aktif (id parameter varchar)
  text?: string; // Status Aktif text
  memo?: string; // Memo status aktif (JSON) — dipakai render badge di grid
  statusaktif_uuid?: string;

  info?: string; // Info (nvarchar(max))
  modifiedby?: string; // Modified by (varchar(200))
  created_at: string; // Created at (datetime)
  updated_at: string; // Updated at (datetime)
}
export interface IAllPengeluaranEmklGantung {
  data: IPengeluaranEmklGantung[];
  type: string;
  pagination: IMeta;
}
