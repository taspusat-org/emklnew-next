/**
 * Jenis detail panjar. Satu panjar boleh punya beberapa jenis detail SEKALIGUS
 * (saat ini baru panjarmuatandetail); tiap jenis tampil sebagai satu tab, di
 * grid halaman (GridTabs) maupun di modal form (FormPanjarHeader). Jenis
 * detail baru = entri baru di sini + TabsTrigger/TabsContent-nya di kedua
 * tempat itu.
 */
export const PANJAR_DETAIL_TAB = {
  muatan: { value: 'panjarmuatandetail', label: 'Panjar Muatan Detail' }
} as const;
