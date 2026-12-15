// FilterGrid.tsx
'use client';

import { useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { IoMdRefresh } from 'react-icons/io';
import { Button } from '@/components/ui/button';
import { RootState } from '@/lib/store/store';
import LookUp from '@/components/custom-ui/LookUp';
import {
  setPending,
  commitFilter,
  setSelectedPenerimaanEmkl,
  setSelectedPenerimaanEmklNama
} from '@/lib/store/filterSlice/filterSlice';
import PeriodeValidation from '@/components/custom-ui/PeriodeValidate';

const FilterGrid = () => {
  const dispatch = useDispatch();
  const pending = useSelector((state: RootState) => state.filter.pending);
  const [triggerValidation, setTriggerValidation] = useState(false);

  const handleValidationResult = (isValid: boolean) => {
    if (!triggerValidation) return;
    setTriggerValidation(false);
    if (!isValid) return;

    // ✅ Atomic commit — satu action, satu re-render
    dispatch(commitFilter());
  };

  // Jenis penerimaan emkl menentukan sub-form mana yang dirender di
  // FormPenerimaanEmkl — tidak ada padanannya di bl-header.
  const lookUpPropsPenerimaanEmkl = [
    {
      columns: [{ key: 'nama', name: 'NAMA' }],
      labelLookup: 'PENERIMAAN EMKL LOOKUP',
      required: true,
      selectedRequired: false,
      endpoint: 'penerimaanemkl',
      singleColumn: true,
      pageSize: 20,
      showOnButton: true,
      postData: 'nama',
      dataToPost: 'id'
    }
  ];

  return (
    <div className={`flex h-[100%] w-full justify-center`}>
      <div className="flex h-[100%] w-full flex-col rounded-sm border border-border bg-background-grid-header">
        <div className="flex h-[30px] w-full flex-row items-center rounded-t-sm border-b border-border px-2" />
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

          <div className="mt-2 flex w-[50%] flex-col items-center justify-between lg:flex-row">
            <label htmlFor="" className="w-full text-sm font-bold lg:w-[20%]">
              Penerimaan Emkl:
              <span style={{ color: 'red', marginLeft: '4px' }}>*</span>
            </label>
            <div className="relative w-full lg:w-[60%]">
              {lookUpPropsPenerimaanEmkl.map((props, index) => (
                <LookUp
                  key={index}
                  {...props}
                  onSelectRow={(val) => {
                    // format = id parameter (text). Number(...) di versi lama
                    // mengubahnya jadi NaN sehingga sub-form tidak pernah
                    // terpilih.
                    dispatch(setSelectedPenerimaanEmkl(val?.format ?? null));
                    dispatch(setSelectedPenerimaanEmklNama(val?.nama));
                  }}
                  onClear={() => {
                    dispatch(setSelectedPenerimaanEmkl(null));
                    dispatch(setSelectedPenerimaanEmklNama(''));
                  }}
                />
              ))}
            </div>
          </div>

          <Button
            variant="default"
            className="mt-2 flex flex-row items-center justify-center"
            onClick={() => setTriggerValidation(true)}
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
