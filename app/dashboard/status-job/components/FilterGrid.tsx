'use client';

import { IoMdRefresh } from 'react-icons/io';
import { Button } from '@/components/ui/button';
import React, { useEffect, useState } from 'react';
import LookUp from '@/components/custom-ui/LookUp';
import { useDispatch, useSelector } from 'react-redux';
import { RootState } from '@/lib/store/store';
import { getParameterFn } from '@/lib/apis/parameter.api';
import { getJenisOrderanFn } from '@/lib/apis/jenisorderan.api';
import {
  commitFilter,
  setOnReload,
  setPending,
  setSelectedJenisOrderan,
  setSelectedJenisOrderanNama,
  setSelectedJenisStatusJob,
  setSelectedJenisStatusJobNama
} from '@/lib/store/filterSlice/filterSlice';
import {
  JENISORDERMUATANNAMA,
  STATUSJOBMASUKGUDANGNAMA
} from '@/constants/statusjob';
import PeriodeValidation from '@/components/custom-ui/PeriodeValidate';

const FilterGrid = () => {
  const dispatch = useDispatch();
  const {
    onReload,
    pending,
    selectedJenisOrderanNama,
    selectedJenisStatusJobNama
  } = useSelector((state: RootState) => state.filter);
  const [triggerValidation, setTriggerValidation] = useState(false);

  const lookUpJenisOrderan = [
    {
      columns: [{ key: 'nama', name: 'JENIS ORDERAN' }],
      labelLookup: 'JENIS ORDERAN LOOKUP',
      selectedRequired: false,
      endpoint: 'JenisOrderan',
      label: 'JENIS ORDER',
      singleColumn: true,
      pageSize: 20,
      postData: 'nama',
      dataToPost: 'id'
    }
  ];

  const lookUpJenisStatus = [
    {
      columns: [{ key: 'text', name: 'NAMA' }],
      labelLookup: 'JENIS STATUS LOOKUP',
      selectedRequired: false,
      endpoint: selectedJenisOrderanNama
        ? `parameter?grp=data+status+job&subgrp=orderan${selectedJenisOrderanNama.toLowerCase()}`
        : `parameter?grp=flagnull`,
      label: 'JENIS STATUS',
      singleColumn: true,
      pageSize: 20,
      postData: 'text',
      dataToPost: 'id'
    }
  ];

  const onSubmit = () => {
    setTriggerValidation(true);
  };

  const handleValidationResult = (isValid: boolean) => {
    if (triggerValidation) {
      if (isValid) {
        // pending -> committed: menyinkronkan selectedDate/selectedDate2 &
        // pilihan jenis yang dibaca grid, lalu menyalakan onReload.
        dispatch(commitFilter());
      }
      setTriggerValidation(false);
    }
  };

  // Default jenis orderan MUATAN & jenis status MASUK GUDANG. Id keduanya teks
  // (uuid), jadi dicari lewat nama, lalu grid diminta memuat (commitFilter)
  // seperti menekan tombol Reload. Periode awal (bulan berjalan) sudah
  // disiapkan di initialState filterSlice.
  useEffect(() => {
    // Pilihan sisa halaman lain dikosongkan; grid menunggu default di bawah.
    dispatch(setSelectedJenisOrderan(''));
    dispatch(setSelectedJenisOrderanNama(''));
    dispatch(setSelectedJenisStatusJob(null));
    dispatch(setSelectedJenisStatusJobNama(''));

    let cancelled = false;
    const loadDefaults = async () => {
      try {
        const jenis = await getJenisOrderanFn({
          filters: { nama: JENISORDERMUATANNAMA }
        });
        const muatan = jenis.data.find(
          (item) => String(item.nama).toUpperCase() === JENISORDERMUATANNAMA
        );
        if (cancelled || !muatan) return;

        const status = await getParameterFn({
          filters: {
            grp: 'DATA STATUS JOB',
            subgrp: `ORDERAN${JENISORDERMUATANNAMA}`,
            text: STATUSJOBMASUKGUDANGNAMA
          }
        });
        const masukGudang = status.data.find(
          (item) => String(item.text).toUpperCase() === STATUSJOBMASUKGUDANGNAMA
        );
        if (cancelled || !masukGudang) return;

        dispatch(setSelectedJenisOrderan(String(muatan.id)));
        dispatch(setSelectedJenisOrderanNama(String(muatan.nama)));
        dispatch(setSelectedJenisStatusJob(String(masukGudang.id)));
        dispatch(setSelectedJenisStatusJobNama(String(masukGudang.text)));
        dispatch(commitFilter());
      } catch (error) {
        // Tanpa default, user memilih sendiri lalu menekan Reload.
        console.error('Gagal memuat default Status Job:', error);
      }
    };
    void loadDefaults();

    return () => {
      cancelled = true;
    };
  }, [dispatch]);

  useEffect(() => {
    if (onReload) {
      // Grid sudah membaca onReload pada render ini; matikan lagi.
      dispatch(setOnReload(false));
    }
  }, [onReload, dispatch]);

  return (
    <div className={`flex h-[100%] w-full justify-center`}>
      <div className="flex h-[100%]  w-full flex-col rounded-sm border border-border bg-background-grid-header">
        <div className="borderborder flex h-[30px] w-full flex-row items-center rounded-t-sm border-b px-2" />
        <div className="bg-background-header p-4">
          <PeriodeValidation
            label="periode"
            date1={pending.tglDari}
            date2={pending.tglSampai}
            onDate1Change={(val) => dispatch(setPending({ tglDari: val }))}
            onDate2Change={(val) => dispatch(setPending({ tglSampai: val }))}
            onValidationChange={handleValidationResult}
            triggerValidation={triggerValidation}
          />

          <div className="flex flex-col justify-between lg:flex-row">
            <div className="mt-2 flex w-[50%] flex-col items-center justify-between lg:flex-row">
              <label htmlFor="" className="w-full text-sm font-bold lg:w-[20%]">
                Jenis Orderan:
              </label>
              <div className="relative w-full lg:w-[60%]">
                {lookUpJenisOrderan.map((props, index) => (
                  <LookUp
                    key={index}
                    {...props}
                    onSelectRow={(val) => {
                      dispatch(setSelectedJenisOrderan(String(val.id)));
                      dispatch(setSelectedJenisOrderanNama(val.nama));
                      // Jenis status milik jenis orderan sebelumnya tidak berlaku.
                      dispatch(setSelectedJenisStatusJob(null));
                      dispatch(setSelectedJenisStatusJobNama(''));
                    }}
                    onClear={() => {
                      dispatch(setSelectedJenisOrderan(''));
                      dispatch(setSelectedJenisOrderanNama(''));
                      dispatch(setSelectedJenisStatusJob(null));
                      dispatch(setSelectedJenisStatusJobNama(''));
                    }}
                    lookupNama={selectedJenisOrderanNama}
                  />
                ))}
              </div>
            </div>

            <div className="mt-6 flex w-[50%] flex-col items-center justify-between lg:flex-row">
              <label
                htmlFor=""
                className="ml-[108px] w-full text-sm font-bold lg:w-[20%]"
              >
                Jenis Status:
              </label>
              <div className="relative w-full lg:w-[60%]">
                {lookUpJenisStatus.map((props, index) => (
                  <LookUp
                    key={index}
                    {...props}
                    onSelectRow={(val) => {
                      dispatch(setSelectedJenisStatusJob(String(val.id)));
                      dispatch(setSelectedJenisStatusJobNama(val.text));
                    }}
                    onClear={() => {
                      dispatch(setSelectedJenisStatusJob(null));
                      dispatch(setSelectedJenisStatusJobNama(''));
                    }}
                    lookupNama={selectedJenisStatusJobNama}
                  />
                ))}
              </div>
            </div>
          </div>

          <Button
            variant="default"
            className="mt-2 flex flex-row items-center justify-center"
            onClick={onSubmit}
          >
            <IoMdRefresh />
            <p style={{ fontSize: 12 }} className="font-normal">
              Reload
            </p>
          </Button>
        </div>
      </div>
    </div>
  );
};

export default FilterGrid;
