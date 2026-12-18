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
import { RelasiInput } from '@/lib/validations/relasi.validation';

interface FormRelasiProps {
  popOver: boolean;
  setPopOver: (value: boolean) => void;
  forms: UseFormReturn<RelasiInput>;
  onSubmit: (keepOpenModal: boolean) => void;
  mode: string;
  handleClose: () => void;
  isLoadingCreate: boolean;
  isLoadingUpdate: boolean;
  isLoadingDelete: boolean;
}

type LookupField =
  | 'statusrelasi'
  | 'coagiro'
  | 'coapiutang'
  | 'coahutang'
  | 'statustitip'
  | 'titipcabang_id'
  | 'statusaktif';
type LookupTextField =
  | 'statusrelasi_text'
  | 'coagiro_ket'
  | 'coapiutang_ket'
  | 'coahutang_ket'
  | 'statustitip_text'
  | 'titipcabang'
  | 'statusaktif_text';
type TextField = 'nama' | 'alamat' | 'npwp' | 'namapajak' | 'alamatpajak';

interface LookupRowProps {
  label: string;
  required?: boolean;
  children: React.ReactNode;
}

const LookupRow = ({ label, required = false, children }: LookupRowProps) => (
  <div className="flex w-full flex-col justify-between lg:flex-row lg:items-center">
    <div className="w-full lg:w-[15%]">
      <FormLabel required={required} className="text-sm font-semibold">
        {label}
      </FormLabel>
    </div>
    <div className="w-full lg:w-[85%]">{children}</div>
  </div>
);

const COA_COLUMNS = [
  { key: 'coa', name: 'COA' },
  { key: 'keterangancoa', name: 'KETERANGAN' }
];

const FormRelasi = ({
  popOver,
  setPopOver,
  forms,
  onSubmit,
  mode,
  handleClose,
  isLoadingCreate,
  isLoadingUpdate,
  isLoadingDelete
}: FormRelasiProps) => {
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

  const coaLookup = (
    field: 'coagiro' | 'coapiutang' | 'coahutang',
    label: string
  ) => {
    const textField = `${field}_ket` as const;
    return (
      <LookupRow label={label}>
        <LookUp
          columns={COA_COLUMNS}
          labelLookup={`${label} LOOKUP`}
          selectedRequired={false}
          endpoint="akunpusat"
          label={label}
          singleColumn={false}
          pageSize={20}
          showOnButton={true}
          postData="keterangancoa"
          dataToPost="coa"
          lookupValue={(id) => setLookupValue(field, id)}
          onSelectRow={(row) => setLookupText(textField, row?.keterangancoa)}
          onClear={() => setLookupText(textField, '')}
          inputLookupValue={forms.getValues(field) ?? undefined}
          lookupNama={forms.getValues(textField) ?? undefined}
          errorMessage={lookupError(field)}
          disabled={readOnly}
        />
      </LookupRow>
    );
  };

  const textField = (name: TextField, label: string, required = false) => (
    <FormField
      name={name}
      control={forms.control}
      render={({ field }) => (
        <FormItem className="flex w-full flex-col justify-between lg:flex-row lg:items-center">
          <FormLabel required={required} className="font-semibold lg:w-[15%]">
            {label}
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
  );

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
              ? 'Add Relasi'
              : mode === 'edit'
              ? 'Edit Relasi'
              : mode === 'delete'
              ? 'Delete Relasi'
              : 'View Relasi'}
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
                  {textField('nama', 'NAMA', true)}

                  <LookupRow label="STATUS RELASI" required={true}>
                    <LookUp
                      columns={[{ key: 'text', name: 'STATUS' }]}
                      labelLookup="STATUS RELASI LOOKUP"
                      required={true}
                      selectedRequired={false}
                      endpoint="parameter?grp=status+relasi"
                      label="STATUS RELASI"
                      singleColumn={true}
                      pageSize={20}
                      showOnButton={true}
                      postData="text"
                      dataToPost="id"
                      lookupValue={(id) => setLookupValue('statusrelasi', id)}
                      onSelectRow={(row) =>
                        setLookupText('statusrelasi_text', row?.text)
                      }
                      inputLookupValue={forms.getValues('statusrelasi')}
                      lookupNama={
                        forms.getValues('statusrelasi_text') ?? undefined
                      }
                      errorMessage={lookupError('statusrelasi')}
                      disabled={readOnly}
                    />
                  </LookupRow>

                  {coaLookup('coagiro', 'COA GIRO')}
                  {coaLookup('coapiutang', 'COA PIUTANG')}
                  {coaLookup('coahutang', 'COA HUTANG')}

                  <LookupRow label="STATUS TITIP">
                    <LookUp
                      columns={[{ key: 'text', name: 'STATUS' }]}
                      labelLookup="STATUS TITIP LOOKUP"
                      selectedRequired={false}
                      endpoint="parameter?grp=status+nilai"
                      label="STATUS TITIP"
                      reduxKey="STATUS NILAI"
                      singleColumn={true}
                      pageSize={20}
                      showOnButton={true}
                      postData="text"
                      dataToPost="id"
                      lookupValue={(id) => setLookupValue('statustitip', id)}
                      onSelectRow={(row) =>
                        setLookupText('statustitip_text', row?.text)
                      }
                      onClear={() => setLookupText('statustitip_text', '')}
                      inputLookupValue={
                        forms.getValues('statustitip') ?? undefined
                      }
                      lookupNama={
                        forms.getValues('statustitip_text') ?? undefined
                      }
                      errorMessage={lookupError('statustitip')}
                      disabled={readOnly}
                    />
                  </LookupRow>

                  <LookupRow label="TITIP CABANG">
                    <LookUp
                      columns={[{ key: 'nama', name: 'NAMA' }]}
                      labelLookup="TITIP CABANG LOOKUP"
                      selectedRequired={false}
                      endpoint="cabang"
                      label="TITIP CABANG"
                      singleColumn={true}
                      pageSize={20}
                      showOnButton={true}
                      postData="nama"
                      dataToPost="id"
                      lookupValue={(id) => setLookupValue('titipcabang_id', id)}
                      onSelectRow={(row) =>
                        setLookupText('titipcabang', row?.nama)
                      }
                      onClear={() => setLookupText('titipcabang', '')}
                      inputLookupValue={
                        forms.getValues('titipcabang_id') ?? undefined
                      }
                      lookupNama={forms.getValues('titipcabang') ?? undefined}
                      errorMessage={lookupError('titipcabang_id')}
                      disabled={readOnly}
                    />
                  </LookupRow>

                  {textField('alamat', 'ALAMAT')}
                  {textField('npwp', 'NPWP')}
                  {textField('namapajak', 'NAMA PAJAK')}
                  {textField('alamatpajak', 'ALAMAT PAJAK')}

                  <LookupRow label="STATUS AKTIF" required={true}>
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
                      onSelectRow={(row) =>
                        setLookupText('statusaktif_text', row?.text)
                      }
                      inputLookupValue={forms.getValues('statusaktif')}
                      lookupNama={
                        forms.getValues('statusaktif_text') ?? undefined
                      }
                      errorMessage={lookupError('statusaktif')}
                      disabled={readOnly}
                    />
                  </LookupRow>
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

export default FormRelasi;
