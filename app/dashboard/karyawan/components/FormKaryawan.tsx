import { Dialog, DialogContent, DialogTitle } from '@/components/ui/dialog';
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage
} from '@/components/ui/form';
import { useEffect, useRef, useState } from 'react';
import { useSelector, useDispatch } from 'react-redux';
import { RootState } from '@/lib/store/store';
import LookUp from '@/components/custom-ui/LookUp';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import InputNumeric from '@/components/custom-ui/InputNumeric';
import { IoMdClose } from 'react-icons/io';
import { setSubmitClicked } from '@/lib/store/lookupSlice/lookupSlice';
import FormFooterButtons from '@/components/custom-ui/FormFooterButtons';

interface FormKaryawanProps {
  popOver: boolean;
  setPopOver: (value: boolean) => void;
  forms: any;
  onSubmit: any;
  mode: any;
  handleClose: () => void;
  isLoadingCreate: boolean;
  isLoadingUpdate: boolean;
  isLoadingDelete: boolean;
}

const FormKaryawan = ({
  popOver,
  setPopOver,
  forms,
  onSubmit,
  mode,
  handleClose,
  isLoadingCreate,
  isLoadingUpdate,
  isLoadingDelete
}: FormKaryawanProps) => {
  const formRef = useRef<HTMLFormElement | null>(null);
  const openName = useSelector((state: RootState) => state.lookup.openName);
  const dispatch = useDispatch();
  return (
    <Dialog open={popOver} onOpenChange={setPopOver}>
      <DialogTitle hidden={true}>Title</DialogTitle>
      <DialogContent className="flex h-full min-w-full flex-col overflow-hidden border border-border bg-background">
        <div className="flex items-center justify-between bg-background-form-header px-2 py-2">
          <h2 className="text-sm font-semibold">
            {mode === 'add'
              ? 'Add Karyawan'
              : mode === 'edit'
              ? 'Edit Karyawan'
              : mode === 'delete'
              ? 'Delete Karyawan'
              : 'View Karyawan'}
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

        <div className="h-full flex-1 overflow-y-auto bg-background-card pl-1 pr-2">
          <div className="h-full bg-background-card px-5 py-3">
            <Form {...forms}>
              <form
                ref={formRef}
                onSubmit={(e) => {
                  e.preventDefault();
                  onSubmit(false);
                }}
                className="flex h-full flex-col gap-6"
              >
                <div className="flex h-[100%] flex-col gap-2 lg:gap-3">
                  <FormField
                    name="nama"
                    control={forms.control}
                    render={({ field }) => (
                      <FormItem className="flex w-full flex-col justify-between lg:flex-row lg:items-center">
                        <FormLabel
                          required={false}
                          className="font-semibold lg:w-[15%]"
                        >
                          NAMA
                        </FormLabel>
                        <div className="flex flex-col lg:w-[85%]">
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
                  <div className="flex w-full flex-col justify-between lg:flex-row lg:items-center">
                    <div className="w-full lg:w-[15%]">
                      <FormLabel
                        required={false}
                        className="text-sm font-semibold"
                      >
                        Jabatan
                      </FormLabel>
                    </div>
                    <div className="w-full lg:w-[85%]">
                      <LookUp
                        columns={[{ key: 'nama', name: 'NAMA' }]}
                        labelLookup="JABATAN LOOKUP"
                        required={false}
                        selectedRequired={false}
                        endpoint="jabatan"
                        label="JABATAN"
                        singleColumn={true}
                        pageSize={20}
                        showOnButton={true}
                        postData="nama"
                        dataToPost="id"
                        lookupValue={(id) => {
                          forms.setValue('jabatan_id', String(id ?? ''));
                        }}
                        onSelectRow={(val) =>
                          forms.setValue('jabatan_id_text', val?.nama)
                        }
                        lookupNama={forms.getValues('jabatan_id_text')}
                        disabled={mode === 'view' || mode === 'delete'}
                      />
                    </div>
                  </div>

                  <FormField
                    name="kodeabsen"
                    control={forms.control}
                    render={({ field }) => (
                      <FormItem className="flex w-full flex-col justify-between lg:flex-row lg:items-center">
                        <FormLabel
                          required={false}
                          className="font-semibold lg:w-[15%]"
                        >
                          KODEABSEN
                        </FormLabel>
                        <div className="flex flex-col lg:w-[85%]">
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

                  <div className="flex w-full flex-col justify-between lg:flex-row lg:items-center">
                    <div className="w-full lg:w-[15%]">
                      <FormLabel
                        required={false}
                        className="text-sm font-semibold"
                      >
                        Karyawan
                      </FormLabel>
                    </div>
                    <div className="w-full lg:w-[85%]">
                      <LookUp
                        columns={[{ key: 'id', name: 'ID' }]}
                        labelLookup="KARYAWAN LOOKUP"
                        required={false}
                        selectedRequired={false}
                        endpoint="karyawan/lookup-hr"
                        label="KARYAWAN"
                        singleColumn={true}
                        pageSize={20}
                        showOnButton={true}
                        postData="id"
                        dataToPost="id"
                        lookupValue={(id) => {
                          forms.setValue('karyawan_id', String(id ?? ''));
                        }}
                        lookupNama={forms.getValues('karyawan_id')}
                        disabled={mode === 'view' || mode === 'delete'}
                      />
                    </div>
                  </div>

                  <FormField
                    name="keterangan"
                    control={forms.control}
                    render={({ field }) => (
                      <FormItem className="flex w-full flex-col justify-between lg:flex-row lg:items-center">
                        <FormLabel
                          required={false}
                          className="font-semibold lg:w-[15%]"
                        >
                          KETERANGAN
                        </FormLabel>
                        <div className="flex flex-col lg:w-[85%]">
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

                  <div className="flex w-full flex-col justify-between lg:flex-row lg:items-center">
                    <div className="w-full lg:w-[15%]">
                      <FormLabel
                        required={false}
                        className="text-sm font-semibold"
                      >
                        Statusaktif
                      </FormLabel>
                    </div>
                    <div className="w-full lg:w-[85%]">
                      <LookUp
                        columns={[{ key: 'text', name: 'STATUS AKTIF' }]}
                        labelLookup="STATUSAKTIF LOOKUP"
                        required={false}
                        selectedRequired={false}
                        endpoint="parameter?grp=status+aktif"
                        label="STATUSAKTIF"
                        reduxKey="STATUS AKTIF"
                        singleColumn={true}
                        pageSize={20}
                        showOnButton={true}
                        postData="text"
                        dataToPost="id"
                        lookupValue={(id) => {
                          forms.setValue('statusaktif', String(id ?? ''));
                        }}
                        onSelectRow={(val) =>
                          forms.setValue('statusaktif_text', val?.text)
                        }
                        lookupNama={forms.getValues('statusaktif_text')}
                        disabled={mode === 'view' || mode === 'delete'}
                      />
                    </div>
                  </div>

                  <FormField
                    name="absen_id"
                    control={forms.control}
                    render={({ field }) => (
                      <FormItem className="flex w-full flex-col justify-between lg:flex-row lg:items-center">
                        <FormLabel
                          required={false}
                          className="font-semibold lg:w-[15%]"
                        >
                          ABSEN
                        </FormLabel>
                        <div className="flex flex-col lg:w-[85%]">
                          <FormControl>
                            <InputNumeric
                              value={field.value ?? ''}
                              onValueChange={(value) =>
                                field.onChange(value ?? '')
                              }
                              readOnly={mode === 'view' || mode === 'delete'}
                            />
                          </FormControl>
                          <FormMessage />
                        </div>
                      </FormItem>
                    )}
                  />
                </div>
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
          deleteMode={mode === 'delete'}
          onSaveAndAdd={() => {
            onSubmit(true);
            dispatch(setSubmitClicked(true));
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

export default FormKaryawan;
