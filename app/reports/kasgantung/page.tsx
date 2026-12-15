'use client';

import ReportViewerPage from '@/components/custom-ui/ReportViewerPage';
import { exportKasGantungFn } from '@/lib/apis/kasgantungheader.api';

const ReportKasGantungPage = () => (
  <ReportViewerPage
    namaFile="laporan_kasgantung"
    onExport={({ id, filters }) => exportKasGantungFn(id, filters)}
  />
);

export default ReportKasGantungPage;
