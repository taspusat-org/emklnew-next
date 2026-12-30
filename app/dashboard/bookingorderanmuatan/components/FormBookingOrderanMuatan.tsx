import { FaSave } from 'react-icons/fa';
import { useEffect, useRef, useState } from 'react';
import { useSelector } from 'react-redux';
import { useDispatch } from 'react-redux';
import { IoMdClose } from 'react-icons/io';
import { RootState } from '@/lib/store/store';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import LookUp from '@/components/custom-ui/LookUp';
import FormFooterButtons from '@/components/custom-ui/FormFooterButtons';
import InputNumeric from '@/components/custom-ui/InputNumeric';
import { setSubmitClicked } from '@/lib/store/lookupSlice/lookupSlice';
import { Dialog, DialogContent, DialogTitle } from '@/components/ui/dialog';
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage
} from '@/components/ui/form';
import InputDatePicker from '@/components/custom-ui/InputDatePicker';
import {
  JENISORDERMUATANNAMA,
  STATUSDATAPENDUKUNGTIDAK
} from '@/constants/bookingorderan';
import InputCurrency from '@/components/custom-ui/InputCurrency';
import InputDateTimePicker from '@/components/custom-ui/InputDateTimePicker';
import { useLainnyaDialog } from '@/lib/store/client/useDialogLainnya';

/**
 * Ratakan formState.errors react-hook-form (bersarang & berindeks) jadi daftar
 * datar untuk ditampilkan di bawah form, menggantikan alert modal.
 */
const ratakanError = (
  obj: any,
  jalur: string[] = []
): { jalur: string; pesan: string }[] => {
  if (!obj || typeof obj !== 'object') return [];
  if (typeof obj.message === 'string') {
    return [{ jalur: jalur.join('.'), pesan: obj.message }];
  }
  return Object.entries(obj).flatMap(([kunci, nilai]) =>
    ratakanError(nilai, [...jalur, kunci])
  );
};

const labelJalur = (jalur: string) =>
  jalur
    .split('.')
    .map((b) =>
      /^d+$/.test(b) ? `baris ${Number(b) + 1}` : b.replace(/_/g, ' ')
    )
    .join(' — ');

const FormBookingMuatan = ({
  forms,
  popOver,
  setPopOver,
  onSubmit,
  mode,
  handleClose,
  isLoadingCreate,
  isLoadingUpdate,
  isLoadingDelete
}: any) => {
  const todayDate = new Date();
  const dispatch = useDispatch();
  const formRef = useRef<HTMLFormElement | null>(null);
  const openName = useSelector((state: RootState) => state.lookup.openName);
  const [closing, setClosing] = useState<string>('');
  const [pelayaran, setPelayaran] = useState<string>('');
  const [reloadInformation, setReloadInformation] = useState<boolean>(false);
  const [tglBerangkat, setTglBerangkat] = useState<string>('');
  const [kapal, setKapal] = useState<string>('');
  const [tujuanKapal, setTujuanKapal] = useState<string>('');
  const { openForm } = useLainnyaDialog();

  const fmt = (date: Date) =>
    `${String(date.getDate()).padStart(2, '0')}-${String(
      date.getMonth() + 1
    ).padStart(2, '0')}-${date.getFullYear()}`;

  const lookupPropsStatusTradoLuar = [
    {
      columns: [{ key: 'text', name: 'NAMA' }],
      labelLookup: 'STATUS TRADO LOOKUP',
      required: true,
      selectedRequired: false,
      endpoint: 'parameter?grp=status+nilai',
      label: 'STATUS TRADO LUAR',
      singleColumn: true,
      pageSize: 20,
      disabled: mode === 'view' || mode === 'delete' ? true : false,
      postData: 'text',
      dataToPost: 'id'
    }
  ];

  const lookupPropsStatusPisahBl = [
    {
      columns: [{ key: 'text', name: 'NAMA' }],
      labelLookup: 'STATUS PISAH BL LOOKUP',
      required: true,
      selectedRequired: false,
      endpoint: 'parameter?grp=status+nilai',
      label: 'STATUS PISAH BL',
      singleColumn: true,
      pageSize: 20,
      disabled: mode === 'view' || mode === 'delete' ? true : false,
      postData: 'text',
      dataToPost: 'id'
    }
  ];

  const lookupPropsStatusJobPtd = [
    {
      columns: [{ key: 'text', name: 'NAMA' }],
      labelLookup: 'STATUS JOB PTD LOOKUP',
      required: true,
      selectedRequired: false,
      endpoint: 'parameter?grp=status+nilai',
      label: 'STATUS JOB PTD',
      singleColumn: true,
      pageSize: 20,
      disabled: mode === 'view' || mode === 'delete' ? true : false,
      postData: 'text',
      dataToPost: 'id'
    }
  ];

  const lookupPropsStatusTransit = [
    {
      columns: [{ key: 'text', name: 'NAMA' }],
      labelLookup: 'STATUS TRANSIT LOOKUP',
      required: true,
      selectedRequired: false,
      endpoint: 'parameter?grp=status+nilai',
      label: 'STATUS TRANSIT',
      singleColumn: true,
      pageSize: 20,
      disabled: mode === 'view' || mode === 'delete' ? true : false,
      postData: 'text',
      dataToPost: 'id'
    }
  ];

  const lookupPropsStatusStuffingDepo = [
    {
      columns: [{ key: 'text', name: 'NAMA' }],
      labelLookup: 'STATUS STUFFING DEPO LOOKUP',
      required: true,
      selectedRequired: false,
      endpoint: 'parameter?grp=status+nilai',
      label: 'STATUS STUFFING DEPO',
      singleColumn: true,
      pageSize: 20,
      disabled: mode === 'view' || mode === 'delete' ? true : false,
      postData: 'text',
      dataToPost: 'id'
    }
  ];

  const lookupPropsStatusOpenDoor = [
    {
      columns: [{ key: 'text', name: 'NAMA' }],
      labelLookup: 'STATUS OPEN DOOR LOOKUP',
      required: true,
      selectedRequired: false,
      endpoint: 'parameter?grp=status+nilai',
      label: 'STATUS OPEN DOOR',
      singleColumn: true,
      pageSize: 20,
      disabled: mode === 'view' || mode === 'delete' ? true : false,
      postData: 'text',
      dataToPost: 'id'
    }
  ];

  const lookupPropsStatusBatalMuat = [
    {
      columns: [{ key: 'text', name: 'NAMA' }],
      labelLookup: 'STATUS BATAL MUAT LOOKUP',
      required: true,
      selectedRequired: false,
      endpoint: 'parameter?grp=status+nilai',
      label: 'STATUS BATAL MUAT',
      singleColumn: true,
      pageSize: 20,
      disabled: mode === 'view' || mode === 'delete' ? true : false,
      postData: 'text',
      dataToPost: 'id'
    }
  ];

  const lookupPropsStatusSoc = [
    {
      columns: [{ key: 'text', name: 'NAMA' }],
      labelLookup: 'STATUS SOC LOOKUP',
      required: true,
      selectedRequired: false,
      endpoint: 'parameter?grp=status+nilai',
      label: 'STATUS SOC',
      singleColumn: true,
      pageSize: 20,
      disabled: mode === 'view' || mode === 'delete' ? true : false,
      postData: 'text',
      dataToPost: 'id'
    }
  ];

  const lookupPropsStatusPengurusan = [
    {
      columns: [{ key: 'text', name: 'NAMA' }],
      labelLookup: 'STATUS PENGURUSAN DOOR EKSPEDISI LAIN LOOKUP',
      required: true,
      selectedRequired: false,
      endpoint: 'parameter?grp=status+nilai',
      label: 'STATUS PENGURUSAN DOOR EKSPEDISI LAIN',
      singleColumn: true,
      pageSize: 20,
      disabled: mode === 'view' || mode === 'delete' ? true : false,
      postData: 'text',
      dataToPost: 'id'
    }
  ];

  const lookUpJenisOrderan = [
    {
      columns: [{ key: 'subgrp', name: 'subgrp' }],
      labelLookup: 'JENIS ORDERAN LOOKUP',
      selectedRequired: false,
      endpoint: 'parameter?grp=jenis+orderan',
      label: 'JENISORDERANDIFORM',
      singleColumn: true,
      pageSize: 20,
      postData: 'subgrp',
      dataToPost: 'id'
    }
  ];

  const lookupPropsContainer = [
    {
      columns: [{ key: 'nama', name: 'NAMA' }],
      labelLookup: 'CONTAINER LOOKUP',
      required: true,
      selectedRequired: false,
      endpoint: 'container',
      label: 'CONTAINER',
      singleColumn: true,
      pageSize: 20,
      disabled: mode === 'view' || mode === 'delete' ? true : false,
      postData: 'nama',
      dataToPost: 'id'
    }
  ];

  const lookupPropsShipper = [
    {
      columns: [{ key: 'nama', name: 'NAMA' }],
      labelLookup: 'SHIPPER LOOKUP',
      required: true,
      selectedRequired: false,
      endpoint: 'shipper',
      label: 'SHIPPER',
      singleColumn: true,
      pageSize: 20,
      disabled: mode === 'view' || mode === 'delete' ? true : false,
      postData: 'nama',
      dataToPost: 'id'
    }
  ];

  const lookupPropsTujuanKapal = [
    {
      columns: [{ key: 'nama', name: 'NAMA' }],
      labelLookup: 'TUJUAN KAPAL LOOKUP',
      required: true,
      selectedRequired: false,
      endpoint: 'tujuankapal',
      label: 'TUJUAN KAPAL',
      singleColumn: true,
      pageSize: 20,
      disabled: mode === 'view' || mode === 'delete' ? true : false,
      postData: 'nama',
      dataToPost: 'id'
    }
  ];

  const lookupPropsMarketing = [
    {
      columns: [{ key: 'nama', name: 'NAMA' }],
      labelLookup: 'MARKETING LOOKUP',
      required: true,
      selectedRequired: false,
      endpoint: 'marketing',
      label: 'MARKETING',
      singleColumn: true,
      pageSize: 20,
      disabled: mode === 'view' || mode === 'delete' ? true : false,
      postData: 'nama',
      dataToPost: 'id'
    }
  ];

  const lookupPropsSchedule = [
    {
      columns: [
        { key: 'kapal_nama', name: 'KAPAL' },
        { key: 'pelayaran_nama', name: 'PELAYARAN' },
        { key: 'voyberangkat', name: 'VOY BERANGKAT' }
      ],
      labelLookup: 'SCHEDULE KAPAL LOOKUP',
      required: false,
      selectedRequired: false,
      endpoint: 'schedule-kapal',
      label: 'SCHEDULE KAPAL',
      singleColumn: false,
      pageSize: 20,
      disabled: mode === 'view' || mode === 'delete' ? true : false,
      postData: 'kapal_nama',
      dataToPost: 'id'
    }
  ];

  const lookupPropsPelayaran = [
    {
      columns: [{ key: 'nama', name: 'NAMA' }],
      labelLookup: 'PELAYARAN LOOKUP',
      required: false,
      selectedRequired: false,
      endpoint: 'pelayaran',
      label: 'PELAYARAN',
      singleColumn: true,
      pageSize: 20,
      disabled: mode === 'view' || mode === 'delete' ? true : false,
      postData: 'nama',
      dataToPost: 'id'
    }
  ];

  const lookupPropsJenisMuatan = [
    {
      columns: [{ key: 'nama', name: 'NAMA' }],
      labelLookup: 'JENIS MUATAN LOOKUP',
      required: true,
      selectedRequired: false,
      endpoint: 'jenismuatan',
      label: 'JENISMUATAN',
      singleColumn: true,
      pageSize: 20,
      disabled: mode === 'view' || mode === 'delete' ? true : false,
      postData: 'nama',
      dataToPost: 'id'
    }
  ];

  const lookupPropsSandarKapal = [
    {
      columns: [{ key: 'nama', name: 'NAMA' }],
      labelLookup: 'SANDAR KAPAL LOOKUP',
      required: true,
      selectedRequired: false,
      endpoint: 'sandarkapal',
      label: 'SANDARKAPAL',
      singleColumn: true,
      pageSize: 20,
      disabled: mode === 'view' || mode === 'delete' ? true : false,
      postData: 'nama',
      dataToPost: 'id'
    }
  ];

  const lookupPropsTrado = [
    {
      columns: [{ key: 'nama', name: 'NAMA' }],
      labelLookup: 'TRADO LOOKUP',
      required: false,
      selectedRequired: false,
      endpoint: 'trado',
      label: 'TRADO',
      singleColumn: true,
      pageSize: 20,
      disabled: mode === 'view' || mode === 'delete' ? true : false,
      postData: 'nama',
      dataToPost: 'nama'
    }
  ];

  const lookupPropsGandengan = [
    {
      columns: [{ key: 'nama', name: 'NAMA' }],
      labelLookup: 'GANDENGAN LOOKUP',
      required: false,
      selectedRequired: false,
      endpoint: 'gandengan',
      label: 'GANDENGAN',
      singleColumn: true,
      pageSize: 20,
      disabled: mode === 'view' || mode === 'delete' ? true : false,
      postData: 'nama',
      dataToPost: 'nama'
    }
  ];

  const lookupPropsHargaTrucking = [
    {
      columns: [{ key: 'keterangan', name: 'NAMA' }],
      labelLookup: 'HARGA TRUCKING LOOKUP',
      required: false,
      selectedRequired: false,
      endpoint: 'hargatrucking',
      label: 'HARGA TRUCKING',
      singleColumn: true,
      pageSize: 20,
      disabled: mode === 'view' || mode === 'delete' ? true : false,
      postData: 'keterangan',
      dataToPost: 'id'
    }
  ];

  const lookupPropsEMKL = [
    {
      columns: [{ key: 'nama', name: 'NAMA' }],
      labelLookup: 'EMKL LAIN LOOKUP',
      required: false,
      selectedRequired: false,
      endpoint: 'emkl',
      label: 'EMKL',
      singleColumn: true,
      pageSize: 20,
      disabled: mode === 'view' || mode === 'delete' ? true : false,
      postData: 'nama',
      dataToPost: 'id'
    }
  ];

  const lookupPropsDaftarBL = [
    {
      columns: [{ key: 'nama', name: 'NAMA' }],
      labelLookup: 'DAFTAR BL LOOKUP',
      required: false,
      selectedRequired: false,
      endpoint: 'daftarbl',
      label: 'DAFTAR BL',
      singleColumn: true,
      pageSize: 20,
      disabled: mode === 'view' || mode === 'delete' ? true : false,
      postData: 'nama',
      dataToPost: 'id'
    }
  ];

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      // Fungsi untuk menangani pergerakan fokus berdasarkan tombol
      // Jika popOverDate ada nilainya, jangan lakukan apa-apa
      if (openName) {
        return;
      }

      const form = formRef.current;

      if (!form) return;

      const inputs = Array.from(
        form.querySelectorAll('input, select, textarea, button')
      ).filter(
        (element) =>
          element.id !== 'image-dropzone' &&
          element.tagName !== 'BUTTON' &&
          !element.hasAttribute('readonly') // Pengecualian jika input readonly
      ) as HTMLElement[]; // Ambil semua input dalam form kecuali button dan readonly inputs

      const focusedElement = document.activeElement as HTMLElement;

      // Cek apakah elemen yang difokuskan adalah dropzone
      const isImageDropzone =
        document.querySelector('input#image-dropzone') === focusedElement;
      const isFileInput =
        document.querySelector('input#file-input') === focusedElement;

      if (isImageDropzone || isFileInput) return; // Jangan pindah fokus jika elemen fokus adalah dropzone atau input file

      let nextElement: HTMLElement | null = null;

      if (event.key === 'ArrowDown' || event.key === 'Tab') {
        nextElement = getNextFocusableElement(inputs, focusedElement, 'down');
        if (event.key === 'Tab') {
          event.preventDefault(); // Cegah default tab behavior jika ingin mengontrol pergerakan fokus
        }
      } else if (
        event.key === 'ArrowUp' ||
        (event.shiftKey && event.key === 'Tab')
      ) {
        nextElement = getNextFocusableElement(inputs, focusedElement, 'up');
      }
      // Jika ditemukan input selanjutnya, pindahkan fokus
      if (nextElement) {
        nextElement.focus();
      }
    };

    // Fungsi untuk mendapatkan elemen input selanjutnya berdasarkan arah (down atau up)
    const getNextFocusableElement = (
      inputs: HTMLElement[],
      currentElement: HTMLElement,
      direction: 'up' | 'down'
    ): HTMLElement | null => {
      const index = Array.from(inputs).indexOf(currentElement as any);

      if (direction === 'down') {
        // Jika sudah di input terakhir, tidak perlu pindah fokus
        if (index === inputs.length - 1) {
          return null; // Tidak ada elemen selanjutnya
        }
        return inputs[index + 1]; // Fokus pindah ke input setelahnya
      } else {
        return inputs[index - 1]; // Fokus pindah ke input sebelumnya
      }
    };

    // Menambahkan event listener untuk keydown
    document.addEventListener('keydown', handleKeyDown);

    // Membersihkan event listener ketika komponen tidak lagi digunakan
    return () => {
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [openName]); // Tambahkan popOverDate sebagai dependensi

  useEffect(() => {
    if (mode === 'add') {
      setReloadInformation(false);
      forms.setValue('tglbukti', fmt(todayDate));
    }
  }, [popOver, mode]);

  return (
    <Dialog open={popOver && !openForm} onOpenChange={setPopOver}>
      <DialogTitle hidden={true}>Title</DialogTitle>
      <DialogContent className="flex h-full min-w-full flex-col overflow-hidden border border-border bg-background">
        <div className="flex items-center justify-between bg-background-form-header px-2 py-2">
          <h2 className="text-sm font-semibold">
            {mode === 'add'
              ? 'Add Booking Orderan Muatan'
              : mode === 'edit'
              ? 'Edit Booking Orderan Muatan'
              : mode === 'delete'
              ? 'Delete Booking Orderan Muatan'
              : 'View Booking Orderan Muatan'}
          </h2>
          <div
            className="cursor-pointer rounded-md border border-zinc-200 bg-red-500 p-0 hover:bg-red-400"
            onClick={() => {
              setPopOver(false);
              handleClose();
            }}
          >
            <IoMdClose className="h-5 w-5 font-bold text-white" />
          </div>
        </div>
        <div className="h-full flex-1 overflow-y-auto bg-background-card px-2">
          <div className="min-h-full bg-background-card px-5 pb-10 pt-3">
            <Form {...forms}>
              <form
                ref={formRef}
                onSubmit={onSubmit}
                className="flex flex-col gap-6"
              >
                <div
                  // className="flex h-[100%] flex-col gap-2 lg:gap-3"
                  className="grid grid-cols-2 gap-x-10 gap-y-2 lg:gap-x-14"
                >
                  <div className="flex flex-col gap-4">
                    <FormField
                      name="nobukti"
                      control={forms.control}
                      render={({ field }) => (
                        <FormItem className="w-full lg:flex-row lg:items-center">
                          <FormLabel className="text-sm font-semibold">
                            NO BUKTI
                          </FormLabel>
                          <div className="mt-2 w-full lg:w-full">
                            <FormControl>
                              <Input
                                {...field}
                                value={field.value ?? ''}
                                type="text"
                                disabled={true}
                                readOnly={mode === 'view' || mode === 'delete'}
                              />
                            </FormControl>
                            <FormMessage />
                          </div>
                        </FormItem>
                      )}
                    />

                    <FormField
                      name="tglbukti"
                      control={forms.control}
                      render={({ field }) => (
                        <FormItem className="w-full lg:flex-row lg:items-center">
                          <FormLabel
                            required={true}
                            className="text-sm font-semibold"
                          >
                            TGL BUKTI
                          </FormLabel>
                          <div className="mt-2 w-full lg:w-full">
                            <FormControl>
                              <InputDatePicker
                                value={field.value}
                                onChange={field.onChange}
                                showCalendar={mode == 'add' || mode == 'edit'}
                                disabled={mode == 'delete' || mode == 'view'}
                                onSelect={(date) => {
                                  forms.setValue('tglbukti', date);
                                  forms.setValue('tgljatuhtempo', date);
                                }}
                              />
                            </FormControl>
                            <FormMessage />
                          </div>
                        </FormItem>
                      )}
                    />

                    <div className="w-full lg:flex-row lg:items-center">
                      <div className="w-full lg:w-[full]">
                        <FormLabel
                          required={true}
                          className="text-sm font-semibold"
                        >
                          JENIS ORDERAN
                        </FormLabel>
                      </div>
                      <div className="mt-2 w-full lg:w-full">
                        {lookUpJenisOrderan.map((props, index) => (
                          <LookUp
                            key={index}
                            {...props}
                            disabled={true}
                            lookupValue={(value: any) => {
                              forms.setValue(
                                'jenisorder_id',
                                String(value ?? '')
                              );
                            }}
                            name="jenisorder_id"
                            forms={forms}
                            lookupNama={JENISORDERMUATANNAMA}
                          />
                        ))}
                      </div>
                    </div>

                    <div className="w-full lg:flex-row lg:items-center">
                      <div className="w-full lg:w-[full]">
                        <FormLabel
                          required={true}
                          className="text-sm font-semibold"
                        >
                          CONTAINER
                        </FormLabel>
                      </div>
                      <div className="mt-2 w-full lg:w-full">
                        {lookupPropsContainer.map((props, index) => (
                          <LookUp
                            key={index}
                            {...props}
                            lookupValue={(value: any) => {
                              forms.setValue(
                                'container_id',
                                String(value ?? '')
                              );
                            }}
                            onSelectRow={(val) => {
                              forms.setValue('container_nama', val?.nama);
                            }}
                            onClear={() => {
                              forms.setValue('container_nama', '');
                            }}
                            name="container_id"
                            forms={forms}
                            lookupNama={forms.getValues('container_nama')}
                          />
                        ))}
                      </div>
                    </div>

                    <div className="w-full lg:flex-row lg:items-center">
                      <div className="w-full lg:w-[full]">
                        <FormLabel
                          required={true}
                          className="text-sm font-semibold"
                        >
                          SHIPPER
                        </FormLabel>
                      </div>
                      <div className="mt-2 w-full lg:w-full">
                        {lookupPropsShipper.map((props, index) => (
                          <LookUp
                            key={index}
                            {...props}
                            lookupValue={(value: any) => {
                              forms.setValue('shipper_id', String(value ?? ''));
                            }}
                            onSelectRow={(val) => {
                              forms.setValue('shipper_nama', val?.nama);
                            }}
                            onClear={() => {
                              forms.setValue('shipper_nama', '');
                            }}
                            name="shipper_id"
                            forms={forms}
                            lookupNama={forms.getValues('shipper_nama')}
                          />
                        ))}
                      </div>
                    </div>

                    <div className="w-full lg:flex-row lg:items-center">
                      <div className="w-full lg:w-[full]">
                        <FormLabel
                          required={true}
                          className="text-sm font-semibold"
                        >
                          TUJUAN KAPAL
                        </FormLabel>
                      </div>
                      <div className="mt-2 w-full lg:w-full">
                        {lookupPropsTujuanKapal.map((props, index) => (
                          <LookUp
                            key={index}
                            {...props}
                            lookupValue={(value: any) => {
                              forms.setValue(
                                'tujuankapal_id',
                                String(value ?? '')
                              );
                            }}
                            onSelectRow={(val) => {
                              forms.setValue('tujuankapal_nama', val?.nama);
                            }}
                            onClear={() => {
                              forms.setValue('tujuankapal_nama', '');
                            }}
                            name="tujuankapal_id"
                            forms={forms}
                            lookupNama={forms.getValues('tujuankapal_nama')}
                          />
                        ))}
                      </div>
                    </div>

                    <div className="w-full lg:flex-row lg:items-center">
                      <div className="w-full lg:w-[full]">
                        <FormLabel
                          required={true}
                          className="text-sm font-semibold"
                        >
                          MARKETING
                        </FormLabel>
                      </div>
                      <div className="mt-2 w-full lg:w-full">
                        {lookupPropsMarketing.map((props, index) => (
                          <LookUp
                            key={index}
                            {...props}
                            lookupValue={(value: any) => {
                              forms.setValue(
                                'marketing_id',
                                String(value ?? '')
                              );
                            }}
                            onSelectRow={(val) => {
                              forms.setValue('marketing_nama', val?.nama);
                            }}
                            onClear={() => {
                              forms.setValue('marketing_nama', '');
                            }}
                            name="marketing_id"
                            forms={forms}
                            lookupNama={forms.getValues('marketing_nama')}
                          />
                        ))}
                      </div>
                    </div>

                    <FormField
                      name="keterangan"
                      control={forms.control}
                      render={({ field }) => (
                        <FormItem className="w-full lg:flex-row lg:items-center">
                          <FormLabel
                            required={true}
                            className="text-sm font-semibold"
                          >
                            keterangan
                          </FormLabel>
                          <div className="mt-2 w-full lg:w-full">
                            <FormControl>
                              <Input
                                {...field}
                                value={field.value ?? ''}
                                type="text"
                                readOnly={mode === 'view' || mode === 'delete'}
                              />
                            </FormControl>
                            <FormMessage />
                          </div>
                        </FormItem>
                      )}
                    />

                    <div className="w-full lg:flex-row lg:items-center">
                      <div className="w-full lg:w-[full]">
                        <FormLabel className="text-sm font-semibold">
                          SCHEDULE
                        </FormLabel>
                      </div>
                      <div className="mt-2 w-full lg:w-full">
                        {lookupPropsSchedule.map((props, index) => (
                          <LookUp
                            key={index}
                            {...props}
                            lookupValue={(value: any) => {
                              forms.setValue(
                                'schedule_id',
                                String(value ?? '')
                              );
                            }}
                            onSelectRow={(val) => {
                              setReloadInformation(true);
                              forms.setValue('schedule_nama', val?.kapal_nama);
                              setClosing(val?.tglclosing);
                              setPelayaran(val?.pelayaran_nama);
                              setTglBerangkat(val?.tglberangkat);
                              setKapal(val?.kapal_nama);
                              setTujuanKapal(val?.tujuankapal_nama);
                            }}
                            onClear={() => {
                              setReloadInformation(false);
                              forms.setValue('schedule_nama', '');
                            }}
                            name="schedule_id"
                            forms={forms}
                            lookupNama={forms.getValues('schedule_nama')}
                          />
                        ))}
                      </div>
                    </div>

                    {reloadInformation && (
                      <div className="w-full border-2 border-gray-200 p-2 lg:flex-row lg:items-center">
                        <div className="w-full lg:w-[full]">
                          <FormLabel className="text-sm font-semibold text-gray-400">
                            INFORMATION
                          </FormLabel>
                        </div>
                        <div className="mt-4 grid grid-cols-2 gap-3">
                          <div>
                            <FormLabel className="text-sm font-semibold">
                              Closing
                            </FormLabel>
                            <InputDateTimePicker
                              value={closing}
                              showCalendar={false}
                              disabled={true}
                              showTime // aktifkan 12h + AM/PM
                            />
                          </div>
                          <div>
                            <FormLabel className="text-sm font-semibold">
                              Pelayaran
                            </FormLabel>
                            <Input value={pelayaran} disabled={true} />
                          </div>
                          <div>
                            <FormLabel className="text-sm font-semibold">
                              Tgl Berangkat
                            </FormLabel>
                            <InputDatePicker
                              value={tglBerangkat}
                              disabled={true}
                            />
                          </div>
                          <div>
                            <FormLabel className="text-sm font-semibold">
                              Kapal
                            </FormLabel>
                            <Input value={kapal} disabled={true} />
                          </div>
                          <div>
                            <FormLabel className="text-sm font-semibold">
                              Tujuan Kapal
                            </FormLabel>
                            <Input value={tujuanKapal} disabled={true} />
                          </div>
                        </div>
                      </div>
                    )}

                    <div className="w-full lg:flex-row lg:items-center">
                      <div className="w-full lg:w-[full]">
                        <FormLabel className="text-sm font-semibold">
                          CONTAINER PELAYARAN
                        </FormLabel>
                      </div>
                      <div className="mt-2 w-full lg:w-full">
                        {lookupPropsPelayaran.map((props, index) => (
                          <LookUp
                            key={index}
                            {...props}
                            lookupValue={(value: any) => {
                              forms.setValue(
                                'pelayarancontainer_id',
                                String(value ?? '')
                              );
                            }}
                            onSelectRow={(val) => {
                              forms.setValue(
                                'pelayarancontainer_nama',
                                val?.nama
                              );
                            }}
                            onClear={() => {
                              forms.setValue('pelayarancontainer_nama', '');
                            }}
                            name="pelayarancontainer_id"
                            forms={forms}
                            lookupNama={forms.getValues(
                              'pelayarancontainer_nama'
                            )}
                          />
                        ))}
                      </div>
                    </div>

                    <div className="w-full lg:flex-row lg:items-center">
                      <div className="w-full lg:w-[full]">
                        <FormLabel
                          required={true}
                          className="text-sm font-semibold"
                        >
                          JENIS MUATAN
                        </FormLabel>
                      </div>
                      <div className="mt-2 w-full lg:w-full">
                        {lookupPropsJenisMuatan.map((props, index) => (
                          <LookUp
                            key={index}
                            {...props}
                            lookupValue={(value: any) => {
                              forms.setValue(
                                'jenismuatan_id',
                                String(value ?? '')
                              );
                            }}
                            onSelectRow={(val) => {
                              forms.setValue('jenismuatan_nama', val?.nama);
                            }}
                            onClear={() => {
                              forms.setValue('jenismuatan_nama', '');
                            }}
                            name="jenismuatan_id"
                            forms={forms}
                            lookupNama={forms.getValues('jenismuatan_nama')}
                          />
                        ))}
                      </div>
                    </div>

                    <div className="w-full lg:flex-row lg:items-center">
                      <div className="w-full lg:w-[full]">
                        <FormLabel
                          required={true}
                          className="text-sm font-semibold"
                        >
                          SANDAR KAPAL
                        </FormLabel>
                      </div>
                      <div className="mt-2 w-full lg:w-full">
                        {lookupPropsSandarKapal.map((props, index) => (
                          <LookUp
                            key={index}
                            {...props}
                            lookupValue={(value: any) => {
                              forms.setValue(
                                'sandarkapal_id',
                                String(value ?? '')
                              );
                            }}
                            onSelectRow={(val) => {
                              forms.setValue('sandarkapal_nama', val?.nama);
                            }}
                            onClear={() => {
                              forms.setValue('sandarkapal_nama', '');
                            }}
                            name="sandarkapal_id"
                            forms={forms}
                            lookupNama={forms.getValues('sandarkapal_nama')}
                          />
                        ))}
                      </div>
                    </div>

                    <div className="w-full lg:flex-row lg:items-center">
                      <div className="w-full lg:w-[full]">
                        <FormLabel className="text-sm font-semibold">
                          STATUS TRADO LUAR
                        </FormLabel>
                      </div>
                      <div className="mt-2 w-full lg:w-full">
                        {lookupPropsStatusTradoLuar.map((props, index) => (
                          <LookUp
                            key={index}
                            {...props}
                            lookupValue={(value: any) => {
                              forms.setValue('tradoluar', String(value ?? ''));
                            }}
                            onSelectRow={(val) => {
                              forms.setValue('tradoluar_nama', val?.text);
                            }}
                            onClear={() => {
                              forms.setValue('tradoluar_nama', '');
                            }}
                            name="tradoluar"
                            forms={forms}
                            lookupNama={forms.getValues('tradoluar_nama')}
                          />
                        ))}
                      </div>
                    </div>

                    {forms.getValues('tradoluar') ==
                    STATUSDATAPENDUKUNGTIDAK ? (
                      <div className="w-full lg:flex-row lg:items-center">
                        <div className="w-full lg:w-[full]">
                          <FormLabel className="text-sm font-semibold">
                            no polisi
                          </FormLabel>
                        </div>
                        <div className="mt-2 w-full lg:w-full">
                          {lookupPropsTrado.map((props, index) => (
                            <LookUp
                              key={index}
                              {...props}
                              lookupValue={(value: any) => {
                                forms.setValue('nopolisi', value);
                              }}
                              onSelectRow={(val: any) => {
                                forms.setValue('nopolisi_nama', val?.nama);
                              }}
                              onClear={() => {
                                forms.setValue('nopolisi_nama', '');
                              }}
                              name="nopolisi"
                              forms={forms}
                              lookupNama={forms.getValues('nopolisi_nama')}
                            />
                          ))}
                        </div>
                      </div>
                    ) : (
                      <FormField
                        name="nopolisi"
                        control={forms.control}
                        render={({ field }) => (
                          <FormItem className="w-full lg:flex-row lg:items-center">
                            <FormLabel className="text-sm font-semibold">
                              no polisi
                            </FormLabel>
                            <div className="mt-2 w-full lg:w-full">
                              <FormControl>
                                <Input
                                  {...field}
                                  value={field.value ?? ''}
                                  type="text"
                                  readOnly={
                                    mode === 'view' || mode === 'delete'
                                  }
                                />
                              </FormControl>
                              <FormMessage />
                            </div>
                          </FormItem>
                        )}
                      />
                    )}

                    {forms.getValues('tradoluar') ==
                    STATUSDATAPENDUKUNGTIDAK ? (
                      <div className="w-full lg:flex-row lg:items-center">
                        <div className="w-full lg:w-[full]">
                          <FormLabel className="text-sm font-semibold">
                            GANDENGAN
                          </FormLabel>
                        </div>
                        <div className="mt-2 w-full lg:w-full">
                          {lookupPropsGandengan.map((props, index) => (
                            <LookUp
                              key={index}
                              {...props}
                              lookupValue={(value: any) => {
                                forms.setValue('gandengan', value);
                              }}
                              onSelectRow={(val: any) => {
                                forms.setValue('gandengan_nama', val?.nama);
                              }}
                              onClear={() => {
                                forms.setValue('gandengan_nama', '');
                              }}
                              name="gandengan"
                              forms={forms}
                              lookupNama={forms.getValues('gandengan_nama')}
                            />
                          ))}
                        </div>
                      </div>
                    ) : (
                      <FormField
                        name="gandengan"
                        control={forms.control}
                        render={({ field }) => (
                          <FormItem className="w-full lg:flex-row lg:items-center">
                            <FormLabel className="text-sm font-semibold">
                              gandengan
                            </FormLabel>
                            <div className="mt-2 w-full lg:w-full">
                              <FormControl>
                                <Input
                                  {...field}
                                  value={field.value ?? ''}
                                  type="text"
                                  readOnly={
                                    mode === 'view' || mode === 'delete'
                                  }
                                />
                              </FormControl>
                              <FormMessage />
                            </div>
                          </FormItem>
                        )}
                      />
                    )}

                    <FormField
                      name="nosp"
                      control={forms.control}
                      render={({ field }) => (
                        <FormItem className="w-full lg:flex-row lg:items-center">
                          <FormLabel className="text-sm font-semibold">
                            no sp
                          </FormLabel>
                          <div className="mt-2 w-full lg:w-full">
                            <FormControl>
                              <Input
                                {...field}
                                value={field.value ?? ''}
                                type="text"
                                readOnly={mode === 'view' || mode === 'delete'}
                              />
                            </FormControl>
                            <FormMessage />
                          </div>
                        </FormItem>
                      )}
                    />
                  </div>

                  <div className="flex flex-col gap-4">
                    <FormField
                      name="nocontainer"
                      control={forms.control}
                      render={({ field }) => (
                        <FormItem className="w-full lg:flex-row lg:items-center">
                          <FormLabel className="text-sm font-semibold">
                            no container
                          </FormLabel>
                          <div className="mt-2 w-full lg:w-full">
                            <FormControl>
                              <Input
                                {...field}
                                value={field.value ?? ''}
                                type="text"
                                readOnly={mode === 'view' || mode === 'delete'}
                              />
                            </FormControl>
                            <FormMessage />
                          </div>
                        </FormItem>
                      )}
                    />

                    <FormField
                      name="noseal"
                      control={forms.control}
                      render={({ field }) => (
                        <FormItem className="w-full lg:flex-row lg:items-center">
                          <FormLabel className="text-sm font-semibold">
                            no seal
                          </FormLabel>
                          <div className="mt-2 w-full lg:w-full">
                            <FormControl>
                              <Input
                                {...field}
                                value={field.value ?? ''}
                                type="text"
                                readOnly={mode === 'view' || mode === 'delete'}
                              />
                            </FormControl>
                            <FormMessage />
                          </div>
                        </FormItem>
                      )}
                    />

                    <div className="w-full lg:flex-row lg:items-center">
                      <div className="w-full lg:w-[full]">
                        <FormLabel className="text-sm font-semibold">
                          LOKASI STUFFING
                        </FormLabel>
                      </div>
                      <div className="mt-2 w-full lg:w-full">
                        {lookupPropsHargaTrucking.map((props, index) => (
                          <LookUp
                            key={index}
                            {...props}
                            lookupValue={(value: any) => {
                              forms.setValue(
                                'lokasistuffing',
                                String(value ?? '')
                              );
                            }}
                            onSelectRow={(val) => {
                              forms.setValue(
                                'lokasistuffing_nama',
                                val?.keterangan
                              );
                            }}
                            onClear={() => {
                              forms.setValue('lokasistuffing_nama', '');
                            }}
                            name="lokasistuffing"
                            forms={forms}
                            lookupNama={forms.getValues('lokasistuffing_nama')}
                          />
                        ))}
                      </div>
                    </div>

                    <FormField
                      name="nominalstuffing"
                      control={forms.control}
                      render={({ field }) => (
                        <FormItem className="w-full lg:flex-row lg:items-center">
                          <FormLabel className="text-sm font-semibold text-gray-700 dark:text-gray-200">
                            NOMINAL STUFFING
                          </FormLabel>
                          <div className="mt-2 w-full lg:w-full">
                            <FormControl>
                              <InputCurrency
                                value={field.value}
                                onValueChange={(val) => {
                                  field.onChange(val);
                                }}
                                readOnly={mode === 'view' || mode === 'delete'}
                              />
                            </FormControl>
                            <FormMessage />
                          </div>
                        </FormItem>
                      )}
                    />

                    <div className="w-full lg:flex-row lg:items-center">
                      <div className="w-full lg:w-[full]">
                        <FormLabel className="text-sm font-semibold">
                          EMKL LAIN
                        </FormLabel>
                      </div>
                      <div className="mt-2 w-full lg:w-full">
                        {lookupPropsEMKL.map((props, index) => (
                          <LookUp
                            key={index}
                            {...props}
                            lookupValue={(value: any) => {
                              forms.setValue('emkl_id', String(value ?? ''));
                            }}
                            onSelectRow={(val) => {
                              forms.setValue('emkllain_nama', val?.nama);
                            }}
                            onClear={() => {
                              forms.setValue('emkllain_nama', '');
                            }}
                            name="emkl_id"
                            forms={forms}
                            lookupNama={forms.getValues('emkllain_nama')}
                          />
                        ))}
                      </div>
                    </div>

                    <FormField
                      name="asalmuatan"
                      control={forms.control}
                      render={({ field }) => (
                        <FormItem className="w-full lg:flex-row lg:items-center">
                          <FormLabel
                            required={true}
                            className="text-sm font-semibold"
                          >
                            asal muatan
                          </FormLabel>
                          <div className="mt-2 w-full lg:w-full">
                            <FormControl>
                              <Input
                                {...field}
                                value={field.value ?? ''}
                                type="text"
                                readOnly={mode === 'view' || mode === 'delete'}
                              />
                            </FormControl>
                            <FormMessage />
                          </div>
                        </FormItem>
                      )}
                    />

                    <div className="w-full lg:flex-row lg:items-center">
                      <div className="w-full lg:w-[full]">
                        <FormLabel className="text-sm font-semibold">
                          DAFTAR BL
                        </FormLabel>
                      </div>
                      <div className="mt-2 w-full lg:w-full">
                        {lookupPropsDaftarBL.map((props, index) => (
                          <LookUp
                            key={index}
                            {...props}
                            lookupValue={(value: any) => {
                              forms.setValue(
                                'daftarbl_id',
                                String(value ?? '')
                              );
                            }}
                            onSelectRow={(val) => {
                              forms.setValue('daftarbl_nama', val?.nama);
                            }}
                            onClear={() => {
                              forms.setValue('daftarbl_nama', '');
                            }}
                            name="daftarbl_id"
                            forms={forms}
                            lookupNama={forms.getValues('daftarbl_nama')}
                          />
                        ))}
                      </div>
                    </div>

                    <FormField
                      name="comodity"
                      control={forms.control}
                      render={({ field }) => (
                        <FormItem className="w-full lg:flex-row lg:items-center">
                          <FormLabel className="text-sm font-semibold">
                            comodity
                          </FormLabel>
                          <div className="mt-2 w-full lg:w-full">
                            <FormControl>
                              <Input
                                {...field}
                                value={field.value ?? ''}
                                type="text"
                                readOnly={mode === 'view' || mode === 'delete'}
                              />
                            </FormControl>
                            <FormMessage />
                          </div>
                        </FormItem>
                      )}
                    />

                    <div className="w-full lg:flex-row lg:items-center">
                      <div className="w-full lg:w-[full]">
                        <FormLabel className="text-sm font-semibold">
                          STATUS PISAH BL
                        </FormLabel>
                      </div>
                      <div className="mt-2 w-full lg:w-full">
                        {lookupPropsStatusPisahBl.map((props, index) => (
                          <LookUp
                            key={index}
                            {...props}
                            lookupValue={(value: any) => {
                              forms.setValue('pisahbl', String(value ?? ''));
                            }}
                            onSelectRow={(val) => {
                              forms.setValue('pisahbl_nama', val?.text);
                            }}
                            onClear={() => {
                              forms.setValue('pisahbl_nama', '');
                            }}
                            name="pisahbl"
                            forms={forms}
                            lookupNama={forms.getValues('pisahbl_nama')}
                          />
                        ))}
                      </div>
                    </div>

                    <div className="w-full lg:flex-row lg:items-center">
                      <div className="w-full lg:w-[full]">
                        <FormLabel className="text-sm font-semibold">
                          STATUS JOB PTD
                        </FormLabel>
                      </div>
                      <div className="mt-2 w-full lg:w-full">
                        {lookupPropsStatusJobPtd.map((props, index) => (
                          <LookUp
                            key={index}
                            {...props}
                            lookupValue={(value: any) => {
                              forms.setValue('jobptd', String(value ?? ''));
                            }}
                            onSelectRow={(val) => {
                              forms.setValue('jobptd_nama', val?.text);
                            }}
                            onClear={() => {
                              forms.setValue('jobptd_nama', '');
                            }}
                            name="jobptd"
                            forms={forms}
                            lookupNama={forms.getValues('jobptd_nama')}
                          />
                        ))}
                      </div>
                    </div>

                    <div className="w-full lg:flex-row lg:items-center">
                      <div className="w-full lg:w-[full]">
                        <FormLabel className="text-sm font-semibold">
                          STATUS TRANSIT
                        </FormLabel>
                      </div>
                      <div className="mt-2 w-full lg:w-full">
                        {lookupPropsStatusTransit.map((props, index) => (
                          <LookUp
                            key={index}
                            {...props}
                            lookupValue={(value: any) => {
                              forms.setValue('transit', String(value ?? ''));
                            }}
                            onSelectRow={(val) => {
                              forms.setValue('transit_nama', val?.text);
                            }}
                            onClear={() => {
                              forms.setValue('transit_nama', '');
                            }}
                            name="transit"
                            forms={forms}
                            lookupNama={forms.getValues('transit_nama')}
                          />
                        ))}
                      </div>
                    </div>

                    <div className="w-full lg:flex-row lg:items-center">
                      <div className="w-full lg:w-[full]">
                        <FormLabel className="text-sm font-semibold">
                          STATUS STUFFING DEPO
                        </FormLabel>
                      </div>
                      <div className="mt-2 w-full lg:w-full">
                        {lookupPropsStatusStuffingDepo.map((props, index) => (
                          <LookUp
                            key={index}
                            {...props}
                            lookupValue={(value: any) => {
                              forms.setValue(
                                'stuffingdepo',
                                String(value ?? '')
                              );
                            }}
                            onSelectRow={(val) => {
                              forms.setValue('stuffingdepo_nama', val?.text);
                            }}
                            onClear={() => {
                              forms.setValue('stuffingdepo_nama', '');
                            }}
                            name="stuffingdepo"
                            forms={forms}
                            lookupNama={forms.getValues('stuffingdepo_nama')}
                          />
                        ))}
                      </div>
                    </div>

                    <div className="w-full lg:flex-row lg:items-center">
                      <div className="w-full lg:w-[full]">
                        <FormLabel className="text-sm font-semibold">
                          STATUS OPEN DOOR
                        </FormLabel>
                      </div>
                      <div className="mt-2 w-full lg:w-full">
                        {lookupPropsStatusOpenDoor.map((props, index) => (
                          <LookUp
                            key={index}
                            {...props}
                            lookupValue={(value: any) => {
                              forms.setValue('opendoor', String(value ?? ''));
                            }}
                            onSelectRow={(val) => {
                              forms.setValue('opendoor_nama', val?.text);
                            }}
                            onClear={() => {
                              forms.setValue('opendoor_nama', '');
                            }}
                            name="opendoor"
                            forms={forms}
                            lookupNama={forms.getValues('opendoor_nama')}
                          />
                        ))}
                      </div>
                    </div>

                    <div className="w-full lg:flex-row lg:items-center">
                      <div className="w-full lg:w-[full]">
                        <FormLabel className="text-sm font-semibold">
                          STATUS BATAL MUAT
                        </FormLabel>
                      </div>
                      <div className="mt-2 w-full lg:w-full">
                        {lookupPropsStatusBatalMuat.map((props, index) => (
                          <LookUp
                            key={index}
                            {...props}
                            lookupValue={(value: any) => {
                              forms.setValue('batalmuat', String(value ?? ''));
                            }}
                            onSelectRow={(val) => {
                              forms.setValue('batalmuat_nama', val?.text);
                            }}
                            onClear={() => {
                              forms.setValue('batalmuat_nama', '');
                            }}
                            name="batalmuat"
                            forms={forms}
                            lookupNama={forms.getValues('batalmuat_nama')}
                          />
                        ))}
                      </div>
                    </div>

                    <div className="w-full lg:flex-row lg:items-center">
                      <div className="w-full lg:w-[full]">
                        <FormLabel className="text-sm font-semibold">
                          STATUS SOC
                        </FormLabel>
                      </div>
                      <div className="mt-2 w-full lg:w-full">
                        {lookupPropsStatusSoc.map((props, index) => (
                          <LookUp
                            key={index}
                            {...props}
                            lookupValue={(value: any) => {
                              forms.setValue('soc', String(value ?? ''));
                            }}
                            onSelectRow={(val) => {
                              forms.setValue('soc_nama', val?.text);
                            }}
                            onClear={() => {
                              forms.setValue('soc_nama', '');
                            }}
                            name="soc"
                            forms={forms}
                            lookupNama={forms.getValues('soc_nama')}
                          />
                        ))}
                      </div>
                    </div>

                    <div className="w-full lg:flex-row lg:items-center">
                      <div className="w-full lg:w-[full]">
                        <FormLabel className="text-sm font-semibold">
                          STATUS PENGURUSAN DOOR EKSPEDISI LAIN
                        </FormLabel>
                      </div>
                      <div className="mt-2 w-full lg:w-full">
                        {lookupPropsStatusPengurusan.map((props, index) => (
                          <LookUp
                            key={index}
                            {...props}
                            lookupValue={(value: any) => {
                              forms.setValue(
                                'pengurusandoorekspedisilain',
                                String(value ?? '')
                              );
                            }}
                            onSelectRow={(val) => {
                              forms.setValue(
                                'pengurusandoorekspedisilain_nama',
                                val?.text
                              );
                            }}
                            onClear={() => {
                              forms.setValue(
                                'pengurusandoorekspedisilain_nama',
                                ''
                              );
                            }}
                            name="pengurusandoorekspedisilain"
                            forms={forms}
                            lookupNama={forms.getValues(
                              'pengurusandoorekspedisilain_nama'
                            )}
                          />
                        ))}
                      </div>
                    </div>
                  </div>
                </div>

                {/* Ringkasan validasi — di dalam form, di bawah inputan, supaya
                    bisa dibaca sambil memperbaiki. Bukan alert modal yang harus
                    ditutup dulu dan pesannya hilang. */}
                {(() => {
                  const daftar = ratakanError(forms.formState.errors);
                  if (daftar.length === 0) return null;
                  return (
                    <div
                      id="ringkasan-validasi-booking"
                      className="mt-4 rounded-sm border border-red-500 bg-red-50 p-3 dark:bg-red-950"
                    >
                      <p className="mb-2 text-sm font-semibold text-red-700 dark:text-red-300">
                        DATA BELUM LENGKAP ({daftar.length})
                      </p>
                      <ul className="list-inside list-disc space-y-1">
                        {daftar.map((e) => (
                          <li
                            key={e.jalur}
                            className="text-xs text-red-700 dark:text-red-300"
                          >
                            <span className="font-semibold uppercase">
                              {labelJalur(e.jalur)}
                            </span>
                            : {e.pesan}
                          </li>
                        ))}
                      </ul>
                    </div>
                  );
                })()}
              </form>
            </Form>
          </div>
        </div>
        <FormFooterButtons
          mode={mode}
          onSave={() => {
            onSubmit(false);
            dispatch(setSubmitClicked(true));
          }}
          onSaveAndAdd={() => {
            onSubmit(true);
            dispatch(setSubmitClicked(true));
            setReloadInformation(false);
          }}
          onCancel={handleClose}
          isLoadingCreate={isLoadingCreate}
          isLoadingUpdate={isLoadingUpdate}
          isLoadingDelete={isLoadingDelete}
        />
      </DialogContent>
    </Dialog>
  );
};

export default FormBookingMuatan;
