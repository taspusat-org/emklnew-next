'use client';

/**
 * Dialog cetak TEXT-MODE (dot-matrix).
 *
 * Bedanya dengan CustomPrint (PDF): yang dikirim ke printer BUKAN PDF hasil
 * render, melainkan file .txt mentah berisi ESC/P — jadi printer mencetak
 * karakter langsung (draft/LQ) tanpa raster grafis. Browser tidak bisa
 * mengirim RAW ke printer, jadi perantaranya "Print Agent" lokal — program Go
 * `rawprint.exe --serve` di 127.0.0.1:17777 (sumbernya `text-mode-go`, di luar
 * repo ini; client-nya di lib/apis/printAgent.ts).
 *
 * Daftar printer diambil dari agent itu sendiri (GET /printers), bukan dari
 * service printer PDF di :3004, supaya nama printer yang dipakai persis sama
 * dengan yang nanti dituju POST /print.
 *
 * Yang ditampilkan HANYA printer dot-matrix. Agent yang menentukannya, dengan
 * menanyai kapabilitas driver tiap printer — traktor sprocket, kertas continuous
 * form, resolusi berpola pitch jarum (rincian lengkapnya di
 * text-mode-go/detect.go). Printer laser/inkjet disembunyikan karena isi .txt di
 * sini penuh kode ESC/P: kalau dikirim ke sana yang keluar halaman berisi
 * karakter sampah. Kalau agent-nya versi lama dan belum mengenal deteksi jenis,
 * daftarnya TIDAK disaring sama sekali — dropdown lengkap seperti perilaku lama
 * jauh lebih baik daripada dropdown kosong.
 *
 * Kalau agent-nya TIDAK terpasang sama sekali, dialog ini langsung menutup diri
 * dan memunculkan alert "Program Cetakan Text belum terinstall...". Sengaja
 * tidak ditahan sebagai pesan merah di dalam dialog: user tidak punya apa pun
 * untuk dipilih di situ (daftar printernya kosong), jadi menahannya cuma bikin
 * bingung. Error yang MASIH bisa ditindaklanjuti — mis. nama printer ditolak
 * agent — tetap ditampilkan di dalam dialog.
 *
 * Ukuran kertas SENGAJA tidak ditanyakan di sini. Page length sudah ditulis di
 * dalam .txt-nya sendiri oleh buildReportTextUrl (ESC @ / ESC 2 / ESC C
 * sebanyak TEXT_MODE_DEFAULTS.linesPerPage baris), begitu pula pitch tiap
 * halaman (escape code 10/12/15 CPI). Kalau height/width ikut dikirim ke agent,
 * agent menempelkan ESC C + ESC Q lagi di depan dan justru menimpa setelan yang
 * sudah benar.
 *
 * ---------------------------------------------------------------------------
 * File ini juga rumah SELURUH konfigurasi text-mode (TEXT_MODE_DEFAULTS) dan
 * pipeline pembuat .txt-nya (buildReportTextUrls). Grid/modul tidak menyimpan
 * konstanta apa pun sendiri — cukup panggil buildReportTextUrls() dan kirim
 * parameter kalau memang beda dari default. Padanannya CustomPrint untuk
 * cetakan grafis.
 * ---------------------------------------------------------------------------
 *
 * MASA DEVELOP — dialog ini bisa menampilkan pemilih varian isi .txt:
 * "Text Mode" (hasil converter, perilaku produksi) vs "Original" (keluaran
 * export Text Stimulsoft apa adanya). Pemilihnya DISEMBUNYIKAN selama
 * PRINT_TEXT_DIALOG_MODES_ENABLED di printAgent.ts masih false — default
 * produksi tetap satu mode saja, yaitu text mode.
 */

import React, { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { FaPrint, FaTimes } from 'react-icons/fa';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import useDisableBodyScroll from '@/lib/hooks/useDisableBodyScroll';
import {
  fetchPrinters,
  fetchPrinterKinds,
  sendRawPrint,
  PRINT_TEXT_MODE,
  PRINT_TEXT_MARKERS_ENABLED,
  PRINT_TEXT_DIALOG_MODES_ENABLED,
  PRINT_TEXT_ORIGINAL_NEEDED,
  PRINT_TEXT_ORIGINAL_SETTINGS,
  PRINT_TEXT_ORIGINAL_KILL_SPACE_LINES,
  SHOW_ALL_PRINTERS,
  type PrinterKind,
  type PrintTextVariant
} from '@/lib/apis/printAgent';
import {
  convertReportText,
  cpiToZoomX,
  interleaveCpiPages
} from '@/lib/utils/mrt-converter';

// ============================================================================
// KONFIGURASI CETAK TEXT-MODE — SEMUA DI SINI, TIDAK DI GRID
// ----------------------------------------------------------------------------
// Modul (grid) cukup memanggil buildReportTextUrl() dan mengirim parameter HANYA
// kalau memang beda dari default. Jadi menambah text-mode di modul baru tidak
// perlu menyalin konstanta apa pun.
// ============================================================================

export interface TextModeOptions {
  /**
   * Baris per halaman -> page length ESC C.
   * Default 33 = kertas 5.5 inch @ 6 lpi (standar continuous form dot-matrix).
   * Sesuaikan kalau tinggi kertas atau line-spacing printer berbeda.
   */
  linesPerPage?: number;

  /**
   * Tinggi blok tabel per halaman dalam baris: [isi tabel, kotak TTD].
   * Export Text Stimulsoft membulatkan posisi mm ke baris karakter, jadi begitu
   * ada sel yang ter-wrap tinggi blok ikut molor 1 baris — bikin
   * Total/Terbilang/TTD turun sebaris dan meleset dari form pra-cetak. Angka ini
   * menguncinya supaya semua halaman sama persis.
   */
  tableBodyRows?: number[];

  /**
   * Pitch printer untuk SELURUH halaman. Nilai yang dikenal: 10, 12, 15,
   * 17 (condensed ~17.14), 20 — lihat CPI_MODES di mrt-converter.
   * 15 CPI hanya jalan di printer 24-pin (ESC/P 2); untuk 9-pin seperti LX-310
   * pakai 17 sebagai gantinya.
   *
   * Default 12 (elite): di sinilah judul kolom muat satu baris. Komponen
   * "NAMA PERKIRAAN" lebarnya 39mm = 15 karakter di 10 CPI, sedangkan isinya
   * dengan penanda ("@BNAMA PERKIRAAN") 16 karakter sehingga ter-wrap; di
   * 12 CPI komponen yang sama muat 18 karakter.
   */
  cpi?: number;

  /**
   * true  -> zoomX export disetel mengikuti CPI (0.097 x CPI; di 12 CPI =
   *          1.164). Grid karakter hasil export dibuat serapat pitch printer,
   *          jadi ~101 kolom di kertas 8.5". Isi .txt terlihat "melebar", TAPI
   *          lebar hasil CETAK tetap 8.5" persis seperti desain MRT karena tiap
   *          karakter ikut menyempit.
   *
   * false -> zoomX dibiarkan default (1, setara ~10.31 CPI, ~87 kolom). Isi
   *          .txt persis apa adanya seperti keluaran Stimulsoft, tapi tetap
   *          dicetak di CPI di atas sehingga hasil cetaknya menyempit.
   *
   * zoomY sengaja TIDAK pernah disentuh supaya grid baris — dan karena itu
   * linesPerPage + tableBodyRows — tidak ikut bergeser.
   */
  useZoomX?: boolean;

  /**
   * Pertahankan baris kosong DI DALAM tabel (spasi sisa pengisi tinggi tabel
   * dari export killSpaceLines=false) supaya Total/Terbilang/TTD sejajar dengan
   * form pra-cetak. Ruang kosong di LUAR tabel tetap dirapatkan.
   *
   * Ruang kosong yang HARUS bertahan di luar tabel disediakan lewat penanda @K
   * di template, bukan lewat opsi ini — lihat mrt-converter.js.
   */
  preserveTableBlanks?: boolean;
}

export const TEXT_MODE_DEFAULTS: Required<TextModeOptions> = {
  linesPerPage: 33,
  tableBodyRows: [6, 3],
  cpi: 12,
  useZoomX: true,
  preserveTableBlanks: true
};

/**
 * Hasil exportDocumentAsync(Text) bisa datang sebagai string, Uint8Array,
 * ArrayBuffer, atau object mirip-array — normalkan jadi string UTF-8.
 */
const decodeExportedText = (txtData: any): string => {
  if (typeof txtData === 'string') return txtData;
  if (txtData instanceof Uint8Array) {
    return new TextDecoder('utf-8').decode(txtData);
  }
  if (txtData instanceof ArrayBuffer) {
    return new TextDecoder('utf-8').decode(new Uint8Array(txtData));
  }
  if (txtData?.buffer instanceof ArrayBuffer) {
    return new TextDecoder('utf-8').decode(new Uint8Array(txtData.buffer));
  }
  if (txtData != null) {
    const vals = Object.values(txtData) as number[];
    if (vals.length > 0) {
      return new TextDecoder('utf-8').decode(new Uint8Array(vals));
    }
  }
  return '';
};

/** Blob URL .txt per varian isi. */
export interface ReportTextUrls {
  /** Hasil converter — varian yang dipakai produksi ("text mode"). */
  text: string;
  /**
   * Keluaran export Text Stimulsoft apa adanya, TANPA converter. null kalau
   * varian ini memang tidak diminta (PRINT_TEXT_ORIGINAL_NEEDED = false).
   */
  original: string | null;
}

/**
 * String -> Blob BYTE-PER-BYTE. Sengaja BUKAN lewat `new Blob([string])`.
 *
 * `new Blob([str])` SELALU meng-encode string-nya sebagai UTF-8 — parameter
 * `type` cuma label MIME, tidak mengubah encoding. Untuk .txt biasa itu tidak
 * masalah, tapi isi ini dikirim RAW ke printer jarum: yang keluar dari printer
 * adalah byte-nya, apa adanya.
 *
 * Akibatnya, tiap karakter di atas U+007F berubah jadi DUA byte atau lebih.
 * Satu karakter aksen atau satu garis kotak sisa dari export Stimulsoft
 * (U+2500-an — tiga byte di UTF-8) sudah cukup untuk MENGGESER seluruh kolom
 * sesudahnya. Di kertas pra-cetak, kolom yang meleset = laporan tidak terbaca.
 *
 * Di sini tiap karakter jadi TEPAT SATU byte, jadi jarak antar-kolom yang sudah
 * dihitung converter sampai ke printer utuh. Karakter di atas 0xFF — yang
 * memang tidak punya padanan byte tunggal — diganti '?' , bukan dibuang dan
 * bukan di-encode: satu karakter tetap satu byte, kolom tetap lurus, dan
 * sisanya kelihatan di kertas sehingga ketahuan kalau converter meloloskan
 * sesuatu yang seharusnya sudah dibersihkan.
 *
 * Kode ESC/P sendiri aman di jalur mana pun (semuanya < 0x80), termasuk
 * argumen `ESC C n` yang dijaga <= 127 di mrt-converter.
 */
const asTextBlobUrl = (content: string): string => {
  const bytes = new Uint8Array(content.length);
  for (let i = 0; i < content.length; i++) {
    const code = content.charCodeAt(i);
    bytes[i] = code > 0xff ? 0x3f : code; // 0x3f = '?'
  }
  return URL.createObjectURL(new Blob([bytes], { type: 'text/plain' }));
};

/** Ukuran kertas laporan dalam mm (ukuran halaman MRT). */
export interface TextPaperSize {
  widthMm: number;
  heightMm: number;
}

/**
 * Ukuran halaman MRT dari report Stimulsoft, dalam mm.
 *
 * Dipakai Print Agent saat printer tujuan laser/inkjet: printer jenis itu tidak
 * mengerti ESC/P, jadi agent menggambar ulang teksnya di atas kertas seukuran
 * ini. Printer dot-matrix tidak memakainya (tetap RAW).
 *
 * pageWidth/pageHeight tersimpan dalam satuan report (default Centimeters);
 * unit.convertToHInches() milik Stimulsoft sendiri mengubahnya ke 1/100 inch.
 */
export function getReportPaperSize(report: any): TextPaperSize | null {
  try {
    const page =
      report?.pages?.getByIndex?.(0) ?? report?.pages?.list?.[0] ?? null;
    const unit = page?.unit;
    if (!page || !unit?.convertToHInches) return null;
    // 1/100 inch -> mm, dibulatkan 0,1 mm.
    const toMm = (v: number) =>
      Math.round(unit.convertToHInches(v) * 2.54) / 10;
    const widthMm = toMm(page.pageWidth);
    const heightMm = toMm(page.pageHeight);
    return widthMm > 0 && heightMm > 0 ? { widthMm, heightMm } : null;
  } catch {
    return null;
  }
}

/**
 * Ukuran kertas disimpan BERSAMA URL teksnya, supaya dialog cetak bisa
 * mengambilnya tanpa modul (grid/halaman report) perlu mengoper apa pun: modul
 * mana pun yang memakai buildReportTextUrls otomatis ikut. Disimpan per URL
 * supaya ukuran laporan lama tidak terbawa ke laporan lain.
 */
const TEXT_PAPER_KEY = 'reportTextPaper';

const rememberTextPaper = (textUrl: string, paper: TextPaperSize | null) => {
  try {
    if (paper) {
      sessionStorage.setItem(
        TEXT_PAPER_KEY,
        JSON.stringify({ url: textUrl, ...paper })
      );
    } else {
      sessionStorage.removeItem(TEXT_PAPER_KEY);
    }
  } catch {
    // sessionStorage tidak tersedia -> cetak tetap jalan tanpa ukuran kertas.
  }
};

const recallTextPaper = (textUrl: string): TextPaperSize | null => {
  try {
    const v = JSON.parse(sessionStorage.getItem(TEXT_PAPER_KEY) || 'null');
    if (v && v.url === textUrl && v.widthMm > 0 && v.heightMm > 0) {
      return { widthMm: v.widthMm, heightMm: v.heightMm };
    }
  } catch {
    // isi rusak / tidak tersedia -> anggap tidak ada
  }
  return null;
};

/**
 * Blob .txt biasa (UTF-8) — untuk isi yang DIBACA manusia, bukan dikirim ke
 * printer. Dipakai varian 'original', yang justru gunanya memperlihatkan
 * keluaran mentah Stimulsoft apa adanya termasuk border Unicode-nya.
 */
const asReadableBlobUrl = (content: string): string =>
  URL.createObjectURL(
    new Blob([content], { type: 'text/plain;charset=utf-8' })
  );

/**
 * Ubah report Stimulsoft yang SUDAH ter-render jadi Blob URL .txt siap kirim ke
 * Print Agent. Inilah satu-satunya pintu masuk untuk modul mana pun.
 *
 *   const urls = await buildReportTextUrls(mergedText, Stimulsoft);
 *   sessionStorage.setItem('reportTextUrl', urls.text);
 *   if (urls.original) sessionStorage.setItem('reportTextOriginalUrl', urls.original);
 *
 * Varian 'original' hanya dibuat saat mode develop memintanya (lihat
 * PRINT_TEXT_ORIGINAL_NEEDED di printAgent.ts); di setelan produksi fungsi ini
 * mengerjakan persis sama banyaknya seperti sebelum mode itu ada.
 *
 * @param report     hasil render template TEXT (mis. LaporanHutangTEXT.mrt)
 * @param Stimulsoft namespace Stimulsoft hasil dynamic import di pemanggil
 * @param options    hanya diisi kalau modulnya beda dari TEXT_MODE_DEFAULTS
 */
export async function buildReportTextUrls(
  report: any,
  Stimulsoft: any,
  options: TextModeOptions = {}
): Promise<ReportTextUrls> {
  const { linesPerPage, tableBodyRows, cpi, useZoomX, preserveTableBlanks } = {
    ...TEXT_MODE_DEFAULTS,
    ...options
  };

  /** Satu kali export Text dengan setelan yang diberikan. */
  const exportText = (settings: any) =>
    new Promise<string>((resolve, reject) => {
      try {
        report.exportDocumentAsync(
          (txtData: any) => {
            try {
              resolve(decodeExportedText(txtData));
            } catch (e) {
              reject(e);
            }
          },
          Stimulsoft.Report.StiExportFormat.Text,
          null,
          settings
        );
      } catch (e) {
        reject(e);
      }
    });

  // zoomX = SATU-SATUNYA setting yang berbeda antar CPI. Dia menentukan lebar
  // sel karakter (9.7/zoomX, satuan 1/100 inch), jadi yang berubah cuma jumlah
  // kolom karakter — posisi mm di MRT tetap, template tidak perlu diduplikat.
  //
  // killSpaceLines default Stimulsoft = true, yang membuang baris kosong
  // sehingga jarak vertikal sisa tiap halaman hilang dan posisi
  // Total/Terbilang/TTD tak lagi sejajar dengan form pra-cetak.
  const settings = new Stimulsoft.Report.Export.StiTxtExportSettings();
  settings.killSpaceLines = false;
  settings.killSpaceGraphLines = false;
  if (useZoomX) settings.zoomX = cpiToZoomX(cpi);

  const raw = await exportText(settings);

  // styleMarkers: penanda @B/@I/@U yang ditulis di template .mrt — satu-satunya
  // sumber bold/italic/underline. Di mode 'download' penandanya tetap DIBUANG
  // ('strip') supaya .txt yang diunduh bersih dan kolomnya tetap lurus; cuma
  // kode escape-nya yang tidak ikut.
  const styleMarkers = !PRINT_TEXT_MARKERS_ENABLED
    ? false
    : PRINT_TEXT_MODE === 'agent'
    ? 'convert'
    : 'strip';

  const text = convertReportText(raw, {
    preserveTableBlanks,
    tableBodyRows,
    styleMarkers
  });

  // Pasang preamble ESC/P (ESC @ / ESC 2 / ESC C page length) di paling depan
  // dan escape code pemilih pitch di tiap halaman. Kode kontrol ini hanya
  // relevan saat cetak ke Print Agent; untuk mode 'download' (cek isi teks)
  // hasilkan teks BERSIH tanpa kode kontrol hexa.
  const content = interleaveCpiPages([{ cpi, text }], {
    escapeCodes: PRINT_TEXT_MODE === 'agent',
    linesPerPage
  });

  // Varian 'original': `raw` apa adanya — tidak lewat convertReportText maupun
  // interleaveCpiPages. Jadi border Unicode, baris kosong, penanda @B/@I/@U,
  // dan tinggi tabel persis seperti yang dikeluarkan Stimulsoft, tanpa satu pun
  // kode ESC/P. PRINT_TEXT_ORIGINAL_SETTINGS menentukan setelan export-nya:
  // 'textmode' = pakai `settings` di atas (satu-satunya beda tinggal
  // converter), 'stimulsoft' = StiTxtExportSettings bawaan pabrik, yang butuh
  // export kedua karena zoomX/killSpaceLines-nya berbeda.
  let original: string | null = null;
  if (PRINT_TEXT_ORIGINAL_NEEDED) {
    let rawOriginal: string;
    if (PRINT_TEXT_ORIGINAL_SETTINGS === 'textmode') {
      rawOriginal = raw;
    } else {
      const factory = new Stimulsoft.Report.Export.StiTxtExportSettings();
      // Bawaan pabrik: killSpaceLines & killSpaceGraphLines = true, jadi baris
      // yang isinya cuma spasi dibuang — termasuk ruang kosong yang memang
      // disediakan di MRT (mis. baris ke-2 Terbilang saat datanya pendek).
      // Flag di printAgent.ts yang menentukan perilaku itu dipertahankan atau
      // dilepas; lihat komentarnya di sana.
      if (!PRINT_TEXT_ORIGINAL_KILL_SPACE_LINES) {
        factory.killSpaceLines = false;
        factory.killSpaceGraphLines = false;
      }
      rawOriginal = await exportText(factory);
    }
    // Varian 'original' gunanya DIBACA di layar, bukan dikirim ke printer:
    // justru border Unicode dan penanda @B/@I mentahnya yang mau dilihat. Jadi
    // di sini UTF-8 memang yang benar — pakai asReadableBlobUrl, bukan yang
    // byte-per-byte.
    original = asReadableBlobUrl(rawOriginal);
  }

  const textUrl = asTextBlobUrl(content);
  rememberTextPaper(textUrl, getReportPaperSize(report));
  return { text: textUrl, original };
}

/**
 * Versi ringkas buildReportTextUrls untuk modul yang cuma butuh varian
 * text-mode dan tidak punya tempat menyimpan varian 'original'.
 */
export async function buildReportTextUrl(
  report: any,
  Stimulsoft: any,
  options: TextModeOptions = {}
): Promise<string> {
  const { text, original } = await buildReportTextUrls(
    report,
    Stimulsoft,
    options
  );
  // Tidak ada yang akan memakai varian 'original' di jalur ini, jadi blob-nya
  // langsung dilepas supaya tidak menggantung di memori tab.
  if (original) URL.revokeObjectURL(original);
  return text;
}

/** Hasil pratinjau cetak text-mode: baris per halaman + setelan yang dipakai. */
export interface ReportTextPages {
  /** Satu entri per halaman form; barisnya MASIH berisi kode ESC/P gaya. */
  pages: string[][];
  /** Setelan final (default + override modul), supaya pratinjau tidak menebak. */
  options: Required<TextModeOptions>;
}

/**
 * Baris cetak per halaman untuk DILIHAT di layar (TextModePreview) — bukan
 * dikirim ke printer.
 *
 * Dirakit lewat jalur yang SAMA dengan buildReportTextUrls: setelan export
 * sama, convertReportText sama, pemisahan halaman memakai form feed hasil
 * konversi itu. Jadi yang terlihat di pratinjau memang yang keluar di kertas —
 * itu seluruh gunanya saat menggeser komponen di designer.
 *
 * Kode ESC/P gaya (@B/@I/@U -> ESC E dst) sengaja dibiarkan di dalam baris:
 * pratinjau yang menggambarnya jadi tebal/miring/garis bawah, dan kolomnya
 * tidak bergeser karena kode itu tidak memakan kolom.
 *
 * Preamble page length & pemilih pitch TIDAK ditempel: keduanya kode kontrol
 * tingkat dokumen yang tidak punya wujud di layar.
 */
export async function buildReportTextPages(
  report: any,
  Stimulsoft: any,
  options: TextModeOptions = {}
): Promise<ReportTextPages> {
  const merged = { ...TEXT_MODE_DEFAULTS, ...options };
  const { tableBodyRows, cpi, useZoomX, preserveTableBlanks } = merged;

  const settings = new Stimulsoft.Report.Export.StiTxtExportSettings();
  settings.killSpaceLines = false;
  settings.killSpaceGraphLines = false;
  if (useZoomX) settings.zoomX = cpiToZoomX(cpi);

  const raw = await new Promise<string>((resolve, reject) => {
    try {
      report.exportDocumentAsync(
        (txtData: any) => {
          try {
            resolve(decodeExportedText(txtData));
          } catch (e) {
            reject(e);
          }
        },
        Stimulsoft.Report.StiExportFormat.Text,
        null,
        settings
      );
    } catch (e) {
      reject(e);
    }
  });

  const converted = convertReportText(raw, {
    preserveTableBlanks,
    tableBodyRows,
    styleMarkers: PRINT_TEXT_MARKERS_ENABLED ? 'convert' : false
  });

  const pages = converted
    .split('\f')
    .filter((isi) => /\S/.test(isi))
    .map((isi) => {
      const baris = isi.split('\n').map((b) => b.replace(/\r$/, ''));
      // Baris kosong di ujung halaman tidak ada gunanya di layar: form feed
      // sesudahnya yang membawa kertas ke form berikutnya.
      while (baris.length > 0 && !/\S/.test(baris[baris.length - 1])) {
        baris.pop();
      }
      return baris;
    });

  return { pages, options: merged };
}

/** Pesan untuk user awam kalau Print Agent belum terpasang di PC-nya. */
const AGENT_MISSING_MESSAGE =
  'Program Cetakan Text belum terinstall silahkan hubungi Tim IT';

/**
 * Bedakan "agent tidak ada" dari "agent ada tapi menolak".
 *
 * Tidak terjangkau  -> fetch ke 127.0.0.1:17777 gagal di level koneksi
 *                      (TypeError "Failed to fetch") atau kena timeout
 *                      AbortController-nya fetchPrinters. Artinya rawprint.exe
 *                      memang tidak jalan -> dialog ditutup + alert.
 * Ditolak agent     -> agent membalas HTTP 4xx/5xx, mis. nama printer salah.
 *                      Ini tetap ditahan di dialog (pesan merah) supaya printer
 *                      bisa langsung diganti tanpa membuka ulang.
 */
const isAgentUnreachable = (e: any): boolean =>
  e instanceof TypeError ||
  e?.name === 'AbortError' ||
  /failed to fetch|networkerror|load failed|network request failed/i.test(
    String(e?.message ?? '')
  );

interface CustomPrintTextModalProps {
  isOpen: boolean;
  onClose: () => void;
  /** Blob URL berisi .txt hasil konversi (sessionStorage `reportTextUrl`). */
  textUrl: string;
  /**
   * Blob URL .txt murni Stimulsoft (sessionStorage `reportTextOriginalUrl`).
   * Hanya terisi saat mode develop; kalau kosong pemilih varian tidak muncul
   * dan dialog berperilaku persis seperti sebelumnya.
   */
  originalUrl?: string | null;
}

/** Label + keterangan tiap varian di pemilih mode dialog. */
const VARIANT_LABELS: Record<
  PrintTextVariant,
  { label: string; hint: string }
> = {
  text: {
    label: 'Text Mode',
    hint: 'Hasil converter + kode ESC/P (perilaku produksi).'
  },
  original: {
    label: 'Original',
    hint: 'Keluaran export Text Stimulsoft apa adanya — tanpa converter, tanpa ESC/P.'
  }
};

const CustomPrintTextModal: React.FC<CustomPrintTextModalProps> = ({
  isOpen,
  onClose,
  textUrl,
  originalUrl
}) => {
  const [mounted, setMounted] = useState(false);
  const [printers, setPrinters] = useState<string[]>([]);
  // Jumlah printer SEBELUM disaring. Dipakai cuma untuk membedakan dua sebab
  // dropdown-nya kosong: PC ini memang tidak punya printer, atau punya tapi
  // tidak satu pun yang dot-matrix. Dua-duanya bikin daftar kosong, tapi yang
  // harus dilakukan user berbeda.
  const [totalPrinters, setTotalPrinters] = useState(0);
  const [printer, setPrinter] = useState('');
  const [loadingPrinters, setLoadingPrinters] = useState(false);
  const [isPrinting, setIsPrinting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  // Varian isi yang dikirim ke printer. Sengaja TIDAK di-reset tiap dialog
  // dibuka: saat membandingkan dua varian, pilihan terakhir yang dipertahankan
  // lebih enak dipakai. Kalau pemilihnya disembunyikan nilainya tetap 'text'.
  const [variant, setVariant] = useState<PrintTextVariant>('text');

  const innerRef = useRef<HTMLDivElement>(null);

  // Pemilih varian hanya muncul kalau flag develop menyala DAN varian
  // 'original'-nya memang ikut dibuat saat laporan dirender.
  const showVariantPicker =
    PRINT_TEXT_DIALOG_MODES_ENABLED && Boolean(originalUrl);
  const activeVariant: PrintTextVariant = showVariantPicker ? variant : 'text';
  const activeUrl =
    activeVariant === 'original' && originalUrl ? originalUrl : textUrl;

  useEffect(() => setMounted(true), []);

  // Agent tidak terpasang -> dialog ini tidak ada gunanya dibuka. Tutup dulu,
  // baru alert. setTimeout-nya perlu: alert() memblokir thread, kalau dipanggil
  // langsung React belum sempat melepas dialognya dan dialog itu masih terlihat
  // di belakang kotak alert.
  const closeWithAgentAlert = () => {
    onClose();
    setTimeout(() => window.alert(AGENT_MISSING_MESSAGE), 0);
  };

  // Ambil daftar printer tiap kali dialog dibuka — agent bisa saja baru
  // dinyalakan setelah halaman ter-load.
  useEffect(() => {
    if (!isOpen) return;

    let cancelled = false;
    setError(null);
    setLoadingPrinters(true);

    // Yang ditawarkan di sini HANYA printer dot-matrix. Isi .txt-nya penuh kode
    // ESC/P; kalau nyasar ke laser/inkjet yang keluar halaman berisi karakter
    // sampah, bukan laporan. Jadi filternya sengaja ketat — kebalikan dari
    // dialog cetak grafis, yang cuma membuang printer jarum dan meloloskan
    // sisanya (lihat excludeImpactPrinters di printAgent.ts).
    //
    // SHOW_ALL_PRINTERS = true (default) mematikan filter ketat itu: daftar
    // jenis dikosongkan, lalu cabang `kinds.length === 0` di bawah — yang
    // memang sudah ada untuk agent versi lama — mengambil daftar lengkapnya.
    // Jadi tidak ada cabang baru yang perlu ditambahkan.
    (SHOW_ALL_PRINTERS
      ? Promise.resolve([] as PrinterKind[])
      : fetchPrinterKinds()
    )
      .then(async (kinds) => {
        if (cancelled) return;

        // rawprint.exe versi lama belum punya deteksi jenis. Jangan menyaring
        // apa pun di situ: daftar lengkap seperti perilaku sebelumnya jauh
        // lebih baik daripada dropdown kosong gara-gara .exe di PC user belum
        // sempat diperbarui.
        if (kinds.length === 0) {
          const all = await fetchPrinters();
          if (cancelled) return;
          setPrinters(all);
          setTotalPrinters(all.length);
          setPrinter((prev) =>
            prev && all.includes(prev) ? prev : all[0] ?? ''
          );
          return;
        }

        const impact = kinds
          .filter((k) => k.type === 'impact')
          .map((k) => k.name);
        setPrinters(impact);
        setTotalPrinters(kinds.length);
        setPrinter((prev) =>
          prev && impact.includes(prev) ? prev : impact[0] ?? ''
        );
      })
      .catch((e) => {
        if (cancelled) return;
        setPrinters([]);
        setTotalPrinters(0);
        if (isAgentUnreachable(e)) {
          closeWithAgentAlert();
          return;
        }
        setError(e?.message || 'Gagal mengambil daftar printer.');
      })
      .finally(() => {
        if (!cancelled) setLoadingPrinters(false);
      });

    return () => {
      cancelled = true;
    };
    // closeWithAgentAlert cuma memanggil onClose, tidak perlu ikut dependency.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen]);

  useDisableBodyScroll(isOpen);

  const handlePrint = async () => {
    if (!printer) {
      setError('Pilih printer terlebih dahulu.');
      return;
    }
    if (!activeUrl) {
      setError('File teks laporan belum tersedia.');
      return;
    }

    setIsPrinting(true);
    setError(null);

    try {
      const res = await fetch(activeUrl);
      const blob = await res.blob();

      // widthMm/heightMm = ukuran halaman MRT. Agent 2.3.7+ memaksanya jadi
      // panjang halaman di dot-matrix (sama dengan ESC C dari linesPerPage,
      // 139,7 mm = 33 baris) dan mengabaikannya di laser/inkjet.
      //
      // Varian 'original' sengaja TIDAK dikirimi ukuran: gunanya memperlihatkan
      // export Stimulsoft apa adanya dengan setelan bawaan printer.
      const paper =
        activeVariant === 'original' ? null : recallTextPaper(textUrl);
      await sendRawPrint({
        printer,
        data: blob,
        widthMm: paper?.widthMm,
        heightMm: paper?.heightMm
      });

      // Berhasil = tutup dialog. Tidak ada pesan sukses: kertas yang keluar dari
      // printer sudah jadi konfirmasinya sendiri. Kegagalan tetap ditahan di
      // dialog (pesan merah) supaya printer bisa langsung diganti.
      onClose();
    } catch (e: any) {
      // Agent mati di tengah jalan (mis. baru saja di-end task) -> perlakukan
      // sama seperti saat dialog dibuka: tutup + alert, jangan tampilkan
      // "Failed to fetch" yang tidak berarti apa-apa buat user.
      if (isAgentUnreachable(e)) {
        closeWithAgentAlert();
        return;
      }
      setError(e?.message || 'Gagal mengirim ke printer.');
    } finally {
      setIsPrinting(false);
    }
  };

  if (!mounted || !isOpen) return null;

  const portalRoot = document.body;

  const modalContent = (
    <>
      <div
        className="fixed inset-0 z-[2147483640] bg-black/30"
        onClick={!isPrinting ? onClose : undefined}
        aria-hidden="true"
      />

      <div
        className="fixed inset-0 z-[2147483641] flex items-center justify-center p-4"
        role="dialog"
        aria-modal="true"
        aria-labelledby="print-text-dialog-title"
      >
        <div
          ref={innerRef}
          className={cn(
            'relative flex w-full flex-col overflow-hidden rounded-sm border border-blue-500 px-1 py-1 shadow-2xl md:w-[400px] lg:w-[400px]',
            isPrinting && 'cursor-wait'
          )}
          style={{
            background: 'linear-gradient(to bottom, #eff5ff 0%, #e0ecff 10%)'
          }}
          onClick={(e) => e.stopPropagation()}
        >
          <div className="mb-1 mr-3 flex w-full flex-row items-center justify-between">
            <h2
              id="print-text-dialog-title"
              className="ml-4 text-sm font-semibold uppercase tracking-wider text-gray-800"
            >
              Print Text (Dot Matrix)
            </h2>
            <div className="w-fit rounded-sm bg-red-500 p-1">
              <FaTimes
                className="cursor-pointer text-white"
                onClick={!isPrinting ? onClose : undefined}
              />
            </div>
          </div>

          <div className="flex flex-col gap-3 border border-blue-500 border-b-[#dddddd] bg-white px-4 py-4">
            {/* Pemilih varian isi .txt — HANYA masa develop. Disembunyikan
                selama PRINT_TEXT_DIALOG_MODES_ENABLED = false, sehingga
                dialognya kembali persis seperti versi satu-mode. */}
            {showVariantPicker ? (
              <div className="flex flex-col gap-1">
                <label className="text-xs font-semibold uppercase tracking-wider text-gray-700">
                  Mode Cetak
                </label>
                <div
                  className="flex flex-row items-center overflow-hidden rounded-sm border border-slate-400"
                  role="group"
                  aria-label="Mode isi file teks"
                >
                  {(Object.keys(VARIANT_LABELS) as PrintTextVariant[]).map(
                    (v) => (
                      <button
                        key={v}
                        type="button"
                        disabled={isPrinting}
                        aria-pressed={activeVariant === v}
                        onClick={() => setVariant(v)}
                        className={cn(
                          'flex-1 px-2 py-1 text-xs transition-colors disabled:opacity-60',
                          activeVariant === v
                            ? 'bg-slate-600 text-white'
                            : 'bg-white text-slate-600 hover:bg-slate-100'
                        )}
                      >
                        {VARIANT_LABELS[v].label}
                      </button>
                    )
                  )}
                </div>
                <p className="text-[11px] leading-tight text-gray-500">
                  {VARIANT_LABELS[activeVariant].hint}
                </p>
              </div>
            ) : null}

            {/* Printer */}
            <div className="flex flex-col gap-1">
              <label className="text-xs font-semibold uppercase tracking-wider text-gray-700">
                Printer
              </label>
              <select
                className="h-8 rounded-sm border border-gray-300 bg-white px-2 text-sm text-gray-800 focus:border-blue-500 focus:outline-none disabled:bg-gray-100"
                value={printer}
                disabled={
                  loadingPrinters || isPrinting || printers.length === 0
                }
                onChange={(e) => setPrinter(e.target.value)}
              >
                {loadingPrinters ? (
                  <option value="">Memuat printer…</option>
                ) : printers.length === 0 ? (
                  <option value="">
                    {totalPrinters > 0
                      ? '- tidak ada printer dot matrix -'
                      : '- tidak ada printer -'}
                  </option>
                ) : (
                  printers.map((p) => (
                    <option key={p} value={p}>
                      {p}
                    </option>
                  ))
                )}
              </select>

              {/* Daftar kosong PADAHAL PC-nya punya printer = semuanya
                  laser/inkjet. Tanpa keterangan ini user cuma melihat dropdown
                  kosong dan tidak punya petunjuk apa pun harus berbuat apa. */}
              {!loadingPrinters &&
              printers.length === 0 &&
              totalPrinters > 0 ? (
                <p className="text-[11px] leading-tight text-gray-500">
                  Printer yang terpasang di PC ini semuanya laser/inkjet. Cetak
                  text mode butuh printer dot matrix — untuk printer laser,
                  pakai tombol Grafis Mode.
                </p>
              ) : null}
            </div>

            {error ? (
              <p className="text-xs font-medium text-red-600">{error}</p>
            ) : null}

            <div className="mt-1 flex flex-row justify-end gap-2">
              <Button
                type="button"
                variant="outline"
                className="h-8 text-sm"
                disabled={isPrinting}
                onClick={onClose}
              >
                Tutup
              </Button>
              <Button
                type="button"
                className="flex h-8 flex-row items-center gap-2 bg-cyan-500 text-sm text-white hover:bg-cyan-700"
                disabled={isPrinting || !printer}
                onClick={handlePrint}
              >
                <FaPrint />
                {isPrinting ? 'Mencetak…' : 'Print'}
              </Button>
            </div>
          </div>
        </div>
      </div>
    </>
  );

  return createPortal(modalContent, portalRoot);
};

export default CustomPrintTextModal;
