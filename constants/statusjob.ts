// Id numerik di bawah adalah sisa era MSSQL dan TIDAK cocok dengan DB sekarang
// (id jenis order & jenis status berupa teks uuid). Jangan dipakai untuk query
// atau perbandingan; pakai nama (…NAMA) atau cari id lewat lookup. Ekspornya
// dibiarkan karena FormShippingInstraction masih meng-import-nya.
export const JENISORDERMUATAN = 1 as const;
export const JENISORDERBONGKARAN = 2 as const;
export const JENISORDERANIMPORT = 3 as const;
export const JENISORDERANEKSPORT = 4 as const;

export const JENISORDERMUATANNAMA = 'MUATAN' as const;
export const JENISORDERBONGKARANNAMA = 'BONGKARAN' as const;
export const JENISORDERANIMPORTNAMA = 'IMPORT' as const;
export const JENISORDERANEKSPORTNAMA = 'EKSPORT' as const;

export const statusJobMasukGudang = 211 as const;
export const statusJobTurunDepo = 212 as const;
export const statusJobKeluarGudang = 213 as const;
export const statusJobTerimaSjPabrik = 214 as const;

export const STATUSJOBMASUKGUDANGNAMA = 'MASUK GUDANG' as const;
export const statusJobTurunDepoNama = 'TURUN DEPO' as const;
export const statusJobKeluarGudangNama = 'KELUAR GUDANG' as const;
export const statusJobTerimaSjPabrikNama = 'TERIMA SJ PABRIK' as const;

// const STATUSDATAPENDUKUNGYA = 14;
// const STATUSDATAPENDUKUNGTIDAK = 15;
