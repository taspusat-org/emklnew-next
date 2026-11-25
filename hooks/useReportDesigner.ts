'use client';

/**
 * Tombol "Designer" di toolbar grid — membuka designer template text-mode
 * dengan data bukti yang sedang dicentang.
 *
 * KHUSUS MODE DEV. Mendesain template itu pekerjaan developer, jadi di
 * production `aksiDesigner` mengembalikan array kosong dan tombolnya hilang
 * dari bundle (`process.env.NODE_ENV` di-inline saat build), bukan sekadar
 * disembunyikan CSS.
 *
 * Cetaknya sendiri TIDAK lewat sini: itu job backend biasa lewat
 * `generateReport`, dan text mode-nya hidup sendiri begitu backend punya
 * `<nama>TEXT.mrt`. Hook ini hanya memasok DATA CONTOH ke designer, supaya
 * lebar kolom yang digambar memang selebar data yang sebenarnya tercetak.
 *
 *   const { aksiDesigner } = useReportDesigner({
 *     label: 'Kas Gantung',
 *     graphicMrt: 'LaporanKasGantung.mrt',
 *     judul: 'PT.TRANSPORINDO AGUNG SEJAHTERA',
 *     fetchHeader: getKasGantungHeaderByIdFn,
 *     fetchDetail: (nobukti) => getKasGantungDetailFn({ filters: { nobukti } })
 *   });
 *
 *   customActions={[ ...aksi, ...aksiDesigner(checkedRows, rows) ]}
 */

import { createElement, useCallback } from 'react';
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
import { textMrtNameFor } from '@/lib/utils/report-text-mode';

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

const MODE_DEV = process.env.NODE_ENV === 'development';

export interface ReportDesignerOptions {
  /** Nama modul untuk judul pesan, mis. 'Kas Gantung'. */
  label: string;
  /** Template grafis di folder `reports` backend, apa adanya. */
  graphicMrt: string;
  /** Nilai `{data.judul}` di template. */
  judul: string;
  /** Ambil header satu bukti berdasarkan id. */
  fetchHeader: (id: string) => Promise<ApiRows>;
  /** Ambil rincian satu bukti berdasarkan nobukti. */
  fetchDetail: (nobukti: string) => Promise<ApiRows>;
  /** Nilai `{data.judullaporan}`. Default: `Laporan <label>`. */
  judullaporan?: string;
  /** Kolom nominal rincian untuk hitung terbilang. Default 'nominal'. */
  kolomNominal?: string;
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
 * Terbilang dari total rincian — dijumlahkan dalam satuan SEN lalu dibagi 100,
 * sama seperti loadReportData di backend. Menjumlah float rupiah langsung
 * meninggalkan sisa pembulatan yang membuat terbilang meleset satu rupiah.
 */
function hitungTerbilang(rincian: any[], kolom: string): string {
  const sen = rincian.reduce(
    (sum: number, item: any) =>
      sum + Math.round((Number(item?.[kolom]) || 0) * 100),
    0
  );
  return numberToTerbilang(sen / 100);
}

export function useReportDesigner(opts: ReportDesignerOptions) {
  const dispatch = useDispatch();
  const { alert } = useAlert();
  const { user } = useSelector((state: RootState) => state.auth);

  const {
    label,
    graphicMrt,
    judul,
    fetchHeader,
    fetchDetail,
    judullaporan,
    kolomNominal = 'nominal'
  } = opts;

  const bukaDesigner = useCallback(
    async (
      checkedRows: Set<string | number>,
      rows: Array<{ id: any; nobukti?: string }>
    ) => {
      if (checkedRows.size !== 1) {
        alert({
          title: 'PILIH TEPAT SATU DATA UNTUK DIPAKAI DI DESIGNER!',
          variant: 'danger',
          submitText: 'OK'
        });
        return;
      }

      dispatch(setProcessing());
      try {
        const rowId = String(Array.from(checkedRows)[0]);
        const header = await fetchHeader(rowId);
        if (!header.data || header.data.length === 0) {
          alert({
            title: 'DATA TIDAK TERSEDIA!',
            variant: 'danger',
            submitText: 'OK'
          });
          return;
        }

        const nobukti =
          rows.find((r) => String(r.id) === rowId)?.nobukti ??
          header.data[0]?.nobukti;
        const detail = nobukti ? await fetchDetail(nobukti) : { data: [] };
        const rincian = detail.data ?? [];

        // Bentuknya disamakan dengan loadReportData di backend, supaya yang
        // digambar di designer sama dengan yang nanti dicetak.
        dispatch(
          setReportData(
            header.data.map((row: any) => ({
              ...row,
              judullaporan: judullaporan ?? `Laporan ${label}`,
              usercetak: user?.username,
              tglcetak: waktuCetak(),
              terbilang: hitungTerbilang(rincian, kolomNominal),
              judul
            }))
          )
        );
        dispatch(setDetailDataReport(rincian));

        window.open(
          `/reports/designer?mrt=${encodeURIComponent(
            textMrtNameFor(graphicMrt)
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
    [
      alert,
      dispatch,
      fetchDetail,
      fetchHeader,
      graphicMrt,
      judul,
      judullaporan,
      kolomNominal,
      label,
      user?.username
    ]
  );

  const aksiDesigner = useCallback(
    (
      checkedRows: Set<string | number>,
      rows: Array<{ id: any; nobukti?: string }>
    ): DesignerAction[] =>
      MODE_DEV
        ? [
            {
              label: 'Designer',
              icon: createElement(FaFileAlt),
              onClick: () => void bukaDesigner(checkedRows, rows),
              className: 'bg-slate-600 hover:bg-slate-700'
            }
          ]
        : [],
    [bukaDesigner]
  );

  return { aksiDesigner, modeDev: MODE_DEV };
}
