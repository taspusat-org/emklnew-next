/**
 * Sisa jalur text mode yang masih dikerjakan di BROWSER.
 *
 * Cetaknya sendiri sudah pindah ke backend: satu job report menghasilkan PDF
 * grafis, PDF layout text mode, dan .txt ESC/P sekaligus (lihat
 * ReportJobService di emklnew-nest). Yang tersisa di sini cuma yang memang
 * tidak bisa di server — memuat Stimulsoft untuk designer, dan konvensi nama
 * template yang dipakai membangun URL designer.
 */

/**
 * Nama template text mode menurut konvensi — HARUS sama dengan
 * textMrtNameFor di backend (report-job.service.ts), karena backend-lah yang
 * memutuskan ada/tidaknya text mode untuk sebuah laporan.
 *
 *   LaporanKasGantung.mrt   -> LaporanKasGantungTEXT.mrt
 *   LaporanHutangGRAFIS.mrt -> LaporanHutangTEXT.mrt
 */
export function textMrtNameFor(graphicMrt: string): string {
  const base = graphicMrt.replace(/\.mrt$/i, '');
  if (/TEXT$/i.test(base)) return `${base}.mrt`;
  return `${base.replace(/GRAFIS$/i, '')}TEXT.mrt`;
}

const STIMULSOFT_LICENSE_KEY =
  '6vJhGtLLLz2GNviWmUTrhSqnOItdDwjBylQzQcAOiHksEid1Z5nN/hHQewjPL/4/AvyNDbkXgG4Am2U6dyA8Ksinqp' +
  '6agGqoHp+1KM7oJE6CKQoPaV4cFbxKeYmKyyqjF1F1hZPDg4RXFcnEaYAPj/QLdRHR5ScQUcgxpDkBVw8XpueaSFBs' +
  'JVQs/daqfpFiipF1qfM9mtX96dlxid+K/2bKp+e5f5hJ8s2CZvvZYXJAGoeRd6iZfota7blbsgoLTeY/sMtPR2yutv' +
  'gE9TafuTEhj0aszGipI9PgH+A/i5GfSPAQel9kPQaIQiLw4fNblFZTXvcrTUjxsx0oyGYhXslAAogi3PILS/DpymQQ' +
  '0XskLbikFsk1hxoN5w9X+tq8WR6+T9giI03Wiqey+h8LNz6K35P2NJQ3WLn71mqOEb9YEUoKDReTzMLCA1yJoKia6Y' +
  'JuDgUf1qamN7rRICPVd0wQpinqLYjPpgNPiVqrkGW0CQPZ2SE2tN4uFRIWw45/IITQl0v9ClCkO/gwUtwtuugegrqs' +
  'e0EZ5j2V4a1XDmVuJaS33pAVLoUgK0M8RG72';

let stimulsoftPromise: Promise<any> | null = null;

/**
 * Namespace Stimulsoft untuk render di browser: font Tahoma + license key
 * dipasang sekali, hasilnya dipakai ulang.
 *
 * Dynamic import-nya wajib: paket ini berat dan punya dependensi node-only
 * (lihat peta turbopack.resolveAlias di next.config.js), jadi tidak boleh ikut
 * bundle halaman.
 */
export function loadStimulsoft(): Promise<any> {
  if (stimulsoftPromise) return stimulsoftPromise;

  stimulsoftPromise = import(
    'stimulsoft-reports-js/Scripts/stimulsoft.blockly.editor'
  ).then((module: any) => {
    const { Stimulsoft } = module;
    Stimulsoft.Base.StiFontCollection.addOpentypeFontFile(
      '/fonts/tahoma.ttf',
      'Tahoma'
    );
    Stimulsoft.Base.StiFontCollection.addOpentypeFontFile(
      '/fonts/tahomabd.ttf',
      'Tahoma'
    );
    Stimulsoft.Base.StiLicense.Key = STIMULSOFT_LICENSE_KEY;
    return Stimulsoft;
  });

  return stimulsoftPromise;
}
