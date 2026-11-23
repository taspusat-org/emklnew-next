'use client';

/**
 * Cetak BUKTI per transaksi (header + rincian) dengan dua mode sekaligus:
 * PDF grafis + text mode dot-matrix.
 *
 * Ini pintu satu-satunya yang perlu dipanggil grid. Yang diurus di sini:
 * validasi baris tercentang, ambil header + rincian, `tglcetak`, `terbilang`,
 * titipan sessionStorage untuk tombol Export di viewer, loading overlay, dan
 * pipeline `renderReportWithTextMode`. Jadi handleReport di grid tinggal:
 *
 *   const { cetakBukti, bukaDesigner } = useCetakBukti({
 *     label: 'Kas Gantung',
 *     graphicMrt: 'LaporanKasGantung.mrt',
 *     viewerPath: '/reports/kasgantung',
 *     judul: 'PT.TRANSPORINDO AGUNG SEJAHTERA',
 *     fetchHeader: getKasGantungHeaderByIdFn,
 *     fetchDetail: (nobukti) => getKasGantungDetailFn({ filters: { nobukti } })
 *   });
 *
 *   const handleReport = () => cetakBukti(checkedRows, rows, filters);
 *
 * `bukaDesigner(checkedRows, rows)` memakai konfigurasi yang SAMA untuk membuka
 * /reports/designer dengan data bukti itu — dipasang sebagai satu customAction
 * di toolbar grid, supaya template text mode-nya digambar dari data nyata.
 *
 * Template text mode-nya TIDAK disebut: diturunkan dari `graphicMrt` lewat
 * konvensi (lihat textMrtNameFor). Begitu `public/reports/<Nama>TEXT.mrt` ada,
 * tombol TEXT MODE muncul sendiri di viewer — tanpa mengubah kode modul.
 */

import { createElement } from 'react';
import { useCallback } from 'react';
import { FaFileAlt } from 'react-icons/fa';
import { useDispatch, useSelector } from 'react-redux';
import { useAlert } from '@/lib/store/client/useAlert';
import {
  setProcessed,
  setProcessing
} from '@/lib/store/loadingSlice/loadingSlice';
import {
  setDetailDataReport,
  setReportData
} from '@/lib/store/reportSlice/reportSlice';
import { RootState } from '@/lib/store/store';
import { numberToTerbilang } from '@/lib/utils/terbilang';
import {
  renderReportWithTextMode,
  textMrtNameFor
} from '@/lib/utils/report-text-mode';
import type { TextModeOptions } from '@/components/custom-ui/CustomPrintText';

/** Bentuk balasan API list/detail di repo ini: selalu `{ data: [...] }`. */
interface ApiRows {
  data?: any[] | null;
}

/** Sepotong `customActions` milik ActionButton. */
interface DesignerAction {
  label: string;
  icon: React.ReactNode;
  onClick: () => void;
  className: string;
}

/**
 * Designer template hanya tersedia saat `next dev`. Dibaca sekali di sini
 * supaya tidak ada modul yang mengulang pemeriksaannya.
 */
const MODE_DEV = process.env.NODE_ENV === 'development';

export interface CetakBuktiOptions {
  /** Nama modul untuk judul pesan, mis. 'Kas Gantung'. */
  label: string;
  /** Template grafis di public/reports, mis. 'LaporanKasGantung.mrt'. */
  graphicMrt: string;
  /** Halaman viewer yang dibuka, mis. '/reports/kasgantung'. */
  viewerPath: string;
  /** Nilai `{data.judul}` di template. */
  judul: string;
  /** Ambil header satu bukti berdasarkan id. */
  fetchHeader: (id: string) => Promise<ApiRows>;
  /** Ambil rincian satu bukti berdasarkan nobukti. */
  fetchDetail: (nobukti: string) => Promise<ApiRows>;
  /** Nilai `{data.judullaporan}`. Default: `Laporan <label>`. */
  judullaporan?: string;
  /**
   * Kolom nominal rincian untuk hitung terbilang. Default 'nominal'.
   * Dijumlahkan dalam satuan sen — lihat catatan di hitungTerbilang.
   */
  kolomNominal?: string;
  /** Hanya diisi kalau modulnya butuh setelan beda dari TEXT_MODE_DEFAULTS. */
  textModeOptions?: TextModeOptions;
}

/** `DD-MM-YYYY HH:mm:ss`, sama dengan tglcetak yang dibuat backend. */
function waktuCetak(now = new Date()): string {
  const pad = (n: number) => String(n).padStart(2, '0');
  return (
    `${pad(now.getDate())}-${pad(now.getMonth() + 1)}-${now.getFullYear()} ` +
    `${pad(now.getHours())}:${pad(now.getMinutes())}:${pad(now.getSeconds())}`
  );
}

/**
 * Terbilang dari total rincian.
 *
 * Dijumlahkan dalam satuan SEN lalu dibagi 100, sama seperti loadReportData di
 * backend: menjumlah float rupiah langsung meninggalkan sisa pembulatan yang
 * membuat terbilang meleset satu rupiah.
 */
function hitungTerbilang(rincian: any[], kolom: string): string {
  const sen = rincian.reduce(
    (sum: number, item: any) =>
      sum + Math.round((Number(item?.[kolom]) || 0) * 100),
    0
  );
  return numberToTerbilang(sen / 100);
}

export function useCetakBukti(opts: CetakBuktiOptions) {
  const dispatch = useDispatch();
  const { alert } = useAlert();
  const { user } = useSelector((state: RootState) => state.auth);

  const {
    label,
    graphicMrt,
    viewerPath,
    judul,
    fetchHeader,
    fetchDetail,
    judullaporan,
    kolomNominal = 'nominal',
    textModeOptions
  } = opts;

  /**
   * @param checkedRows baris yang dicentang di grid — harus tepat satu
   * @param rows        baris yang sedang tampil, untuk mencari nobukti-nya
   * @param filters     filter grid aktif; dititipkan untuk tombol Export viewer
   */
  const siapkanData = useCallback(
    async (
      checkedRows: Set<string | number>,
      rows: Array<{ id: any; nobukti?: string }>
    ) => {
      if (checkedRows.size === 0) {
        alert({
          title: 'PILIH DATA YANG INGIN DI CETAK!',
          variant: 'danger',
          submitText: 'OK'
        });
        return null;
      }
      if (checkedRows.size > 1) {
        alert({
          title: 'HANYA BISA MEMILIH SATU DATA!',
          variant: 'danger',
          submitText: 'OK'
        });
        return null;
      }

      const rowId = String(Array.from(checkedRows)[0]);
      const header = await fetchHeader(rowId);
      if (!header.data || header.data.length === 0) {
        alert({
          title: 'DATA TIDAK TERSEDIA!',
          variant: 'danger',
          submitText: 'OK'
        });
        return null;
      }

      const nobukti =
        rows.find((r) => String(r.id) === rowId)?.nobukti ??
        header.data[0]?.nobukti;
      const detail = nobukti ? await fetchDetail(nobukti) : { data: [] };
      const rincian = detail.data ?? [];

      return {
        rowId,
        nobukti,
        data: header.data.map((row: any) => ({
          ...row,
          judullaporan: judullaporan ?? `Laporan ${label}`,
          usercetak: user?.username,
          tglcetak: waktuCetak(),
          terbilang: hitungTerbilang(rincian, kolomNominal),
          judul
        })),
        detail: rincian
      };
    },
    [
      alert,
      fetchDetail,
      fetchHeader,
      judul,
      judullaporan,
      kolomNominal,
      label,
      user?.username
    ]
  );

  const cetakBukti = useCallback(
    async (
      checkedRows: Set<string | number>,
      rows: Array<{ id: any; nobukti?: string }>,
      filters?: Record<string, any>
    ) => {
      dispatch(setProcessing());
      try {
        const siap = await siapkanData(checkedRows, rows);
        if (!siap) return;

        if (filters) {
          const { page, limit, ...tanpaLimit } = filters;
          sessionStorage.setItem(
            'filtersWithoutLimit',
            JSON.stringify(tanpaLimit)
          );
        }
        sessionStorage.setItem('dataId', siap.rowId);

        await renderReportWithTextMode({
          graphicMrt,
          viewerPath,
          textModeOptions,
          filename: `laporan_${label.toLowerCase().replace(/\s+/g, '_')}_${
            siap.nobukti ?? siap.rowId
          }.txt`,
          dataSets: [{ data: siap.data, detail: siap.detail }]
        });
      } catch (error) {
        console.error(`Error generating report ${label}:`, error);
        alert({
          title: 'TERJADI KESALAHAN SAAT MEMBUAT LAPORAN!',
          variant: 'danger',
          submitText: 'OK'
        });
      } finally {
        dispatch(setProcessed());
      }
    },
    [dispatch, graphicMrt, label, siapkanData, textModeOptions, viewerPath]
  );

  /**
   * Buka designer template text-mode dengan data bukti yang dicentang.
   *
   * Datanya dititipkan lewat Redux `state.report` — slice yang dipersist, jadi
   * tab designer yang baru dibuka ikut membacanya. Isinya SAMA dengan yang
   * dipakai cetak (termasuk terbilang & tglcetak), supaya yang digambar di
   * designer memang selebar data yang sebenarnya tercetak.
   *
   * Hanya dipakai lewat `aksiDesigner` di bawah, yang kosong di production.
   */
  const bukaDesigner = useCallback(
    async (
      checkedRows: Set<string | number>,
      rows: Array<{ id: any; nobukti?: string }>
    ) => {
      dispatch(setProcessing());
      try {
        const siap = await siapkanData(checkedRows, rows);
        if (!siap) return;

        dispatch(setReportData(siap.data));
        dispatch(setDetailDataReport(siap.detail));

        const textMrt = textMrtNameFor(graphicMrt);
        window.open(
          `/reports/designer?mrt=${encodeURIComponent(
            textMrt
          )}&base=${encodeURIComponent(graphicMrt)}`,
          '_blank'
        );
      } catch (error) {
        console.error(`Error opening designer ${label}:`, error);
        alert({
          title: 'TERJADI KESALAHAN SAAT MEMBUKA DESIGNER!',
          variant: 'danger',
          submitText: 'OK'
        });
      } finally {
        dispatch(setProcessed());
      }
    },
    [alert, dispatch, graphicMrt, label, siapkanData]
  );

  /**
   * Tombol "Designer" untuk toolbar grid — HANYA saat mode dev.
   *
   * Mendesain template itu pekerjaan developer, bukan operator: di production
   * tombolnya tidak boleh ada sama sekali. `process.env.NODE_ENV` di-inline
   * saat build, jadi di production array ini konstan kosong dan tombolnya
   * benar-benar hilang dari bundle, bukan sekadar disembunyikan CSS.
   *
   * Dipakai dengan spread, jadi modul tidak perlu menulis percabangan sendiri:
   *
   *   customActions={[ ...aksiDesigner(checkedRows, rows) ]}
   */
  const aksiDesigner = useCallback(
    (
      checkedRows: Set<string | number>,
      rows: Array<{ id: any; nobukti?: string }>
    ): DesignerAction[] => {
      if (!MODE_DEV) return [];
      return [
        {
          label: 'Designer',
          icon: createElement(FaFileAlt),
          onClick: () => void bukaDesigner(checkedRows, rows),
          className: 'bg-slate-600 hover:bg-slate-700'
        }
      ];
    },
    [bukaDesigner]
  );

  return { cetakBukti, bukaDesigner, aksiDesigner, modeDev: MODE_DEV };
}
