/**
 * Pipeline cetak laporan DUA MODE: grafis (PDF biasa) + text mode (dot-matrix).
 *
 * Ini sisi PRODUSEN-nya, dipanggil dari handleReport di grid. Sisi KONSUMEN —
 * tombol GRAPHIC MODE / TEXT MODE di toolbar viewer — ada di
 * hooks/useReportTextMode.ts dan components/custom-ui/HeaderPdfViewer.tsx.
 *
 * Satu panggilan mengerjakan semuanya: muat Stimulsoft, render template grafis
 * DAN template text, bikin .txt ESC/P-nya, lalu titipkan hasilnya ke viewer
 * lewat sessionStorage dan buka halaman viewer-nya.
 *
 *   await renderReportWithTextMode({
 *     graphicMrt: 'LaporanHutangGRAFIS.mrt',
 *     viewerPath: '/reports/hutang',
 *     dataSets: [{ data: reportRows, detail: detailRows }]
 *   });
 *
 * TEMPLATE TEXT DICARI LEWAT KONVENSI NAMA (lihat textMrtNameFor): modul tidak
 * perlu mendaftarkan apa pun. Begitu `public/reports/<Nama>TEXT.mrt` ada,
 * tombol TEXT MODE muncul dan jadi mode default; kalau tidak ada, pipeline ini
 * cuma mengerjakan PDF grafis dan viewer tampil persis seperti modul lama.
 *
 * `dataSets` = SATU entri per dokumen yang dicetak (mis. per no bukti). Isi
 * tiap entri adalah tabel Stimulsoft apa adanya — `{ data, detail }` untuk
 * laporan master-detail, `{ data }` untuk laporan daftar. Tiap entri dirender
 * jadi report tersendiri lalu halamannya digabung, jadi tiap dokumen mulai di
 * halaman baru dengan header + total-nya sendiri.
 */

import {
  buildReportTextUrls,
  type TextModeOptions
} from '@/components/custom-ui/CustomPrintText';
import type { ReportTextPayload } from '@/lib/apis/report.api';

/** Tabel Stimulsoft untuk satu dokumen, mis. { data: [...], detail: [...] }. */
export type ReportDataSet = Record<string, any[]>;

/**
 * Kunci sessionStorage yang dipakai bersama produsen (pipeline ini) dan
 * konsumen (useReportTextMode). Jangan ditulis sebagai string lepas di modul.
 */
export const REPORT_TEXT_KEYS = {
  /** PDF grafis — dokumen default viewer, sudah dipakai semua modul lama. */
  pdf: 'pdfUrl',
  /** PDF hasil render template TEXT: yang tampil saat mode TEXT dipilih. */
  textPdf: 'reportTextPdfUrl',
  /** .txt ESC/P yang dikirim ke Print Agent. Terisi = text mode tersedia. */
  text: 'reportTextUrl',
  /** .txt murni Stimulsoft, hanya saat mode develop. */
  textOriginal: 'reportTextOriginalUrl',
  /** Keterangan cetak text mode (nama file saat mode download). */
  payload: 'reportTextPayload'
} as const;

/**
 * Nama template text mode menurut konvensi: akhiran GRAFIS ditukar TEXT, dan
 * template tanpa akhiran GRAFIS cukup ditambahi TEXT sebelum ekstensinya.
 *
 *   LaporanHutangGRAFIS.mrt -> LaporanHutangTEXT.mrt
 *   LaporanBank.mrt         -> LaporanBankTEXT.mrt
 *
 * Nama yang SUDAH berakhiran TEXT dikembalikan apa adanya.
 */
export function textMrtNameFor(graphicMrt: string): string {
  const base = graphicMrt.replace(/\.mrt$/i, '');
  if (/TEXT$/i.test(base)) return `${base}.mrt`;
  return `${base.replace(/GRAFIS$/i, '')}TEXT.mrt`;
}

/** Path publik template .mrt. */
const mrtPath = (name: string) => `/reports/${name}`;

/**
 * Apakah template .mrt-nya benar-benar ada di public/reports?
 *
 * Inilah satu-satunya penentu "MRT-nya ada" — jadi tombol TEXT MODE tidak
 * pernah muncul untuk modul yang templatenya belum dibuat. Dicek lewat HEAD
 * supaya isi file 60 KB-nya tidak ikut diunduh cuma untuk memastikan ada.
 *
 * Yang di-cache HANYA jawaban "ada": template yang sudah ada tidak akan hilang
 * selama tab hidup, jadi tidak perlu ditanya berulang. Jawaban "tidak ada"
 * sengaja TIDAK di-cache — template text-mode dibuat di designer saat tab grid
 * masih terbuka, dan kalau jawaban negatifnya ikut disimpan, tombol TEXT MODE
 * baru muncul sesudah halaman di-reload. Biayanya satu permintaan HEAD per
 * cetak, cuma untuk modul yang memang belum punya templatenya.
 */
const mrtExistsCache = new Set<string>();

export async function hasMrtTemplate(name: string): Promise<boolean> {
  if (mrtExistsCache.has(name)) return true;

  const ada = await fetch(mrtPath(name), { method: 'HEAD' })
    .then((res) => res.ok)
    .catch(() => false);

  if (ada) mrtExistsCache.add(name);
  return ada;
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

/** Render satu dataset dengan satu template, selesai saat renderAsync kelar. */
function renderOne(
  Stimulsoft: any,
  dataSet: ReportDataSet,
  mrt: string
): Promise<any> {
  return new Promise((resolve) => {
    const report = new Stimulsoft.Report.StiReport();
    const data = new Stimulsoft.System.Data.DataSet('Data');

    report.loadFile(mrtPath(mrt));
    report.dictionary.dataSources.clear();
    data.readJson(dataSet);
    report.regData(data.dataSetName, '', data);
    report.dictionary.synchronize();

    report.renderAsync(() => resolve(report));
  });
}

/**
 * Render semua dataset dengan satu template lalu gabungkan halamannya ke report
 * pertama. Halaman tiap dokumen sudah dirender sendiri-sendiri, jadi otomatis
 * mulai di halaman baru saat digabung.
 */
async function renderAndMerge(
  Stimulsoft: any,
  dataSets: ReportDataSet[],
  mrt: string
): Promise<any> {
  const rendered: any[] = [];
  for (const dataSet of dataSets) {
    rendered.push(await renderOne(Stimulsoft, dataSet, mrt));
  }

  const merged = rendered[0];
  for (let i = 1; i < rendered.length; i++) {
    const pages = rendered[i].renderedPages;
    const count = pages.count;
    for (let j = 0; j < count; j++) {
      const page = pages.getByIndex(j);
      page.report = merged;
      merged.renderedPages.add(page);
    }
  }
  return merged;
}

/** Export report yang sudah dirender jadi blob URL PDF. */
function exportPdfUrl(Stimulsoft: any, report: any): Promise<string> {
  return new Promise((resolve, reject) => {
    try {
      report.exportDocumentAsync((pdfData: any) => {
        try {
          const blob = new Blob([new Uint8Array(pdfData)], {
            type: 'application/pdf'
          });
          resolve(URL.createObjectURL(blob));
        } catch (e) {
          reject(e);
        }
      }, Stimulsoft.Report.StiExportFormat.Pdf);
    } catch (e) {
      reject(e);
    }
  });
}

export interface RenderReportWithTextModeOptions {
  /** Template grafis, mis. 'LaporanHutangGRAFIS.mrt'. */
  graphicMrt: string;
  /** Satu entri per dokumen yang dicetak. */
  dataSets: ReportDataSet[];
  /**
   * Halaman viewer yang dibuka sesudah render, mis. '/reports/hutang'.
   * Kosongkan kalau pemanggilnya mau membuka sendiri.
   */
  viewerPath?: string | null;
  /**
   * Template text mode. Default: konvensi dari graphicMrt (textMrtNameFor).
   * Isi `null` untuk mematikan text mode di modul ini walaupun templatenya ada.
   */
  textMrt?: string | null;
  /** Hanya diisi kalau modulnya butuh setelan beda dari TEXT_MODE_DEFAULTS. */
  textModeOptions?: TextModeOptions;
  /** Nama file .txt saat PRINT_TEXT_MODE = 'download'. */
  filename?: string;
}

export interface RenderReportWithTextModeResult {
  pdfUrl: string;
  /** null kalau modul ini tidak punya template text mode. */
  textPdfUrl: string | null;
  textUrl: string | null;
}

/**
 * Render laporan untuk kedua mode lalu titipkan ke viewer.
 *
 * Kegagalan di jalur text TIDAK pernah membatalkan PDF grafis: laporan tetap
 * tampil, cuma tombol TEXT MODE-nya yang tidak muncul. Yang sebaliknya tidak
 * ditahan — kalau PDF grafis gagal, tidak ada yang bisa ditampilkan, jadi
 * error-nya dilempar ke pemanggil supaya dia yang memberi tahu user.
 */
export async function renderReportWithTextMode(
  opts: RenderReportWithTextModeOptions
): Promise<RenderReportWithTextModeResult> {
  const { graphicMrt, dataSets, viewerPath, textModeOptions, filename } = opts;

  if (dataSets.length === 0) {
    throw new Error('renderReportWithTextMode: dataSets kosong.');
  }

  // Hasil cetakan sebelumnya harus hilang DULUAN. Kalau tidak, laporan yang
  // tidak punya text mode akan mewarisi .txt laporan sebelumnya dan tombol
  // TEXT MODE muncul untuk dokumen yang salah.
  sessionStorage.removeItem(REPORT_TEXT_KEYS.text);
  sessionStorage.removeItem(REPORT_TEXT_KEYS.textOriginal);
  sessionStorage.removeItem(REPORT_TEXT_KEYS.textPdf);
  sessionStorage.removeItem(REPORT_TEXT_KEYS.payload);

  const textMrt =
    opts.textMrt === null ? null : opts.textMrt ?? textMrtNameFor(graphicMrt);

  const [Stimulsoft, textMrtExists] = await Promise.all([
    loadStimulsoft(),
    textMrt ? hasMrtTemplate(textMrt) : Promise.resolve(false)
  ]);

  let textPdfUrl: string | null = null;
  let textUrl: string | null = null;

  if (textMrt && textMrtExists) {
    try {
      const mergedText = await renderAndMerge(Stimulsoft, dataSets, textMrt);

      // .txt ESC/P untuk printer dot-matrix. Seluruh setelannya (linesPerPage,
      // tableBodyRows, cpi, zoomX) ada di TEXT_MODE_DEFAULTS pada
      // CustomPrintText — modul tidak menyimpan konstanta apa pun sendiri.
      const urls = await buildReportTextUrls(
        mergedText,
        Stimulsoft,
        textModeOptions
      );
      textUrl = urls.text;
      if (urls.original) {
        sessionStorage.setItem(REPORT_TEXT_KEYS.textOriginal, urls.original);
      }

      // Template TEXT dirender ke PDF juga — BUKAN untuk dicetak, melainkan
      // supaya layout dot-matrix bisa dilihat di viewer pdf.js saat mode TEXT
      // dipilih. Yang dicetak tetap .txt di atas.
      textPdfUrl = await exportPdfUrl(Stimulsoft, mergedText);

      sessionStorage.setItem(REPORT_TEXT_KEYS.text, textUrl);
      sessionStorage.setItem(REPORT_TEXT_KEYS.textPdf, textPdfUrl);
    } catch (error) {
      console.error('[renderReportWithTextMode] jalur TEXT gagal:', error);
      sessionStorage.removeItem(REPORT_TEXT_KEYS.text);
      sessionStorage.removeItem(REPORT_TEXT_KEYS.textOriginal);
      sessionStorage.removeItem(REPORT_TEXT_KEYS.textPdf);
      sessionStorage.removeItem(REPORT_TEXT_KEYS.payload);
      textUrl = null;
      textPdfUrl = null;
    }
  }

  const mergedGraphic = await renderAndMerge(Stimulsoft, dataSets, graphicMrt);
  const pdfUrl = await exportPdfUrl(Stimulsoft, mergedGraphic);
  sessionStorage.setItem(REPORT_TEXT_KEYS.pdf, pdfUrl);

  // Payload ditulis PALING AKHIR karena isinya memuat pdfUrl pemiliknya.
  // Viewer memakai itu untuk memastikan .txt yang ditemukannya memang milik
  // dokumen yang sedang tampil — satu tab bisa mencetak beberapa modul, dan
  // modul tanpa text mode tidak boleh mewarisi .txt modul sebelumnya.
  if (textUrl && textPdfUrl) {
    const payload: ReportTextPayload = {
      pdfUrl,
      filename: filename ?? `laporan_${Date.now()}.txt`
    };
    sessionStorage.setItem(REPORT_TEXT_KEYS.payload, JSON.stringify(payload));
  }

  if (viewerPath) window.open(viewerPath, '_blank');

  return { pdfUrl, textPdfUrl, textUrl };
}
