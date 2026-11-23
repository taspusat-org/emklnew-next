'use client';

/**
 * Designer template report + PRATINJAU CETAK TEXT MODE berdampingan.
 *
 * Gunanya mendesain template `*TEXT.mrt` untuk printer dot-matrix: begitu
 * komponen digeser di designer, tekan "Segarkan pratinjau" dan hasil cetaknya
 * langsung terlihat dalam grid karakter — kotak per form, penggaris kolom, dan
 * baris merah kalau halamannya kelebihan baris.
 *
 * TIDAK terikat satu modul. Template dan data contohnya datang dari luar:
 *
 *   /reports/designer?mrt=LaporanKasGantungTEXT.mrt&base=LaporanKasGantung.mrt
 *
 *   mrt  = template yang didesain & disimpan. Kalau belum ada, designer dibuka
 *          dengan isi `base` sebagai titik awal lalu disimpan dengan nama ini.
 *   base = template awal (opsional), biasanya versi grafis modul itu.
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
import { hasMrtTemplate, loadStimulsoft } from '@/lib/utils/report-text-mode';
import {
  buildReportTextPages,
  TEXT_MODE_DEFAULTS,
  type ReportTextPages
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
  // Saat menata komponen yang rapat, designer perlu lebar penuh sebentar.
  const [pratinjauTampil, setPratinjauTampil] = useState(true);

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

    setBusy(true);
    setStatus('Menyusun pratinjau…');
    try {
      const salinan = new Stimulsoft.Report.StiReport();
      salinan.load(designer.report.saveToJsonString());
      salinan.dictionary.dataSources.clear();
      const dataSet = buildDataSet(Stimulsoft);
      salinan.regData(dataSet.dataSetName, '', dataSet);
      salinan.dictionary.synchronize();

      await new Promise<void>((resolve) => salinan.renderAsync(resolve));
      setPreview(await buildReportTextPages(salinan, Stimulsoft));
      setNotice(null);
      setStatus(null);
    } catch (e: any) {
      setNotice(`Gagal menyusun pratinjau: ${e?.message ?? e}`);
      setStatus(null);
    } finally {
      setBusy(false);
    }
  }, [buildDataSet]);

  /** Simpan isi designer ke public/reports lewat /api/report-template. */
  const saveTemplate = useCallback(
    async (name: string, json: string) => {
      setBusy(true);
      setStatus(`Menyimpan ${name}…`);
      try {
        const res = await fetch('/api/report-template', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ name, content: json })
        });
        const hasil = await res.json().catch(() => null);
        if (!res.ok) {
          throw new Error(hasil?.message ?? `Gagal menyimpan (${res.status}).`);
        }
        setStatus(`${name} tersimpan.`);
        // Template berubah -> pratinjaunya ikut disegarkan supaya yang terlihat
        // selalu versi yang baru disimpan.
        void refreshPreview();
      } catch (e: any) {
        setStatus(`Gagal menyimpan: ${e?.message ?? e}`);
      } finally {
        setBusy(false);
      }
    },
    [refreshPreview]
  );

  const saveFromToolbar = useCallback(() => {
    const designer = designerRef.current;
    if (!designer?.report) return;
    void saveTemplate(mrtName, designer.report.saveToJsonString());
  }, [mrtName, saveTemplate]);

  useEffect(() => {
    let dibatalkan = false;

    (async () => {
      try {
        const Stimulsoft = await loadStimulsoft();
        if (dibatalkan) return;
        stimulsoftRef.current = Stimulsoft;

        const report = new Stimulsoft.Report.StiReport();

        // Template yang didesain dipakai kalau sudah ada; kalau belum, mulai
        // dari `base` (biasanya versi grafisnya) lalu disimpan dengan nama TEXT.
        const adaMrt = await hasMrtTemplate(mrtName);
        const sumber = adaMrt ? mrtName : baseName;
        if (sumber) report.loadFile(`/reports/${sumber}`);
        if (dibatalkan) return;

        report.dictionary.dataSources.clear();
        const dataSet = buildDataSet(Stimulsoft);
        report.regData(dataSet.dataSetName, '', dataSet);
        report.dictionary.synchronize();

        const options = new Stimulsoft.Designer.StiDesignerOptions();
        options.appearance.fullScreenMode = false;
        // Tombol Save milik designer tidak boleh membuka dialog nama file:
        // namanya sudah ditentukan parameter `mrt`.
        if (options.dictionary) options.dictionary.showDictionary = true;

        const designer = new Stimulsoft.Designer.StiDesigner(
          options,
          'Designer',
          false
        );
        designer.report = report;
        // Save di dalam designer ikut lewat endpoint yang sama, jadi Ctrl+S
        // pun mendarat di public/reports.
        designer.onSaveReport = (args: any) => {
          args.preventDefault = true;
          const nama = args?.fileName
            ? `${String(args.fileName).replace(/\.mrt$/i, '')}.mrt`
            : mrtName;
          void saveTemplate(nama, args.report.saveToJsonString());
        };
        designer.renderHtml('designer-host');

        designerRef.current = designer;

        if (!adaMrt) {
          setNotice(
            `${mrtName} belum ada${
              baseName ? ` — dibuka dari ${baseName}` : ''
            }. Simpan untuk membuatnya.`
          );
        } else {
          setNotice('Tekan "Segarkan pratinjau" untuk melihat hasil cetak.');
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

  const adaData = (reportData?.length ?? 0) > 0;

  return (
    <div className="flex h-screen w-screen flex-col">
      <div className="flex flex-row items-center gap-2 border-b border-gray-300 bg-gray-100 px-2 py-1 text-xs">
        <span className="font-semibold uppercase tracking-wider text-gray-700">
          {mrtName}
        </span>
        <button
          type="button"
          onClick={() => void refreshPreview()}
          disabled={busy}
          className="rounded bg-slate-600 px-2 py-1 text-white hover:bg-slate-700 disabled:opacity-50"
        >
          Segarkan pratinjau
        </button>
        <button
          type="button"
          onClick={saveFromToolbar}
          disabled={busy}
          className="rounded bg-green-600 px-2 py-1 text-white hover:bg-green-700 disabled:opacity-50"
        >
          Simpan ke /reports
        </button>
        <button
          type="button"
          onClick={() => setPratinjauTampil((v) => !v)}
          className="rounded border border-gray-300 bg-white px-2 py-1 text-gray-700 hover:bg-gray-50"
        >
          {pratinjauTampil ? 'Sembunyikan pratinjau' : 'Tampilkan pratinjau'}
        </button>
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
        {status ? (
          <span
            className="ml-auto text-gray-600"
            style={{ textTransform: 'none' }}
          >
            {status}
          </span>
        ) : null}
      </div>

      <div className="flex min-h-0 flex-1 flex-row">
        <div
          id="designer-host"
          className="report min-h-0 flex-1 overflow-hidden"
          style={{ textTransform: 'none', fontSize: 'unset' }}
        />
        {pratinjauTampil ? (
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
        ) : null}
      </div>
    </div>
  );
};

export default ReportDesigner;
