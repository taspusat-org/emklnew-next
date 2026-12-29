'use client';

import React, { createContext, useContext } from 'react';
import { useReportPdf } from '@/hooks/useReportPdf';
import ReportToastContainer from '@/components/custom-ui/ReportToastContainer';
import ReportPdfViewer from '@/components/custom-ui/ReportPdfViewer';

type ReportPdfContextValue = Pick<
  ReturnType<typeof useReportPdf>,
  | 'generateReport'
  | 'generateExport'
  | 'dismissToast'
  | 'openViewer'
  | 'closeViewer'
>;

const ReportPdfContext = createContext<ReportPdfContextValue | null>(null);

export function ReportPdfProvider({ children }: { children: React.ReactNode }) {
  const {
    toasts,
    viewer,
    generateReport,
    generateExport,
    dismissToast,
    openViewer,
    closeViewer
  } = useReportPdf();

  return (
    <ReportPdfContext.Provider
      value={{
        generateReport,
        generateExport,
        dismissToast,
        openViewer,
        closeViewer
      }}
    >
      {children}

      {/* Toast stack */}
      <ReportToastContainer
        toasts={toasts}
        onDismiss={dismissToast}
        onView={openViewer}
        viewerOpen={viewer !== null}
      />

      {/* Modal PDF viewer */}
      <ReportPdfViewer
        isOpen={viewer !== null}
        onClose={closeViewer}
        url={viewer?.url ?? ''}
        pdfPath={viewer?.pdfPath}
        title={viewer?.title}
        onExport={viewer?.onExport}
        textUrl={viewer?.textUrl}
        filename={viewer?.filename}
        paper={viewer?.paper}
        linesPerPage={viewer?.linesPerPage}
        cpi={viewer?.cpi}
        showPages={viewer?.showPages}
        jobId={viewer?.jobId}
      />
    </ReportPdfContext.Provider>
  );
}

export function useReportPdfContext() {
  const ctx = useContext(ReportPdfContext);
  if (!ctx) {
    throw new Error(
      'useReportPdfContext harus dipakai di dalam ReportPdfProvider'
    );
  }
  return ctx;
}
