'use client';

/**
 * Designer template report + PRATINJAU CETAK TEXT MODE berdampingan.
 *
 * Gunanya mendesain template `*TEXT.mrt` untuk printer dot-matrix: begitu
 * komponen digeser di designer, pratinjaunya ikut berubah sendiri — kotak per
 * form, penggaris kolom, dan baris merah kalau halamannya kelebihan baris.
 * Tidak ada tombol segarkan; lihat pemantau `isModified` di bawah.
 *
 * Menyimpan cukup Ctrl+S (atau tombol Save milik designer): isinya SELALU
 * mendarat di nama text-mode, jadi template grafis yang dipakai sebagai titik
 * awal tidak pernah tertimpa dan tidak ada yang perlu di-rename.
 *
 * TIDAK terikat satu modul. Template dan data contohnya datang dari luar:
 *
 *   /reports/designer?mrt=LaporanKasGantungTEXT.mrt&base=LaporanKasGantung.mrt
 *
 *   mrt  = template text-mode yang didesain & disimpan. Kalau belum ada,
 *          designer dibuka dengan isi `base` sebagai titik awal.
 *   base = template awal (opsional), yaitu .mrt grafis modul itu apa adanya.
 *
 * Data contohnya dibaca dari Redux `state.report` (`reportData` +
 * `detailDataReport`) — slice yang memang sudah dipersist dan sudah diisi
 * grid-grid lewat `setReportData` / `setDetailDataReport`. Jadi menambah modul
 * ke designer ini tidak butuh kode baru di modul: cukup dispatch data lalu buka
 * URL di atas.
 */

import 'stimulsoft-reports-js/Css/stimulsoft.designer.office2013.whiteblue.css';
import 'stimulsoft-reports-js/Css/stimulsoft.viewer.office2013.whiteblue.css';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { useSelector } from 'react-redux';
import { RootState } from '@/lib/store/store';
import { loadStimulsoft } from '@/lib/utils/report-text-mode';
import {
  getReportTemplateFn,
  saveReportTemplateFn,
  type ReportTemplate
} from '@/lib/apis/reportTemplate.api';
import { MRT_CONVERTER_VERSION } from '@/lib/utils/mrt-converter';
import {
  buildReportTextPages,
  TEXT_MODE_DEFAULTS,
  type ReportTextPages,
  type TextModeOptions
} from '@/components/custom-ui/CustomPrintText';
import TextModePreview from '@/components/custom-ui/TextModePreview';

const DEFAULT_MRT = 'LaporanKasGantungTEXT.mrt';

const ReportDesigner = () => {
  const params = useSearchParams();
  const { reportData, detailDataReport } = useSelector(
    (state: RootState) => state.report
  );

  const mrtName = params.get('mrt')?.trim() || DEFAULT_MRT;
  const baseName = params.get('base')?.trim() || null;

  const designerRef = useRef<any>(null);
  const stimulsoftRef = useRef<any>(null);
  const [preview, setPreview] = useState<ReportTextPages | null>(null);
  const [notice, setNotice] = useState<string | null>(
    'Designer sedang dimuat…'
  );
  const [status, setStatus] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  // Pratinjau terakhir yang sudah dirender, dipakai membandingkan apakah
  // perubahan di designer benar-benar mengubah isi template.
  const terakhirRef = useRef<string>('');
  // Setelan cetak dari backend (linesPerPage, cpi, tableBodyRows). Pratinjau
  // HARUS memakai angka ini, bukan default frontend — yang mencetak backend.
  const setelanRef = useRef<Partial<TextModeOptions>>({});
  const refreshRef = useRef<() => void>(() => {});
  const sibukRef = useRef(false);
  const antreRef = useRef(false);

  /** Dataset contoh untuk dictionary designer & pratinjau. */
  const buildDataSet = useCallback(
    (Stimulsoft: any) => {
      const dataSet = new Stimulsoft.System.Data.DataSet('Data');
      dataSet.readJson({
        data: reportData ?? [],
        detail: detailDataReport ?? []
      });
      return dataSet;
    },
    [reportData, detailDataReport]
  );

  /**
   * Pratinjau dirender dari SALINAN report, bukan dari report yang sedang
   * dibuka designer: renderAsync mengisi renderedPages dan itu tidak boleh
   * mengganggu keadaan designer saat user masih menggeser komponen.
   */
  const refreshPreview = useCallback(async () => {
    const Stimulsoft = stimulsoftRef.current;
    const designer = designerRef.current;
    if (!Stimulsoft || !designer?.report) return;

    // Menggeser komponen memicu banyak perubahan beruntun. Kalau satu render
    // masih jalan, cukup tandai ada antrean — jangan menumpuk render.
    if (sibukRef.current) {
      antreRef.current = true;
      return;
    }
    sibukRef.current = true;

    setBusy(true);
    setStatus('Menyusun pratinjau…');
    try {
      const json = designer.report.saveToJsonString();
      if (json === terakhirRef.current) {
        setStatus(null);
        return;
      }
      terakhirRef.current = json;

      const salinan = new Stimulsoft.Report.StiReport();
      salinan.load(json);
      salinan.dictionary.dataSources.clear();
      const dataSet = buildDataSet(Stimulsoft);
      salinan.regData(dataSet.dataSetName, '', dataSet);
      salinan.dictionary.synchronize();

      await new Promise<void>((resolve) => salinan.renderAsync(resolve));
      setPreview(
        await buildReportTextPages(salinan, Stimulsoft, setelanRef.current)
      );
      setNotice(null);
      setStatus(null);
    } catch (e: any) {
      setNotice(`Gagal menyusun pratinjau: ${e?.message ?? e}`);
      setStatus(null);
    } finally {
      setBusy(false);
      sibukRef.current = false;
      if (antreRef.current) {
        antreRef.current = false;
        refreshRef.current();
      }
    }
  }, [buildDataSet]);

  refreshRef.current = () => void refreshPreview();

  /** Simpan isi designer ke public/reports lewat /api/report-template. */
  const saveTemplate = useCallback(
    async (name: string, json: string) => {
      setBusy(true);
      setStatus(`Menyimpan ${name}…`);
      try {
        await saveReportTemplateFn(name, json);
        setStatus(`${name} tersimpan.`);
        // Template berubah -> pratinjaunya ikut disegarkan supaya yang terlihat
        // selalu versi yang baru disimpan.
        void refreshPreview();
      } catch (e: any) {
        setStatus(
          `Gagal menyimpan: ${e?.response?.data?.message ?? e?.message ?? e}`
        );
      } finally {
        setBusy(false);
      }
    },
    [refreshPreview]
  );

  useEffect(() => {
    let dibatalkan = false;

    (async () => {
      try {
        const Stimulsoft = await loadStimulsoft();
        if (dibatalkan) return;
        stimulsoftRef.current = Stimulsoft;

        const report = new Stimulsoft.Report.StiReport();

        // Template tinggal di backend, jadi diambil lewat API — bukan
        // /reports/*.mrt milik frontend, yang sudah tidak ada lagi. Kalau
        // versi TEXT-nya belum ada, designer dibuka dengan isi template grafis
        // sebagai titik awal.
        let tpl: ReportTemplate = await getReportTemplateFn(mrtName);
        const adaMrt = tpl.exists;
        if (!adaMrt && baseName) tpl = await getReportTemplateFn(baseName);
        if (dibatalkan) return;

        if (tpl.content) report.load(tpl.content);
        setelanRef.current = tpl.textModeDefaults;

        if (tpl.converterVersion !== MRT_CONVERTER_VERSION) {
          setNotice(
            `Versi converter beda (server ${tpl.converterVersion}, browser ` +
              `${MRT_CONVERTER_VERSION}). Pratinjau bisa tidak sama dengan ` +
              'hasil cetak — salin ulang mrt-converter.js.'
          );
        }

        report.dictionary.dataSources.clear();
        const dataSet = buildDataSet(Stimulsoft);
        report.regData(dataSet.dataSetName, '', dataSet);
        report.dictionary.synchronize();

        const options = new Stimulsoft.Designer.StiDesignerOptions();
        options.appearance.fullScreenMode = false;
        // Bawaannya height "800px", dan itulah sumber area kosong di bawah
        // designer. Host-nya flex dengan tinggi pasti, jadi 100% aman.
        options.appearance.height = '100%';
        options.appearance.width = '100%';
        // Ctrl+S / tombol Save tidak boleh menanyakan nama file: namanya sudah
        // ditentukan konvensi (<nama grafis>TEXT.mrt), lihat onSaveReport.
        options.appearance.showSaveDialog = false;
        // Dipasang di dua tempat dengan sengaja: ActionSaveAsReport membaca
        // `options.showSaveDialog` (bentuk yang sudah diratakan), sedangkan
        // yang didokumentasikan `appearance.showSaveDialog`.
        (options as any).showSaveDialog = false;

        const designer = new Stimulsoft.Designer.StiDesigner(
          options,
          'Designer',
          false
        );
        designer.report = report;
        // Ctrl+S (dan tombol Save designer) SELALU mendarat di nama text-mode,
        // apa pun nama file yang sedang dibuka. Jadi membuka template grafis
        // `LaporanKasGantung.mrt` lalu Ctrl+S menghasilkan
        // `LaporanKasGantungTEXT.mrt` — template grafisnya tidak pernah
        // tertimpa, dan tidak ada yang perlu di-rename.
        designer.onSaveReport = (args: any) => {
          args.preventDefault = true;
          void saveTemplate(mrtName, args.report.saveToJsonString());
        };
        designer.renderHtml('designer-host');

        designerRef.current = designer;

        // Pratinjau pertama langsung disusun, tanpa menunggu user menekan apa
        // pun.
        refreshRef.current();

        if (!adaMrt) {
          setNotice(
            `${mrtName} belum ada${
              baseName ? ` — dibuka dari ${baseName}` : ''
            }. Tekan Ctrl+S untuk membuatnya.`
          );
        }
      } catch (e: any) {
        setNotice(`Gagal memuat designer: ${e?.message ?? e}`);
      }
    })();

    return () => {
      dibatalkan = true;
    };
    // buildDataSet ikut berubah tiap data Redux berubah; designer sengaja
    // dibangun sekali per template supaya pekerjaan user tidak hilang.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mrtName, baseName]);

  /**
   * Pratinjau mengikuti designer sendiri — tidak ada tombol segarkan.
   *
   * StiDesigner tidak membuka event "report berubah", tapi StiReport punya
   * flag `isModified` yang dinyalakannya setiap kali ada yang digeser, diubah
   * propertinya, atau dihapus. Flag itu yang dipantau: sekali menyala,
   * dimatikan lagi lalu render dijadwalkan. Membaca satu boolean tiap 400ms
   * jauh lebih murah daripada men-serialisasi template berulang kali.
   *
   * Jeda 600ms sesudah perubahan TERAKHIR: menggeser komponen menghasilkan
   * puluhan perubahan beruntun, dan yang menarik cuma hasil akhirnya.
   *
   * Konsekuensi yang disengaja: karena `isModified` dimatikan di sini,
   * designer tidak lagi memperingatkan "ada perubahan belum disimpan" saat
   * ditutup. Itu dapat diterima — ini halaman dev, dan menyimpannya satu
   * Ctrl+S saja.
   */
  useEffect(() => {
    let timer: ReturnType<typeof setTimeout> | null = null;

    const pantau = setInterval(() => {
      const report = designerRef.current?.report;
      if (!report?.isModified) return;

      report.isModified = false;
      if (timer) clearTimeout(timer);
      timer = setTimeout(() => refreshRef.current(), 600);
    }, 400);

    return () => {
      clearInterval(pantau);
      if (timer) clearTimeout(timer);
    };
  }, []);

  const adaData = (reportData?.length ?? 0) > 0;

  return (
    <div className="flex h-screen w-screen flex-col">
      <div className="flex flex-row items-center gap-2 border-b border-gray-300 bg-gray-100 px-2 py-1 text-xs">
        <span className="font-semibold uppercase tracking-wider text-gray-700">
          {mrtName}
        </span>
        {!adaData ? (
          <span className="text-amber-700" style={{ textTransform: 'none' }}>
            Data contoh kosong — buka designer dari tombol di grid modulnya
            supaya rincian ikut tergambar.
          </span>
        ) : (
          <span className="text-gray-500" style={{ textTransform: 'none' }}>
            {reportData.length} baris data, {detailDataReport?.length ?? 0}{' '}
            rincian
          </span>
        )}
        <span
          className="ml-auto text-gray-500"
          style={{ textTransform: 'none' }}
        >
          {status ??
            (busy ? 'Menyusun pratinjau…' : `Ctrl+S menyimpan ${mrtName}`)}
        </span>
      </div>

      <div className="flex min-h-0 flex-1 flex-row">
        <div
          id="designer-host"
          className="report h-full min-h-0 flex-1 overflow-hidden"
          style={{ textTransform: 'none', fontSize: 'unset' }}
        />
        <div className="flex w-[46%] min-w-[320px] flex-col border-l border-gray-300">
          <TextModePreview
            pages={preview?.pages ?? []}
            linesPerPage={
              preview?.options.linesPerPage ?? TEXT_MODE_DEFAULTS.linesPerPage
            }
            cpi={preview?.options.cpi ?? TEXT_MODE_DEFAULTS.cpi}
            notice={notice}
          />
        </div>
      </div>
    </div>
  );
};

export default ReportDesigner;
