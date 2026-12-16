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
import FormFooterButtons from '@/components/custom-ui/FormFooterButtons';
import { setSubmitClicked } from '@/lib/store/lookupSlice/lookupSlice';
import { useFormError } from '@/lib/hooks/formErrorContext';
import { AkuntansiInput } from '@/lib/validations/akuntansi.validation';

interface FormAkuntansiProps {
  popOver: boolean;
  setPopOver: (value: boolean) => void;
  forms: UseFormReturn<AkuntansiInput>;
  onSubmit: (keepOpenModal: boolean) => void;
  mode: string;
  handleClose: () => void;
  isLoadingCreate: boolean;
  isLoadingUpdate: boolean;
  isLoadingDelete: boolean;
}

const FormAkuntansi = ({
  popOver,
  setPopOver,
  forms,
  onSubmit,
  mode,
  handleClose,
  isLoadingCreate,
  isLoadingUpdate,
  isLoadingDelete
}: FormAkuntansiProps) => {
  const formRef = useRef<HTMLFormElement | null>(null);
  const dispatch = useDispatch();
  const readOnly = mode === 'view' || mode === 'delete';
  // Berlangganan error zod agar LookUp menampilkan pesan wajib walau kotaknya
  // berisi teks tetapi id di baliknya kosong.
  const { errors } = useFormState({ control: forms.control });
  const { errors: serverErrors } = useFormError();

  const statusAktifError =
    (errors.statusaktif?.message as string | undefined) ??
    serverErrors.statusaktif;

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
              ? 'Add Akuntansi'
              : mode === 'edit'
              ? 'Edit Akuntansi'
              : mode === 'delete'
              ? 'Delete Akuntansi'
              : 'View Akuntansi'}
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
                          required={true}
                          className="font-semibold lg:w-[15%]"
                        >
                          NAMA
                        </FormLabel>
                        <div className="flex flex-col lg:w-[85%]">
                          <FormControl>
                            <Input
                              autoFocus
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
                        lookupValue={(id) =>
                          forms.setValue(
                            'statusaktif',
                            id == null ? '' : String(id),
                            { shouldValidate: forms.formState.isSubmitted }
                          )
                        }
                        onSelectRow={(row) =>
                          forms.setValue('text', row?.text ?? '')
                        }
                        inputLookupValue={forms.getValues('statusaktif')}
                        lookupNama={forms.getValues('text') ?? undefined}
                        errorMessage={statusAktifError}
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

export default FormAkuntansi;
