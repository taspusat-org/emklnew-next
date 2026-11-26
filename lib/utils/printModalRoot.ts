/**
 * Wadah portal bersama untuk dialog cetak (CustomPrint & CustomPrintText).
 *
 * Dialog cetak hampir selalu dibuka DARI DALAM Radix Dialog (viewer laporan),
 * dan selama dialog Radix terbuka `<body>` dipasangi `pointer-events: none`.
 * Apa pun yang di-portal langsung ke body ikut mati klik: dialognya terlihat,
 * tapi dropdown, tombol Print, sampai tombol tutupnya tidak bereaksi.
 *
 * Wadah ini sendiri tetap `pointer-events: none` supaya tidak menghalangi
 * halaman di belakangnya saat kosong; yang menyalakan klik adalah
 * `pointer-events: auto` pada tiap lapisan dialog di dalamnya — dan itu
 * berlaku walau <body> sedang 'none', karena yang dinilai browser nilai
 * efektif elemen itu sendiri.
 */
export function getPrintModalRoot(): HTMLElement {
  const existing = document.getElementById('print-modal-root');
  if (existing) return existing;

  const root = document.createElement('div');
  root.id = 'print-modal-root';
  Object.assign(root.style, {
    position: 'fixed',
    top: '0',
    left: '0',
    right: '0',
    bottom: '0',
    pointerEvents: 'none',
    zIndex: '2147483647'
  });
  document.body.appendChild(root);
  return root;
}
