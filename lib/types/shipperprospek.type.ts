import { IMeta } from './error.type';

export interface ShipperProspek {
  id: string;
  // Relasi: semua *_id bertipe TEXT (varchar UUID) di database, bukan angka.
  marketing_id: string;
  marketing_id_text?: string;
  parentshipper_id?: string | null;
  parentshipper_id_text?: string | null;

  kodeprospek?: string | null;
  namashipperprospek: string;
  namashipper?: string | null;
  npwp?: string | null;
  nik?: string | null;
  npwpnik?: string | null;
  nitku?: string | null;
  alamatfakturpajak?: string | null;
  alamatkantor?: string | null;
  namapemilik?: string | null;
  telp?: string | null;
  fax?: string | null;
  email?: string | null;
  website?: string | null;
  contactperson?: string | null;
  notelp?: string | null;
  creditterm?: string | number | null;
  prosedurpenagihan?: string | null;
  syaratpenagihan?: string | null;
  pickeuangan?: string | null;
  notelpkeuangan?: string | null;
  latarbelakangkepemilikankantor?: string | null;
  jenisusaha?: string | null;
  volumeperbulan?: string | null;
  kompetitor?: string | null;
  referensi?: string | null;
  usercabang?: string | null;
  // dd-mm-yyyy (sudah diformat backend)
  tgltransfer?: string | null;
  nominalplafon?: string | number | null;
  initial?: string | null;
  tipe?: string | null;
  transferdari?: string | null;
  atasnama?: string | null;
  norekening?: string | null;
  bank?: string | null;
  keterangan?: string | null;

  statusaktif: string; // id parameter status aktif (varchar UUID), bukan angka
  statusaktif_text?: string;
  text?: string; // teks status aktif (par.text)
  memo?: string; // memo status aktif (JSON) — dipakai render badge di grid

  info?: string | null;
  modifiedby?: string;
  created_at: string;
  updated_at: string;
}

export interface IAllShipperProspek {
  data: ShipperProspek[];
  type: string;
  pagination: IMeta;
}

export interface IErrorResponse {
  message: string;
  errors: Record<string, string[]>;
  statusCode: number;
}
