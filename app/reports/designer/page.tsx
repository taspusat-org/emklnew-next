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
 * TIDAK terikat satu modul, dan tidak butuh kode apa pun di modul.
 *
 *   /reports/designer?job=<jobId>
 *
 * Dibuka dari tombol Designer di toolbar viewer (hanya mode dev). Yang dibawa
 * cuma jobId laporan yang sedang tampil; backend memegang template-nya DAN
 * data yang persis dirender job itu, lalu menurunkan nama template text-mode
 * lewat konvensi. Jadi yang digambar di designer sama dengan yang barusan
 * dicetak — bukan hasil fetch ulang yang bisa berbeda.
 *
 * Jalur manual masih ada untuk membuka template tanpa data:
 *
 *   /reports/designer?mrt=LaporanKasGantungTEXT.mrt&base=LaporanKasGantung.mrt
 */

import 'stimulsoft-reports-js/Css/stimulsoft.designer.office2013.whiteblue.css';
import 'stimulsoft-reports-js/Css/stimulsoft.viewer.office2013.whiteblue.css';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { loadStimulsoft } from '@/lib/utils/report-text-mode';
import {
  getReportJobDesignerDataFn,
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

const ReportDesigner = () => {
  const params = useSearchParams();

  // Dibuka dari tombol Designer di toolbar viewer: satu-satunya yang dibawa
  // adalah jobId laporan yang sedang tampil. Template dan datanya diambil dari
  // job itu, jadi yang digambar di designer sama persis dengan yang barusan
  // dicetak — bukan hasil fetch ulang yang bisa berbeda.
  const jobId = params.get('job')?.trim() || null;
  // Jalur manual (tanpa job): berguna untuk membuka template tanpa data.
  const mrtParam = params.get('mrt')?.trim() || null;
  const baseParam = params.get('base')?.trim() || null;

  const [mrtName, setMrtName] = useState<string>(mrtParam ?? '');
  const tablesRef = useRef<Record<string, any[]>>({});
  // Jumlahnya dipegang state, bukan dibaca dari ref saat render: ref tidak
  // memicu render ulang, jadi angkanya akan terus 0.
  const [jumlah, setJumlah] = useState({ data: 0, detail: 0 });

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
  const buildDataSet = useCallback((Stimulsoft: any) => {
    const dataSet = new Stimulsoft.System.Data.DataSet('Data');
    dataSet.readJson(tablesRef.current);
    return dataSet;
  }, []);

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

  /**
   * Simpan isi designer lewat backend.
   *
   * `draft` = simpanan sementara (autosave Stimulsoft): mendarat di folder
   * sementara backend, TIDAK menyentuh template yang dipakai mencetak. Template
   * sungguhan hanya berubah kalau user menyimpan sendiri.
   */
  const saveTemplate = useCallback(
    async (name: string, json: string, draft = false) => {
      setBusy(true);
      setStatus(draft ? 'Menyimpan draft…' : `Menyimpan ${name}…`);
      try {
        await saveReportTemplateFn(name, json, draft);
        setStatus(
          draft
            ? 'Draft tersimpan — belum dipakai mencetak, tekan Ctrl+S untuk menyimpannya.'
            : `${name} tersimpan.`
        );
        // Template berubah -> pratinjaunya ikut disegarkan supaya yang terlihat
        // selalu versi yang baru disimpan.
        if (!draft) void refreshPreview();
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

        // Template + data diambil dari job yang barusan mencetak. Nama
        // template TEXT-nya diturunkan backend lewat konvensi, jadi designer
        // tidak perlu tahu modul apa ini.
        let namaText = mrtParam ?? '';
        let namaDasar = baseParam;
        if (jobId) {
          const job = await getReportJobDesignerDataFn(jobId);
          if (dibatalkan) return;
          namaText = job.textMrtName;
          namaDasar = job.mrtName;
          tablesRef.current = job.tables ?? {};
          setJumlah({
            data: job.tables?.data?.length ?? 0,
            detail: job.tables?.detail?.length ?? 0
          });
        }
        setMrtName(namaText);

        // Versi TEXT dipakai kalau sudah ada; kalau belum, designer dibuka
        // dengan isi template grafis sebagai titik awal.
        let tpl: ReportTemplate = await getReportTemplateFn(namaText);
        const adaMrt = tpl.exists;
        const draft = tpl.draft;
        if (!adaMrt && namaDasar) tpl = await getReportTemplateFn(namaDasar);
        if (dibatalkan) return;

        // Draft (hasil autosave sesi sebelumnya) didahulukan: itu pekerjaan
        // terakhir user, dan memang belum pernah naik jadi template.
        const isi = draft?.content ?? tpl.content;
        if (isi) report.load(isi);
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
        // Ukuran dipasang di DUA bentuk, sama seperti showSaveDialog di bawah.
        // Yang dibaca saat merakit div pembungkus designer adalah bentuk yang
        // sudah diratakan (`options.height`); lewat `appearance.height` saja
        // nilainya diabaikan dan designer memakai bawaannya, 800px. Itulah
        // sumber area kosong di bawah designer: begitu host-nya lebih tinggi
        // dari 800px, sisanya kelihatan sebagai blok hitam, dan baru tertutup
        // kalau browser di-zoom sampai viewport-nya lebih pendek dari 800px.
        options.appearance.height = '100%';
        options.appearance.width = '100%';
        (options as any).height = '100%';
        (options as any).width = '100%';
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
        //
        // Autosave Stimulsoft (timer internal, args.autoSave = true) TIDAK
        // boleh menyentuh template yang dipakai mencetak — tanpa pemisahan ini
        // laporan ikut berubah walau user cuma membuka designer dan menggeser
        // sesuatu. Autosave mendarat di draft; hanya simpanan yang user minta
        // sendiri yang naik jadi template.
        designer.onSaveReport = (args: any) => {
          args.preventDefault = true;
          void saveTemplate(
            namaText,
            args.report.saveToJsonString(),
            Boolean(args?.autoSave)
          );
        };
        designer.renderHtml('designer-host');

        designerRef.current = designer;

        // Pratinjau pertama langsung disusun, tanpa menunggu user menekan apa
        // pun.
        refreshRef.current();

        if (draft) {
          const waktu = new Date(draft.savedAt).toLocaleString('id-ID');
          setNotice(
            `Melanjutkan draft ${waktu} yang belum disimpan. Yang dipakai ` +
              'mencetak masih template lama — tekan Ctrl+S untuk menggantinya.'
          );
        } else if (!adaMrt) {
          setNotice(
            `${namaText} belum ada${
              namaDasar ? ` — dibuka dari ${namaDasar}` : ''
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
  }, [jobId, mrtParam, baseParam]);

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

  return (
    <div className="flex h-screen w-screen flex-col">
      <div className="flex flex-row items-center gap-2 border-b border-gray-300 bg-gray-100 px-2 py-1 text-xs">
        <span className="font-semibold uppercase tracking-wider text-gray-700">
          {mrtName || 'Designer'}
        </span>
        {jumlah.data === 0 ? (
          <span className="text-amber-700" style={{ textTransform: 'none' }}>
            Data contoh kosong — buka designer lewat tombol Designer di viewer
            laporan supaya rinciannya ikut tergambar.
          </span>
        ) : (
          <span className="text-gray-500" style={{ textTransform: 'none' }}>
            {jumlah.data} baris data, {jumlah.detail} rincian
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

      {/* Jaring pengaman untuk tinggi designer: `#Designer` dirender dengan
          tinggi inline (800px kalau opsinya tidak terbaca), dan panel di
          dalamnya ikut 100% dari situ. Aturan ini mengikatnya ke tinggi host
          berapa pun yang dipakai Stimulsoft, dan bg-white di host menutup sisa
          ruang kalau strukturnya berubah lagi. */}
      <style>{`
        #designer-host > div,
        #designer-host .stiDesignerMainPanel { height: 100% !important; }
      `}</style>

      <div className="flex min-h-0 flex-1 flex-row">
        <div
          id="designer-host"
          className="report h-full min-h-0 flex-1 overflow-hidden bg-white"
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
