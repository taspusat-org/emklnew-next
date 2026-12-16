'use client';

import React, { useEffect } from 'react';
import { useDispatch } from 'react-redux';
import PageContainer from '@/components/layout/page-container';
import { fieldLength } from '@/lib/apis/field-length.api';
import { getParameterFn } from '@/lib/apis/parameter.api';
import { setFieldLength } from '@/lib/store/field-length/fieldLengthSlice';
import {
  setData,
  setDefault,
  setType
} from '@/lib/store/lookupSlice/lookupSlice';
import { IParameter } from '@/lib/types/parameter.type';
import GridRelasi from './components/GridRelasi';

// Baris non-default menyimpan default sebagai '' (bukan null), jadi cari yang
// benar-benar bertanda 'YA'.
const findDefault = (rows: ReadonlyArray<object>) =>
  rows.some((row) => 'default' in row && row.default === 'YA') ? 'YA' : '';

// STATUS NILAI (status titip) opsional: default dikosongkan eksplisit (slice
// lookup global) supaya LookUp tidak mengisi otomatis statustitip yang kosong.
const PARAMETER_LOOKUPS = [
  { key: 'STATUS RELASI', withDefault: true },
  { key: 'STATUS NILAI', withDefault: false },
  { key: 'STATUS AKTIF', withDefault: true }
];

const Page = () => {
  const dispatch = useDispatch();

  useEffect(() => {
    const fetchData = async () => {
      try {
        const fieldLengthResult = await fieldLength('relasi');
        dispatch(setFieldLength(fieldLengthResult.data));

        const parameterLookup = await getParameterFn({ isLookUp: 'true' });
        if (parameterLookup.type !== 'local' || !parameterLookup.data) return;

        PARAMETER_LOOKUPS.forEach(({ key, withDefault }) => {
          const rows = parameterLookup.data.filter(
            (item: IParameter) => item.grp === key
          );
          if (rows.length === 0) return;
          dispatch(setData({ key, data: rows }));
          dispatch(setType({ key, type: parameterLookup.type }));
          dispatch(
            setDefault({ key, isdefault: withDefault ? findDefault(rows) : '' })
          );
        });
      } catch {
        // Lookup gagal dimuat: LookUp tetap bisa query on-demand.
      }
    };

    fetchData();
  }, [dispatch]);

  return (
    <PageContainer scrollable>
      <div className="grid h-fit grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-7">
        <div className="col-span-7 h-[500px]">
          <GridRelasi />
        </div>
      </div>
    </PageContainer>
  );
};

export default Page;
