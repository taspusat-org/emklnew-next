'use client';

import FilterGrid from './components/FilterGrid';
import React, { useEffect, useState } from 'react';
import { useSelector } from 'react-redux';
import { fieldLength } from '@/lib/apis/field-length.api';
import PageContainer from '@/components/layout/page-container';
import { RootState } from '@/lib/store/store';
import {
  JENISORDERBONGKARANNAMA,
  JENISORDERANIMPORTNAMA,
  JENISORDERANEKSPORTNAMA
} from '@/constants/statusjob';
import GridStatusJobMasukGudang from './components/GridStatusJobMasukGudang';
import GridStatusJob from './components/GridStatusJob';

// Jenis order yang detail status jobnya belum dibuat (grid detail kosong).
const JENIS_TANPA_DETAIL: readonly string[] = [
  JENISORDERBONGKARANNAMA,
  JENISORDERANIMPORTNAMA,
  JENISORDERANEKSPORTNAMA
];

const Page = () => {
  const [modegrid, setModeGrid] = useState<string>('');
  const { selectedJenisOrderanNama, onReload } = useSelector(
    (state: RootState) => state.filter
  );

  useEffect(() => {
    fieldLength('statusjob').catch((err) => {
      console.error('Error fetching data:', err);
    });
  }, []);

  // Jenis orderan yang menentukan grid detail dipasang saat Reload.
  useEffect(() => {
    if (onReload) {
      setModeGrid(selectedJenisOrderanNama);
    }
  }, [onReload, selectedJenisOrderanNama]);

  return (
    <PageContainer scrollable>
      <div className="grid h-fit grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-7">
        <div className="col-span-10 border">
          <FilterGrid />
        </div>
        <div className="col-span-10 h-[500px]">
          <GridStatusJob />
        </div>
        <div className="col-span-10 h-[500px]">
          {/* Satu detail yang sama dipakai keempat status MUATAN (MASUK GUDANG,
              TURUN DEPO, KELUAR GUDANG, TERIMA SJ PABRIK). */}
          {JENIS_TANPA_DETAIL.includes(modegrid) ? (
            <></>
          ) : (
            <GridStatusJobMasukGudang />
          )}
        </div>
      </div>
    </PageContainer>
  );
};

export default Page;
