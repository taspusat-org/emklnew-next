import { IMeta } from './error.type';

/** Satu baris view vtarifbiayaemkl seperti dikirim GET /tarifbiayaemkl. */
export interface ITarifbiayaemkl {
  id: string;
  biayaemkl_id: string;
  biayaemkl_text: string | null;
  pelayaran_id: string | null;
  pelayaran_text: string | null;
  container_id: string | null;
  container_text: string | null;
  tujuankapal_id: string | null;
  tujuankapal_text: string | null;

  tglberlaku: string; // DD-MM-YYYY
  tglberakhir: string | null; // DD-MM-YYYY, null = berlaku sampai sekarang

  // numeric(18,2) dari driver pg tiba sebagai teks ("1250000.00"); jangan
  // diubah ke Number karena bisa melebihi presisi double.
  nominal: string;
  nominalsebelumnya: string | null;
  selisih: string | null;
  persenkenaikan: string | null;

  keterangan: string | null;

  statusaktif: string | null; // id parameter status aktif (varchar), bukan angka
  statusaktif_text: string | null;
  statusaktif_memo?: string | null; // JSON: { MEMO, SINGKATAN, WARNA, WARNATULISAN }

  modifiedby?: string | null;
  created_at: string | null;
  updated_at: string | null;
}

export interface IAllTarifbiayaemkl {
  data: ITarifbiayaemkl[];
  type: string;
  pagination: IMeta;
}
