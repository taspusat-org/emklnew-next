import { useRef } from 'react';
import { useDispatch } from 'react-redux';
import { UseFormReturn, useFormState } from 'react-hook-form';
import { IoMdClose } from 'react-icons/io';
import { Dialog, DialogContent, DialogTitle } from '@/components/ui/dialog';
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage
} from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import LookUp from '@/components/custom-ui/LookUp';
import InputCurrency from '@/components/custom-ui/InputCurrency';
import FormFooterButtons from '@/components/custom-ui/FormFooterButtons';
import { setSubmitClicked } from '@/lib/store/lookupSlice/lookupSlice';
import { useFormError } from '@/lib/hooks/formErrorContext';
import { AsalKapalInput } from '@/lib/validations/asalkapal.validation';

interface FormAsalKapalProps {
  popOver: boolean;
  setPopOver: (value: boolean) => void;
  forms: UseFormReturn<AsalKapalInput>;
  onSubmit: (keepOpenModal: boolean) => void;
  mode: string;
  handleClose: () => void;
  isLoadingCreate: boolean;
  isLoadingUpdate: boolean;
  isLoadingDelete: boolean;
}

type LookupField = 'cabang_id' | 'container_id' | 'statusaktif';
type LookupTextField = 'cabang' | 'container' | 'text';

const FormAsalKapal = ({
  popOver,
  setPopOver,
  forms,
  onSubmit,
  mode,
  handleClose,
  isLoadingCreate,
  isLoadingUpdate,
  isLoadingDelete
}: FormAsalKapalProps) => {
  const formRef = useRef<HTMLFormElement | null>(null);
  const dispatch = useDispatch();
  const readOnly = mode === 'view' || mode === 'delete';
  // Berlangganan error zod agar LookUp menampilkan pesan wajib walau kotaknya
  // berisi teks tetapi id di baliknya kosong.
  const { errors } = useFormState({ control: forms.control });
  const { errors: serverErrors } = useFormError();

  const setLookupValue = (field: LookupField, id: unknown) => {
    forms.setValue(field, id == null ? '' : String(id), {
      shouldValidate: forms.formState.isSubmitted
    });
  };

  const setLookupText = (field: LookupTextField, text: unknown) => {
    forms.setValue(field, text == null ? '' : String(text));
  };

  const lookupError = (field: LookupField) =>
    (errors[field]?.message as string | undefined) ?? serverErrors[field];

  return (
    <Dialog open={popOver} onOpenChange={setPopOver}>
      <DialogTitle hidden={true}>Title</DialogTitle>
      <DialogContent
        aria-describedby={undefined}
        className="flex h-full min-w-full flex-col overflow-hidden border border-border bg-background"
      >
        <div className="flex items-center justify-between bg-background-form-header px-2 py-2">
          <h2 className="text-sm font-semibold">
            {mode === 'add'
              ? 'Add Asal Kapal'
              : mode === 'edit'
              ? 'Edit Asal Kapal'
              : mode === 'delete'
              ? 'Delete Asal Kapal'
              : 'View Asal Kapal'}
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
                  <div className="flex w-full flex-col justify-between lg:flex-row lg:items-center">
                    <div className="w-full lg:w-[15%]">
                      <FormLabel
                        required={true}
                        className="text-sm font-semibold"
                      >
                        CABANG
                      </FormLabel>
                    </div>
                    <div className="w-full lg:w-[85%]">
                      <LookUp
                        columns={[{ key: 'nama', name: 'NAMA' }]}
                        labelLookup="CABANG LOOKUP"
                        required={true}
                        selectedRequired={false}
                        endpoint="cabang"
                        label="CABANG"
                        singleColumn={true}
                        pageSize={20}
                        showOnButton={true}
                        postData="nama"
                        dataToPost="id"
                        lookupValue={(id) => setLookupValue('cabang_id', id)}
                        onSelectRow={(row) =>
                          setLookupText('cabang', row?.nama)
                        }
                        inputLookupValue={forms.getValues('cabang_id')}
                        lookupNama={forms.getValues('cabang') ?? undefined}
                        errorMessage={lookupError('cabang_id')}
                        disabled={readOnly}
                      />
                    </div>
                  </div>

                  <FormField
                    name="keterangan"
                    control={forms.control}
                    render={({ field }) => (
                      <FormItem className="flex w-full flex-col justify-between lg:flex-row lg:items-center">
                        <FormLabel
                          required={true}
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
                              readOnly={readOnly}
                            />
                          </FormControl>
                          <FormMessage />
                        </div>
                      </FormItem>
                    )}
                  />

                  <FormField
                    name="nominal"
                    control={forms.control}
                    render={({ field }) => (
                      <FormItem className="flex w-full flex-col justify-between lg:flex-row lg:items-center">
                        <FormLabel
                          required={true}
                          className="font-semibold lg:w-[15%]"
                        >
                          NOMINAL
                        </FormLabel>
                        <div className="flex flex-col lg:w-[85%]">
                          <FormControl>
                            <InputCurrency
                              value={field.value ?? ''}
                              readOnly={readOnly}
                              onValueChange={(value) => field.onChange(value)}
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
                        required={true}
                        className="text-sm font-semibold"
                      >
                        CONTAINER
                      </FormLabel>
                    </div>
                    <div className="w-full lg:w-[85%]">
                      <LookUp
                        columns={[{ key: 'nama', name: 'NAMA' }]}
                        labelLookup="CONTAINER LOOKUP"
                        required={true}
                        selectedRequired={false}
                        endpoint="container"
                        label="CONTAINER"
                        singleColumn={true}
                        pageSize={20}
                        showOnButton={true}
                        postData="nama"
                        dataToPost="id"
                        lookupValue={(id) => setLookupValue('container_id', id)}
                        onSelectRow={(row) =>
                          setLookupText('container', row?.nama)
                        }
                        inputLookupValue={forms.getValues('container_id')}
                        lookupNama={forms.getValues('container') ?? undefined}
                        errorMessage={lookupError('container_id')}
                        disabled={readOnly}
                      />
                    </div>
                  </div>

                  <div className="flex w-full flex-col justify-between lg:flex-row lg:items-center">
                    <div className="w-full lg:w-[15%]">
                      <FormLabel
                        required={true}
                        className="text-sm font-semibold"
                      >
                        STATUS AKTIF
                      </FormLabel>
                    </div>
                    <div className="w-full lg:w-[85%]">
                      <LookUp
                        columns={[{ key: 'text', name: 'STATUS' }]}
                        labelLookup="STATUS AKTIF LOOKUP"
                        required={true}
                        selectedRequired={false}
                        endpoint="parameter?grp=status+aktif"
                        label="STATUS AKTIF"
                        singleColumn={true}
                        pageSize={20}
                        showOnButton={true}
                        postData="text"
                        dataToPost="id"
                        lookupValue={(id) => setLookupValue('statusaktif', id)}
                        onSelectRow={(row) => setLookupText('text', row?.text)}
                        inputLookupValue={forms.getValues('statusaktif')}
                        lookupNama={forms.getValues('text') ?? undefined}
                        errorMessage={lookupError('statusaktif')}
                        disabled={readOnly}
                      />
                    </div>
                  </div>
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

export default FormAsalKapal;
