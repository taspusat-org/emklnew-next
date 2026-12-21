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
import GridAkuntansi from './components/GridAkuntansi';

const Page = () => {
  const dispatch = useDispatch();

  useEffect(() => {
    const fetchData = async () => {
      try {
        const fieldLengthResult = await fieldLength('akuntansi');
        dispatch(setFieldLength(fieldLengthResult.data));

        const parameterLookup = await getParameterFn({ isLookUp: 'true' });
        if (parameterLookup.type === 'local' && parameterLookup.data) {
          const statusAktif = parameterLookup.data.filter(
            (item: IParameter) => item.grp === 'STATUS AKTIF'
          );
          if (statusAktif.length > 0) {
            dispatch(setData({ key: 'STATUS AKTIF', data: statusAktif }));
            dispatch(
              setType({ key: 'STATUS AKTIF', type: parameterLookup.type })
            );
            // Baris non-default menyimpan default sebagai '' (bukan null), jadi
            // cari yang benar-benar bertanda 'YA'.
            dispatch(
              setDefault({
                key: 'STATUS AKTIF',
                isdefault: statusAktif.some(
                  (item: IParameter) => item.default === 'YA'
                )
                  ? 'YA'
                  : ''
              })
            );
          }
        }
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
          <GridAkuntansi />
        </div>
      </div>
    </PageContainer>
  );
};

export default Page;
