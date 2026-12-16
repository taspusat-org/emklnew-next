'use client';

import { useState } from 'react';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import GridPanjarMuatanDetail from './GridPanjarMuatanDetail';
import { PANJAR_DETAIL_TAB } from './detailTabs';

/** Grid detail panjar di halaman: satu tab per jenis detail. */
export function GridTabs() {
  const [activeTab, setActiveTab] = useState<string>(
    PANJAR_DETAIL_TAB.muatan.value
  );

  return (
    <Tabs
      value={activeTab}
      onValueChange={setActiveTab}
      className="flex h-full w-full flex-col"
    >
      <TabsList className="flex w-full flex-row flex-wrap justify-start gap-1 rounded-t-sm border border-b-0 border-border bg-background-grid-header">
        <TabsTrigger value={PANJAR_DETAIL_TAB.muatan.value}>
          {PANJAR_DETAIL_TAB.muatan.label}
        </TabsTrigger>
      </TabsList>

      <TabsContent
        value={PANJAR_DETAIL_TAB.muatan.value}
        className="mt-0 min-h-0 flex-1"
      >
        <GridPanjarMuatanDetail />
      </TabsContent>
    </Tabs>
  );
}
