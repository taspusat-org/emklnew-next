/**
 * Client untuk "Print Agent" lokal (`rawprint.exe --serve`) yang jalan di PC
 * user pada 127.0.0.1. Agent inilah jembatan untuk cetak RAW ke printer
 * dot-matrix: browser tidak bisa mengirim RAW / ESC-P ke printer langsung.
 *
 * Agent-nya program Go tersendiri (`text-mode-go`), di luar repo ini. Hasil
 * compile-nya satu `rawprint.exe` mandiri: tidak butuh .NET, tidak butuh
 * runtime apa pun, dan jalan di Windows 7 sampai 11.
 *
 * Daftar printer diambil lewat service printer yang sama dengan tombol Print
 * biasa (getPrintersFn). File ini khusus untuk AKSI cetak RAW .txt-nya.
 *
 *   POST /print?printer=<nama>&widthMm=215.9&heightMm=139.7  (body = isi .txt mentah)
 */

const AGENT_BASE = 'http://127.0.0.1:17777';

// ============================================================================
// TOGGLE MODE CETAK TEXT (khusus developer)
// ----------------------------------------------------------------------------
// Ganti nilai PRINT_TEXT_MODE ini untuk memindah target tombol "Print Text":
//
//   'agent'    -> kirim .txt RAW ke Print Agent (localhost:17777) lalu dicetak
//                 langsung ke printer dot-matrix (perilaku produksi).
//   'download' -> JANGAN kirim ke printer, cukup download file .txt HASIL
//                 CONVERTER (tanpa kode escape) supaya isi teks bisa dicek
//                 dulu (perilaku debug).
//   'original' -> download file .txt MURNI keluaran export Text Stimulsoft,
//                 TANPA converter sama sekali: border Unicode, baris kosong,
//                 penanda @B/@I/@U, dan tinggi tabel apa adanya. Nama filenya
//                 diberi akhiran "_original" supaya bisa disandingkan dengan
//                 hasil mode 'download' untuk melihat apa yang dikerjakan
//                 converter.
//
// Cukup ubah satu baris di bawah ini, tidak perlu ubah file lain.
// ============================================================================
export type PrintTextMode = 'agent' | 'download' | 'original';
// `as` (bukan anotasi tipe) supaya TypeScript tetap melihat tipenya sebagai
// PrintTextMode penuh. Dengan anotasi, const yang diisi literal dipersempit ke
// 'agent' saja dan setiap perbandingan `=== 'download'` di file lain jadi error
// "no overlap" — padahal justru baris inilah yang memang diganti-ganti.
export const PRINT_TEXT_MODE = 'agent' as PrintTextMode;

// ============================================================================
// BARIS KOSONG DI VARIAN 'original' (khusus developer)
// ----------------------------------------------------------------------------
// StiTxtExportSettings bawaan pabrik lahir dengan killSpaceLines = true dan
// killSpaceGraphLines = true, jadi SEMUA baris yang isinya cuma spasi dibuang
// dari hasil export. Efeknya: ruang kosong yang sengaja disediakan di MRT —
// mis. komponen Terbilang yang dikunci 2 baris lewat GrowToHeight +
// MaxNumberOfLines — ikut lenyap kalau datanya cuma mengisi 1 baris, sehingga
// Total/Terbilang/TTD naik sebaris dan meleset dari form pra-cetak.
//
// Flag ini menentukan apakah perilaku itu dipakai untuk varian 'original':
//
//   true  -> biarkan bawaan pabrik (baris kosong DIBUANG). Pakai kalau yang
//            mau dilihat memang keluaran Stimulsoft apa adanya.
//   false -> baris kosong DIPERTAHANKAN, sama seperti jalur text-mode. Pakai
//            kalau mau membandingkan 'original' dengan hasil converter tanpa
//            perbedaan baris kosong ikut mengaburkan bandingannya.
//
// Cuma berpengaruh saat PRINT_TEXT_ORIGINAL_SETTINGS = 'stimulsoft'; di
// 'textmode' setelan export-nya memang sudah killSpaceLines = false.
// ============================================================================
export const PRINT_TEXT_ORIGINAL_KILL_SPACE_LINES: boolean = false;

// ============================================================================
// PEMILIH VARIAN DI DIALOG PRINT TEXT (khusus developer)
// ----------------------------------------------------------------------------
// Saat PRINT_TEXT_MODE = 'agent', dialog Print Text bisa menampilkan pemilih
// varian isi yang dikirim ke printer — jadi perbedaan converter vs bawaan
// Stimulsoft bisa dibandingkan langsung di kertas, bukan cuma di layar:
//
//   'text'     -> hasil converter + kode ESC/P (perilaku produksi).
//   'original' -> .txt murni Stimulsoft apa adanya, tanpa converter dan tanpa
//                 ESC/P sama sekali (page length & pitch ikut setelan printer).
//
//   false -> pemilih DISEMBUNYIKAN dan dialog selalu mengirim varian 'text'.
//            Inilah default: produksi cuma punya satu mode, yaitu text mode.
//   true  -> pemilih muncul di dialog. Khusus masa development.
//
// Flag ini juga yang menentukan apakah varian 'original' ikut dibuat saat
// laporan dirender (lihat PRINT_TEXT_ORIGINAL_NEEDED), jadi kalau false
// produksi tidak membayar apa pun untuk mode develop ini.
// ============================================================================
export const PRINT_TEXT_DIALOG_MODES_ENABLED: boolean = false;

/** Varian isi .txt yang bisa dipilih di dialog Print Text. */
export type PrintTextVariant = 'text' | 'original';

// ============================================================================
// SETELAN EXPORT UNTUK VARIAN 'original' (khusus developer)
// ----------------------------------------------------------------------------
// "Original" selalu berarti TANPA converter. Yang masih bisa dipilih: setelan
// StiTxtExportSettings-nya mau bawaan pabrik atau mau sama dengan text-mode.
//
//   'stimulsoft' -> StiTxtExportSettings apa adanya (zoomX = 1 alias
//                   ~10.31 CPI). Benar-benar keluaran pabrik Stimulsoft;
//                   bedanya dengan text-mode mencakup setelan export DAN
//                   converter. Khusus baris kosong, buang/tidaknya ditentukan
//                   PRINT_TEXT_ORIGINAL_KILL_SPACE_LINES di atas.
//   'textmode'   -> setelan export SAMA dengan text-mode (killSpaceLines =
//                   false + zoomX mengikuti CPI), yang dilewati hanya
//                   converter-nya. Pakai ini kalau yang mau dilihat persis
//                   "apa yang dikerjakan converter" tanpa variabel lain.
// ============================================================================
export type PrintTextOriginalSettings = 'stimulsoft' | 'textmode';
export const PRINT_TEXT_ORIGINAL_SETTINGS =
  'stimulsoft' as PrintTextOriginalSettings;

/**
 * Apakah varian .txt 'original' perlu ikut dibuat saat laporan dirender.
 * Kalau false, buildReportTextUrls sama sekali tidak melakukan export kedua
 * maupun membuat blob URL tambahan.
 */
export const PRINT_TEXT_ORIGINAL_NEEDED: boolean =
  PRINT_TEXT_MODE === 'original' || PRINT_TEXT_DIALOG_MODES_ENABLED;

// ============================================================================
// GAYA HURUF CETAK TEXT-MODE — PENANDA DI TEMPLATE .mrt (khusus developer)
// ----------------------------------------------------------------------------
// Bold/italic/underline SEPENUHNYA ditentukan dari template text-mode, ditulis
// sebagai teks biasa di isi komponen Text:
//
//   @B -> bold      @I -> italic      @U -> underline
//
// Contoh: "@B{data.nobukti}", "@UNAMA PERKIRAAN", gabungan "@B@U{data.total}".
// Huruf besar/kecil bebas, letaknya di depan atau di belakang isi sama saja.
// Gaya berlaku untuk SATU field tempat penanda ditulis — batasnya pemisah
// kolom '|' atau jarak >= 2 spasi — jadi @B di judul tidak menular ke field
// lain yang kebetulan sebaris.
//
// Kenapa lewat penanda: bold & italic yang diatur di properti Font MRT TIDAK
// terbawa ke export Text. StiTxtExportSettings memang tidak punya jalur untuk
// atribut font, keluarannya teks polos. Penanda ini cuma ada di template TEXT
// yang tidak pernah ditampilkan di viewer, jadi laporan grafis tetap bersih.
//
// Converter membuang penandanya lalu mengembalikan lebar yang tadi dipakainya
// ke jarak antar-field, sehingga teks mendarat di kolom yang sama persis
// seperti kalau penanda tidak pernah ditulis.
//
//   true  -> penanda dibaca & dibuang dari hasil cetak.
//   false -> penanda dibiarkan apa adanya (akan tercetak sebagai "@B").
//
// Kode ESC/P hanya ditempel saat PRINT_TEXT_MODE = 'agent'. Di mode 'download'
// penandanya tetap dibuang (kolom tetap lurus) tapi tanpa kode escape, supaya
// isi .txt yang diunduh enak dibaca. Varian 'original' tidak lewat converter
// sama sekali, jadi penandanya tetap terlihat sebagai teks "@B" apa adanya —
// memang itu gunanya, untuk melihat keluaran mentah Stimulsoft.
// ============================================================================
export const PRINT_TEXT_MARKERS_ENABLED = true;

// ============================================================================
// DETEKSI JENIS PRINTER — dot-matrix vs laser/inkjet
// ----------------------------------------------------------------------------
// Agent bisa memberitahu jenis tiap printer, supaya dialog cetak cuma
// menawarkan yang cocok dengan modenya: text mode mengirim RAW ESC/P yang cuma
// dimengerti printer jarum, sedangkan mode grafis merender raster yang di
// printer jarum baru selesai setelah bermenit-menit.
//
// Jenisnya ditebak dari kapabilitas DRIVER (DeviceCapabilities), bukan dari
// hardware-nya langsung — cara kerjanya dijelaskan di text-mode-go/detect.go.
// Yang perlu diketahui di sisi web cuma tiga nilai balikannya:
//
//   'impact'  -> dot-matrix / jarum. Inilah yang boleh dipakai text mode.
//   'page'    -> laser & inkjet. Ini untuk mode grafis.
//   'unknown' -> tidak bisa dipastikan (printer virtual seperti Print to PDF /
//                XPS: driver-nya tidak melaporkan kapabilitas apa pun).
//
// 'unknown' sengaja TIDAK dipaksa masuk salah satu kubu — pemanggilnya yang
// memutuskan, dan dua dialog memutuskannya berbeda. Lihat komentar masing-
// masing di CustomPrintText.tsx (ketat) dan CustomPrint.tsx (longgar).
// ============================================================================
export type PrinterType = 'impact' | 'page' | 'unknown';

// ============================================================================
// TAMPILKAN SEMUA PRINTER ATAU DISARING MENURUT MODE (khusus developer)
// ----------------------------------------------------------------------------
// Deteksi jenis printer di atas dipakai untuk menyaring isi dropdown supaya
// tiap dialog cuma menawarkan printer yang cocok. Flag ini yang menentukan
// penyaringan itu dipakai atau tidak:
//
//   true  -> DEFAULT. Kedua dialog menampilkan SEMUA printer apa adanya,
//            tanpa disaring. User yang memutuskan sendiri mana yang dipakai.
//            Dipilih jadi default karena salah-sembunyi jauh lebih merepotkan
//            daripada salah-tampil: printer yang tidak muncul bikin user tidak
//            bisa mencetak sama sekali tanpa tahu sebabnya, sedangkan printer
//            yang salah pilih paling banter bikin satu cetakan gagal.
//
//   false -> tiap dialog menyaring sesuai modenya:
//              Text Mode  -> HANYA printer dot-matrix (impact). Isi .txt penuh
//                            kode ESC/P; di laser/inkjet yang keluar halaman
//                            berisi karakter sampah.
//              Grafis     -> printer dot-matrix DIBUANG. Bukan karena tidak
//                            bisa, tapi karena merender raster di printer
//                            jarum makan waktu bermenit-menit per halaman.
//
// Cukup ubah satu baris di bawah ini; kedua dialog ikut.
// ============================================================================
export const SHOW_ALL_PRINTERS: boolean = true;

export interface PrinterKind {
  name: string;
  type: PrinterType;
  confidence: 'high' | 'medium' | 'low';
  /** Sinyal yang dipakai agent, mis. ["tractor","fanfold_us"]. Untuk debug. */
  signals: string[];
}

export interface FetchPrintersOptions {
  /**
   * Saring menurut jenis. Boleh diisi lebih dari satu, mis.
   * ['page', 'unknown'] untuk "semua yang bukan printer jarum".
   * Kalau dikosongkan, agent membalas semua printer apa adanya.
   */
  type?: PrinterType | PrinterType[];
  timeoutMs?: number;
}

/**
 * Ambil daftar printer yang terpasang di PC client, langsung dari rawprint
 * agent (GET /printers). Timeout pendek supaya kalau agent tidak aktif, UI
 * tidak menggantung.
 *
 * Agent versi lama tidak mengenal parameter `type` dan akan mengabaikannya —
 * balasannya jadi daftar lengkap tanpa disaring. Itu memang perilaku yang
 * diinginkan: lebih baik menampilkan semua printer daripada daftar kosong
 * gara-gara .exe di PC user belum sempat diperbarui.
 */
export async function fetchPrinters(
  opts: FetchPrintersOptions = {}
): Promise<string[]> {
  const { type, timeoutMs = 4000 } = opts;
  const types = type ? (Array.isArray(type) ? type : [type]) : [];
  const q = types.length ? `?type=${encodeURIComponent(types.join(','))}` : '';

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(`${AGENT_BASE}/printers${q}`, {
      method: 'GET',
      signal: controller.signal
    });
    if (!res.ok) throw new Error(`Gagal ambil printer (${res.status})`);
    const data = await res.json();
    return Array.isArray(data) ? (data as string[]) : [];
  } finally {
    clearTimeout(timer);
  }
}

/**
 * Daftar printer LENGKAP beserta jenis hasil deteksi (GET /printers?detail=1).
 * Dipakai dialog cetak grafis, yang daftar printernya datang dari service PDF
 * di :3004 dan cuma butuh agent untuk tahu mana yang harus dibuang.
 */
export async function fetchPrinterKinds(
  timeoutMs = 4000
): Promise<PrinterKind[]> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(`${AGENT_BASE}/printers?detail=1`, {
      method: 'GET',
      signal: controller.signal
    });
    if (!res.ok) throw new Error(`Gagal ambil printer (${res.status})`);
    const data = await res.json();
    if (!Array.isArray(data)) return [];
    // Agent versi lama membalas array of string. Jangan sampai dianggap
    // "semua printer jenisnya undefined" — lebih baik kembalikan kosong,
    // yang oleh pemanggilnya diperlakukan sebagai "tidak tahu, jangan saring".
    return data.every((d) => d && typeof d === 'object' && 'type' in d)
      ? (data as PrinterKind[])
      : [];
  } finally {
    clearTimeout(timer);
  }
}

/**
 * Samakan bentuk nama printer sebelum dibandingkan antar-sumber.
 *
 * Perlu karena nama yang sama bisa datang dalam dua ejaan: agent memberi
 * "\\\\192.168.3.19\\Epson LQ-2180 ESC/P 2" (UNC lengkap) sedangkan service
 * printer di :3004 kadang memberi "192.168.3.19\\Epson LQ-2180 ESC/P 2" tanpa
 * dua backslash di depan — lihat formatPrinterName di print.api.ts yang
 * menambalnya dari arah sebaliknya.
 */
export function normalizePrinterName(name: string): string {
  return name
    .trim()
    .toLowerCase()
    .replace(/^\\+/, '') // buang "\\" di depan UNC
    .replace(/\\+/g, '\\'); // rapatkan backslash berlebih di tengah
}

/**
 * Buang printer dot-matrix dari daftar printer mode grafis.
 *
 * SENGAJA fail-open: kalau agent mati, belum diperbarui, atau tidak mengenali
 * satu printer pun, daftarnya dikembalikan apa adanya. Dialog cetak PDF dipakai
 * puluhan halaman report lain yang sama sekali tidak berurusan dengan
 * dot-matrix — dia tidak boleh berubah jadi bergantung ke rawprint.exe.
 *
 * Yang dibuang cuma yang POSITIF terdeteksi 'impact'. 'unknown' dibiarkan
 * lewat: salah-tampil di sini paling banter bikin satu percobaan cetak gagal,
 * sedangkan salah-sembunyi bikin user tidak bisa mencetak sama sekali tanpa
 * tahu sebabnya.
 */
export function excludeImpactPrinters<T extends { name: string }>(
  printers: T[],
  kinds: PrinterKind[]
): T[] {
  if (kinds.length === 0) return printers;

  const impact = new Set(
    kinds
      .filter((k) => k.type === 'impact')
      .map((k) => normalizePrinterName(k.name))
  );
  if (impact.size === 0) return printers;

  return printers.filter((p) => !impact.has(normalizePrinterName(p.name)));
}

export interface SendRawPrintOptions {
  /** Nama printer persis seperti di daftar printer. */
  printer: string;
  /** Isi .txt yang akan dicetak (byte mentah, ESC/P aman). */
  data: Blob;
  /**
   * Ukuran kertas laporan dalam mm (ukuran halaman MRT) -- aturannya sama
   * dengan cetak grafis (agent 2.3.7+):
   *   dot-matrix   -> DIPAKSA jadi panjang halaman (heightMm, 139,7 mm = 33
   *                   baris) dan margin kanan (widthMm).
   *   laser/inkjet -> DIABAIKAN; teks digambar di kertas default printer.
   */
  widthMm?: number;
  heightMm?: number;
}

/**
 * Kirim .txt ke agent untuk dicetak RAW ke printer terpilih.
 * Mengembalikan pesan status dari agent, atau throw kalau gagal.
 */
export async function sendRawPrint(opts: SendRawPrintOptions): Promise<string> {
  const { printer, data, widthMm, heightMm } = opts;

  let q = `printer=${encodeURIComponent(printer)}`;
  if (widthMm != null && heightMm != null) {
    q += `&widthMm=${widthMm}&heightMm=${heightMm}`;
  }

  const res = await fetch(`${AGENT_BASE}/print?${q}`, {
    method: 'POST',
    body: data
  });

  const text = await res.text();
  if (!res.ok) throw new Error(text || `Print gagal (${res.status})`);
  return text;
}

/**
 * Trigger download .txt di browser (dipakai saat PRINT_TEXT_MODE 'download'
 * maupun 'original'). Berguna untuk mengecek isi teks tanpa harus mencetak ke
 * printer / menjalankan Print Agent.
 */
export function downloadTextBlob(blob: Blob, filename = 'laporan.txt'): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename.endsWith('.txt') ? filename : `${filename}.txt`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  // Beri jeda sebelum revoke supaya download sempat mulai.
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

/**
 * Pemasang Print Agent untuk operator. Dipakai tautan INSTALL PRINTER di
 * alert "printer belum ada" — berlaku untuk cetak grafis maupun text mode,
 * karena program yang kurang itu-itu juga.
 */
export const PRINT_AGENT_INSTALLER_URL =
  'https://web.transporindo.com/programprinter/Transporindo%20Printer.exe';

/**
 * Unduh pemasang Print Agent.
 *
 * Atribut `download` diabaikan lintas-origin, tapi server mengirim
 * `Content-Type: application/x-msdownload` sehingga browser tetap mengunduh
 * dan halaman yang sedang dibuka tidak ikut berpindah.
 */
export function downloadPrintAgentInstaller(): void {
  const a = document.createElement('a');
  a.href = PRINT_AGENT_INSTALLER_URL;
  a.download = 'Transporindo Printer.exe';
  a.rel = 'noopener noreferrer';
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
}
