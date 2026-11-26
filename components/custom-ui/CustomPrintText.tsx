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
 * Ukuran kertas tidak ditanyakan di sini: backend mengirimkannya bersama
 * berkas text mode (ukuran halaman template .mrt), dan dialog meneruskannya ke
 * agent. Page length & pitch sendiri sudah jadi kode ESC/P di dalam .txt-nya.
 *
 * ---------------------------------------------------------------------------
 * BYTE CETAKNYA DIRAKIT DI BACKEND. Yang tersisa di file ini: dialog pilih
 * printer, dan buildReportTextPages untuk PRATINJAU di designer — satu-satunya
 * bagian yang memang harus jalan di browser. TEXT_MODE_DEFAULTS di sini cuma
 * cadangan kalau backend belum mengirim setelannya; yang mengikat saat
 * mencetak adalah TEXT_MODE_DEFAULTS milik backend.
 * ---------------------------------------------------------------------------
 */

import React, { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { FaPrint, FaTimes } from 'react-icons/fa';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import useDisableBodyScroll from '@/lib/hooks/useDisableBodyScroll';
import { useAlert } from '@/lib/store/client/useAlert';
import { getPrintModalRoot } from '@/lib/utils/printModalRoot';
import {
  fetchPrinters,
  fetchPrinterKinds,
  sendRawPrint,
  PRINT_TEXT_MARKERS_ENABLED,
  SHOW_ALL_PRINTERS,
  type PrinterKind
} from '@/lib/apis/printAgent';
import {
  convertReportText,
  cpiToZoomX,
  interleaveCpiPages
} from '@/lib/utils/mrt-converter';
import {
  TEXT_MODE_DEFAULTS as TEXT_MODE_BAWAAN,
  pecahHalamanTeks
} from '@/lib/utils/report-text-mode';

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

// Angkanya sendiri ada di lib/utils/report-text-mode.ts — modul tanpa
// dependensi, supaya viewer & hook bisa memakainya tanpa ikut menyeret dialog
// cetak ini beserta mrt-converter ke dalam bundle-nya.
export const TEXT_MODE_DEFAULTS: Required<TextModeOptions> =
  TEXT_MODE_BAWAAN as Required<TextModeOptions>;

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

/** Ukuran kertas laporan dalam mm (ukuran halaman MRT). */
export interface TextPaperSize {
  widthMm: number;
  heightMm: number;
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

  return { pages: pecahHalamanTeks(converted), options: merged };
}

/** Pesan untuk user awam kalau Print Agent belum terpasang di PC-nya. */
const AGENT_MISSING_MESSAGE =
  'Program cetakan text belum ada, silahkan install terlebih dahulu';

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
  /** Blob URL .txt ESC/P yang dirakit backend untuk laporan ini. */
  textUrl: string;
  /**
   * Ukuran halaman template .mrt, dikirim backend bersama berkas text mode.
   * Dot-matrix memakainya sebagai panjang halaman & margin kanan;
   * laser/inkjet menggambar ulang teksnya di kertas seukuran ini. Tanpa ini
   * agent memakai kertas bawaan printer dan cetakan meleset dari form.
   */
  paper?: { widthMm: number; heightMm: number } | null;
}

const CustomPrintTextModal: React.FC<CustomPrintTextModalProps> = ({
  isOpen,
  onClose,
  textUrl,
  paper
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
  const innerRef = useRef<HTMLDivElement>(null);
  const { alert } = useAlert();

  useEffect(() => setMounted(true), []);

  // Agent tidak terpasang -> dialog ini tidak ada gunanya dibuka. Tutup dulu,
  // baru tampilkan alert aplikasi — yang SAMA dengan cetak grafis, lengkap
  // dengan tautan INSTALL PRINTER-nya (link: true), bukan window.alert.
  const closeWithAgentAlert = () => {
    onClose();
    void alert({
      title: AGENT_MISSING_MESSAGE,
      variant: 'danger',
      submitText: 'OK',
      link: true
    });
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
    // closeWithAgentAlert cuma memanggil onClose + alert store, dua-duanya
    // stabil, jadi tidak perlu ikut dependency.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen]);

  useDisableBodyScroll(isOpen);

  const handlePrint = async () => {
    if (!printer) {
      setError('Pilih printer terlebih dahulu.');
      return;
    }
    if (!textUrl) {
      setError('File teks laporan belum tersedia.');
      return;
    }

    setIsPrinting(true);
    setError(null);

    try {
      const res = await fetch(textUrl);
      const blob = await res.blob();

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

  // `pointerEvents: 'auto'` di dua lapisan ini WAJIB, bukan gaya-gayaan:
  // dialog ini dibuka dari dalam viewer laporan yang sebuah Radix Dialog, dan
  // Radix memasang `pointer-events: none` di <body> selama terbuka. Tanpa
  // keduanya dialognya terlihat tapi mati total — dropdown, Print, bahkan
  // tombol tutupnya tidak bereaksi. Lihat getPrintModalRoot.
  const modalContent = (
    <>
      <div
        className="fixed inset-0 z-[2147483640] bg-black/30"
        style={{ pointerEvents: 'auto' }}
        onClick={!isPrinting ? onClose : undefined}
        aria-hidden="true"
      />

      <div
        className="fixed inset-0 z-[2147483641] flex items-center justify-center p-4"
        style={{ pointerEvents: 'auto' }}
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

  return createPortal(modalContent, getPrintModalRoot());
};

export default CustomPrintTextModal;
