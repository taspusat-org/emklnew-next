'use client';

import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { useState } from 'react';
import { useSelector } from 'react-redux';
import { RootState } from '@/lib/store/store';
import GridPengeluaranEmklGantungDetail from './GridPengeluaranEmklGantungDetail';

export function GridTabs() {
  const headerData = useSelector((state: RootState) => state.header.headerData);
  const [activeTab, setActiveTab] = useState('pengeluaranemklgantungdetail'); // Track tab aktif
  return (
    <Tabs
      defaultValue={activeTab}
      onValueChange={setActiveTab}
      className="h-full w-full"
    >
      <TabsList className="flex w-full flex-row justify-start gap-1 rounded-t-sm border border-border bg-background-grid-header">
        <TabsTrigger value="pengeluaranemklgantungdetail">
          Pengeluaran EMKL Gantung Detail
        </TabsTrigger>
      </TabsList>

      <TabsContent value="pengeluaranemklgantungdetail" className="h-full">
        <GridPengeluaranEmklGantungDetail
          activeTab={activeTab}
          nobukti={headerData?.nobukti}
        />
      </TabsContent>
    </Tabs>
  );
}
