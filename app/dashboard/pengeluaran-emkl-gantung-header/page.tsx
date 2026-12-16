'use client';

import PageContainer from '@/components/layout/page-container';
import { Tabs, TabsContent } from '@/components/ui/tabs';
import { fieldLength } from '@/lib/apis/field-length.api';

import React, { useEffect } from 'react';
import { useDispatch } from 'react-redux';
import { setFieldLength } from '@/lib/store/field-length/fieldLengthSlice';
import { getBankFn } from '@/lib/apis/bank.api';
import {
  setData,
  setDefault,
  setType
} from '@/lib/store/lookupSlice/lookupSlice';
import FilterGrid from './components/FilterGrid';
import { GridTabs } from './components/GridTabs';
import GridPengeluaranEmklGantungHeader from './components/GridPengeluaranEmklGantungHeader';
interface ApiResponse {
  type: string;
  data: any; // Define a more specific type for data if possible
}

const Page = () => {
  const dispatch = useDispatch();

  useEffect(() => {
    const fetchData = async () => {
      try {
        // Fetching field length data
        const fieldLengthResult = await fieldLength(
          'pengeluaranemklgantungheader'
        );

        // Form modul ini hanya memakai lookup BANK dari Redux; KARYAWAN,
        // JENIS POSTING, PENGELUARAN EMKL GANTUNG, dan KAS GANTUNG di-query
        // on demand oleh LookUp-nya masing-masing.
        const dataBank: ApiResponse = await getBankFn({ isLookUp: 'true' });

        // Handle BANK data
        if (dataBank.type === 'local') {
          dispatch(setData({ key: 'BANK', data: dataBank.data }));
          const defaultValue =
            dataBank.data
              .map((item: any) => item.default)
              .find((val: any) => val !== null) || '';

          // Dispatch the default data
          dispatch(setDefault({ key: 'BANK', isdefault: defaultValue }));
        }
        dispatch(setType({ key: 'BANK', type: dataBank.type }));

        // Dispatch the field length data separately
        dispatch(setFieldLength(fieldLengthResult.data));
      } catch (err) {
        console.error('Error fetching data:', err);
      }
    };

    fetchData();
  }, [dispatch]);
  return (
    <PageContainer scrollable>
      <div className="grid h-fit grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-7">
        <div className="col-span-10 border">
          <FilterGrid />
        </div>
        <div className="col-span-10 h-[500px]">
          <GridPengeluaranEmklGantungHeader />
        </div>
        <div className="col-span-10 h-[500px]">
          <GridTabs />
        </div>
      </div>
    </PageContainer>
  );
};

export default Page;
