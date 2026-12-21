'use client';

import React, { useEffect } from 'react';
import { useDispatch } from 'react-redux';
import PageContainer from '@/components/layout/page-container';
import { getAllCabangFn } from '@/lib/apis/cabang.api';
import { getContainerFn } from '@/lib/apis/container.api';
import { fieldLength } from '@/lib/apis/field-length.api';
import { getParameterFn } from '@/lib/apis/parameter.api';
import { setFieldLength } from '@/lib/store/field-length/fieldLengthSlice';
import {
  setData,
  setDefault,
  setType
} from '@/lib/store/lookupSlice/lookupSlice';
import { IParameter } from '@/lib/types/parameter.type';
import GridAsalKapal from './component/GridAsalKapal';

// Baris non-default menyimpan default sebagai '' (bukan null), jadi cari yang
// benar-benar bertanda 'YA'.
const findDefault = (rows: ReadonlyArray<object>) =>
  rows.some((row) => 'default' in row && row.default === 'YA') ? 'YA' : '';

const Page = () => {
  const dispatch = useDispatch();

  useEffect(() => {
    const fetchData = async () => {
      try {
        const fieldLengthResult = await fieldLength('asalkapal');
        dispatch(setFieldLength(fieldLengthResult.data));

        const [cabangLookup, containerLookup, parameterLookup] =
          await Promise.all([
            getAllCabangFn({ isLookUp: 'true' }),
            getContainerFn({ isLookUp: 'true' }),
            getParameterFn({ isLookUp: 'true' })
          ]);

        const lookups = [
          { key: 'CABANG', result: cabangLookup },
          { key: 'CONTAINER', result: containerLookup }
        ];
        lookups.forEach(({ key, result }) => {
          if (result.type === 'local' && result.data) {
            dispatch(setData({ key, data: result.data }));
            dispatch(setDefault({ key, isdefault: findDefault(result.data) }));
          }
          dispatch(setType({ key, type: result.type }));
        });

        if (parameterLookup.type === 'local' && parameterLookup.data) {
          const statusAktif = parameterLookup.data.filter(
            (item: IParameter) => item.grp === 'STATUS AKTIF'
          );
          if (statusAktif.length > 0) {
            dispatch(setData({ key: 'STATUS AKTIF', data: statusAktif }));
            dispatch(
              setType({ key: 'STATUS AKTIF', type: parameterLookup.type })
            );
            dispatch(
              setDefault({
                key: 'STATUS AKTIF',
                isdefault: findDefault(statusAktif)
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
          <GridAsalKapal />
        </div>
      </div>
    </PageContainer>
  );
};

export default Page;
