import '@testing-library/jest-dom';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Provider } from 'react-redux';
import { configureStore } from '@reduxjs/toolkit';
import FormRelasi from '../FormRelasi';
import { relasiSchema, RelasiInput } from '@/lib/validations/relasi.validation';
import lookupReducer from '@/lib/store/lookupSlice/lookupSlice';
import { FormErrorProvider } from '@/lib/hooks/formErrorContext';

interface MockLookUpProps {
  label: string;
  reduxKey?: string;
  dataToPost?: string;
  disabled?: boolean;
  errorMessage?: string;
  lookupValue?: (id: string | null) => void;
  onSelectRow?: (row: Record<string, string>) => void;
  onClear?: () => void;
}

// LookUp asli butuh API & redux lookup; mock meneruskan pilihan baris ke
// callback form, menampilkan errorMessage, dan meniru tombol clear.
jest.mock('@/components/custom-ui/LookUp', () => {
  return function MockLookUp({
    label,
    reduxKey,
    dataToPost,
    disabled,
    errorMessage,
    lookupValue,
    onSelectRow,
    onClear
  }: MockLookUpProps) {
    const value = dataToPost === 'coa' ? `COA-${label}` : `ID-${label}`;
    return (
      <div data-testid={`lookup-${label}`} data-redux-key={reduxKey ?? ''}>
        <button
          type="button"
          data-testid={`lookup-button-${label}`}
          disabled={disabled}
          onClick={() => {
            lookupValue?.(value);
            onSelectRow?.({
              id: value,
              coa: value,
              keterangancoa: `KET ${label}`,
              nama: `NAMA ${label}`,
              text: `TEXT ${label}`
            });
          }}
        >
          Select {label}
        </button>
        <button
          type="button"
          data-testid={`lookup-clear-${label}`}
          disabled={disabled}
          onClick={() => {
            lookupValue?.(null);
            onClear?.();
          }}
        >
          Clear {label}
        </button>
        {errorMessage ? <p>{errorMessage}</p> : null}
      </div>
    );
  };
});

const createMockStore = () =>
  configureStore({
    reducer: { lookup: lookupReducer }
  });

const EMPTY_VALUES: RelasiInput = {
  nama: '',
  statusrelasi: '',
  statusrelasi_text: '',
  coagiro: '',
  coagiro_ket: '',
  coapiutang: '',
  coapiutang_ket: '',
  coahutang: '',
  coahutang_ket: '',
  statustitip: '',
  statustitip_text: '',
  titipcabang_id: '',
  titipcabang: '',
  alamat: '',
  npwp: '',
  namapajak: '',
  alamatpajak: '',
  statusaktif: '',
  statusaktif_text: ''
};

interface WrapperProps {
  mode?: string;
  defaultValues?: Partial<RelasiInput>;
  onValid?: jest.Mock;
  handleClose?: jest.Mock;
  setPopOver?: jest.Mock;
  isLoadingCreate?: boolean;
  isLoadingUpdate?: boolean;
  isLoadingDelete?: boolean;
}

const FormRelasiWrapper = ({
  mode = 'add',
  defaultValues = {},
  onValid = jest.fn(),
  handleClose = jest.fn(),
  setPopOver = jest.fn(),
  isLoadingCreate = false,
  isLoadingUpdate = false,
  isLoadingDelete = false
}: WrapperProps) => {
  const forms = useForm<RelasiInput>({
    resolver: zodResolver(relasiSchema),
    defaultValues: { ...EMPTY_VALUES, ...defaultValues },
    mode: 'onSubmit'
  });

  // Sama seperti grid: validasi zod dulu, onValid hanya dipanggil bila lolos.
  const onSubmit = (keepOpenModal: boolean) =>
    forms.handleSubmit((data) => onValid(keepOpenModal, data))();

  return (
    <Provider store={createMockStore()}>
      <FormErrorProvider>
        <FormRelasi
          popOver={true}
          setPopOver={setPopOver}
          forms={forms}
          onSubmit={onSubmit}
          mode={mode}
          handleClose={handleClose}
          isLoadingCreate={isLoadingCreate}
          isLoadingUpdate={isLoadingUpdate}
          isLoadingDelete={isLoadingDelete}
        />
      </FormErrorProvider>
    </Provider>
  );
};

const validData: Partial<RelasiInput> = {
  nama: 'PT. CONTOH',
  statusrelasi: 'SR-1',
  statusrelasi_text: 'EMKL',
  alamat: 'JL. GATOT SUBROTO',
  npwp: '01.234.567.8-901.000',
  statusaktif: 'SA-1',
  statusaktif_text: 'AKTIF'
};

const LOOKUPS = [
  'STATUS RELASI',
  'COA GIRO',
  'COA PIUTANG',
  'COA HUTANG',
  'STATUS TITIP',
  'TITIP CABANG',
  'STATUS AKTIF'
];

// FormFooterButtons menggarisbawahi huruf shortcut (<span>S</span>AVE),
// jadi accessible name-nya dibandingkan tanpa spasi.
const stripSpaces = (s: string) => s.replace(/\s+/g, '');
const byBtn = (label: string) => (name: string) =>
  stripSpaces(name) === stripSpaces(label);
const getBtn = (label: string) =>
  screen.getByRole('button', { name: byBtn(label) });
const queryBtn = (label: string) =>
  screen.queryByRole('button', { name: byBtn(label) });
const saveButton = () => getBtn('SAVE');
// Label wajib diberi tanda '*', jadi dicocokkan dengan regex berjangkar.
const input = (label: RegExp) =>
  screen.getByLabelText(label) as HTMLInputElement;
const namaInput = () => input(/^NAMA\s*\*?$/i);
const alamatInput = () => input(/^ALAMAT$/i);
const npwpInput = () => input(/^NPWP$/i);
const namaPajakInput = () => input(/^NAMA PAJAK$/i);
const alamatPajakInput = () => input(/^ALAMAT PAJAK$/i);

describe('FormRelasi', () => {
  describe('Rendering', () => {
    test('renders all fields', () => {
      render(<FormRelasiWrapper />);

      expect(screen.getByText('Add Relasi')).toBeInTheDocument();
      expect(namaInput()).toBeInTheDocument();
      expect(alamatInput()).toBeInTheDocument();
      expect(npwpInput()).toBeInTheDocument();
      expect(namaPajakInput()).toBeInTheDocument();
      expect(alamatPajakInput()).toBeInTheDocument();
      LOOKUPS.forEach((label) => {
        expect(screen.getByTestId(`lookup-${label}`)).toBeInTheDocument();
      });
    });

    test('status titip reads the STATUS NILAI lookup data', () => {
      render(<FormRelasiWrapper />);
      expect(screen.getByTestId('lookup-STATUS TITIP')).toHaveAttribute(
        'data-redux-key',
        'STATUS NILAI'
      );
    });

    test('renders the title for each mode', () => {
      const { rerender } = render(<FormRelasiWrapper mode="add" />);
      expect(screen.getByText('Add Relasi')).toBeInTheDocument();

      rerender(<FormRelasiWrapper mode="edit" />);
      expect(screen.getByText('Edit Relasi')).toBeInTheDocument();

      rerender(<FormRelasiWrapper mode="delete" />);
      expect(screen.getByText('Delete Relasi')).toBeInTheDocument();

      rerender(<FormRelasiWrapper mode="view" />);
      expect(screen.getByText('View Relasi')).toBeInTheDocument();
    });

    test('shows SAVE & ADD only in add mode', () => {
      const { rerender } = render(<FormRelasiWrapper mode="add" />);
      expect(getBtn('SAVE & ADD')).toBeInTheDocument();

      rerender(<FormRelasiWrapper mode="edit" />);
      expect(queryBtn('SAVE & ADD')).not.toBeInTheDocument();
    });

    test('shows DELETE button in delete mode', () => {
      render(<FormRelasiWrapper mode="delete" />);
      expect(getBtn('DELETE')).toBeInTheDocument();
    });
  });

  describe('Validation', () => {
    test('shows every required error on empty submit', async () => {
      const onValid = jest.fn();
      render(<FormRelasiWrapper onValid={onValid} />);

      await userEvent.click(saveButton());

      await waitFor(() => {
        expect(screen.getByText('NAMA WAJIB DIISI')).toBeInTheDocument();
        expect(
          screen.getByText('STATUS RELASI WAJIB DIISI')
        ).toBeInTheDocument();
        expect(
          screen.getByText('STATUS AKTIF WAJIB DIISI')
        ).toBeInTheDocument();
      });
      expect(onValid).not.toHaveBeenCalled();
    });

    test('rejects a whitespace-only NAMA', async () => {
      const onValid = jest.fn();
      render(
        <FormRelasiWrapper
          defaultValues={{ ...validData, nama: '   ' }}
          onValid={onValid}
        />
      );

      await userEvent.click(saveButton());

      await waitFor(() => {
        expect(screen.getByText('NAMA WAJIB DIISI')).toBeInTheDocument();
      });
      expect(onValid).not.toHaveBeenCalled();
    });

    test('accepts valid data without the optional lookups', async () => {
      const onValid = jest.fn();
      render(<FormRelasiWrapper defaultValues={validData} onValid={onValid} />);

      await userEvent.click(saveButton());

      await waitFor(() => {
        expect(onValid).toHaveBeenCalledWith(
          false,
          expect.objectContaining({
            nama: 'PT. CONTOH',
            statusrelasi: 'SR-1',
            statusaktif: 'SA-1',
            coagiro: '',
            statustitip: '',
            titipcabang_id: ''
          })
        );
      });
    });

    test('clears a lookup error once a row is picked', async () => {
      render(<FormRelasiWrapper />);

      await userEvent.click(saveButton());
      await waitFor(() => {
        expect(
          screen.getByText('STATUS RELASI WAJIB DIISI')
        ).toBeInTheDocument();
      });

      await userEvent.click(screen.getByTestId('lookup-button-STATUS RELASI'));

      await waitFor(() => {
        expect(
          screen.queryByText('STATUS RELASI WAJIB DIISI')
        ).not.toBeInTheDocument();
      });
    });
  });

  describe('Modes', () => {
    test('pre-fills data in edit mode', () => {
      render(<FormRelasiWrapper mode="edit" defaultValues={validData} />);

      expect(namaInput().value).toBe('PT. CONTOH');
      expect(alamatInput().value).toBe('JL. GATOT SUBROTO');
      expect(npwpInput().value).toBe('01.234.567.8-901.000');
    });

    test('keeps inputs editable in add mode', () => {
      render(<FormRelasiWrapper mode="add" />);
      expect(namaInput()).not.toHaveAttribute('readonly');
      LOOKUPS.forEach((label) => {
        expect(screen.getByTestId(`lookup-button-${label}`)).toBeEnabled();
      });
    });

    test.each(['view', 'delete'])('locks every field in %s mode', (mode) => {
      render(<FormRelasiWrapper mode={mode} />);

      [
        namaInput(),
        alamatInput(),
        npwpInput(),
        namaPajakInput(),
        alamatPajakInput()
      ].forEach((el) => expect(el).toHaveAttribute('readonly'));
      LOOKUPS.forEach((label) => {
        expect(screen.getByTestId(`lookup-button-${label}`)).toBeDisabled();
      });
    });

    test('disables SAVE in view mode', () => {
      render(<FormRelasiWrapper mode="view" />);
      expect(saveButton()).toBeDisabled();
    });
  });

  describe('Buttons', () => {
    test('SAVE submits with keepOpenModal = false', async () => {
      const onValid = jest.fn();
      render(<FormRelasiWrapper defaultValues={validData} onValid={onValid} />);

      await userEvent.click(saveButton());

      await waitFor(() => {
        expect(onValid).toHaveBeenCalledWith(false, expect.any(Object));
      });
    });

    test('SAVE & ADD submits with keepOpenModal = true', async () => {
      const onValid = jest.fn();
      render(<FormRelasiWrapper defaultValues={validData} onValid={onValid} />);

      await userEvent.click(getBtn('SAVE & ADD'));

      await waitFor(() => {
        expect(onValid).toHaveBeenCalledWith(true, expect.any(Object));
      });
    });

    test('Cancel calls handleClose', async () => {
      const handleClose = jest.fn();
      render(<FormRelasiWrapper handleClose={handleClose} />);

      await userEvent.click(getBtn('Cancel'));
      expect(handleClose).toHaveBeenCalled();
    });

    test('close icon closes the dialog', async () => {
      const handleClose = jest.fn();
      const setPopOver = jest.fn();
      render(
        <FormRelasiWrapper handleClose={handleClose} setPopOver={setPopOver} />
      );

      const closeIcon = screen
        .getByText('Add Relasi')
        .parentElement?.querySelector('div[class*="cursor-pointer"]');
      expect(closeIcon).toBeTruthy();
      await userEvent.click(closeIcon as Element);

      expect(setPopOver).toHaveBeenCalledWith(false);
      expect(handleClose).toHaveBeenCalled();
    });
  });

  describe('Loading states', () => {
    test('marks SAVE non-interactive while creating', () => {
      render(<FormRelasiWrapper isLoadingCreate={true} />);
      expect(saveButton()).toHaveClass('pointer-events-none');
    });

    test('marks SAVE non-interactive while updating', () => {
      render(<FormRelasiWrapper mode="edit" isLoadingUpdate={true} />);
      expect(saveButton()).toHaveClass('pointer-events-none');
    });

    test('marks DELETE non-interactive while deleting', () => {
      render(<FormRelasiWrapper mode="delete" isLoadingDelete={true} />);
      expect(getBtn('DELETE')).toHaveClass('pointer-events-none');
    });
  });

  describe('Integration', () => {
    test('submits the values picked through every input', async () => {
      const onValid = jest.fn();
      render(<FormRelasiWrapper onValid={onValid} />);

      await userEvent.type(namaInput(), 'PT. BARU');
      for (const label of LOOKUPS) {
        await userEvent.click(screen.getByTestId(`lookup-button-${label}`));
      }
      await userEvent.type(alamatInput(), 'JL. MERDEKA');
      await userEvent.type(npwpInput(), '123');
      await userEvent.type(namaPajakInput(), 'PT. BARU PAJAK');
      await userEvent.type(alamatPajakInput(), 'JL. PAJAK');

      await userEvent.click(saveButton());

      await waitFor(() => {
        expect(onValid).toHaveBeenCalledWith(
          false,
          expect.objectContaining({
            nama: 'PT. BARU',
            statusrelasi: 'ID-STATUS RELASI',
            statusrelasi_text: 'TEXT STATUS RELASI',
            coagiro: 'COA-COA GIRO',
            coagiro_ket: 'KET COA GIRO',
            coapiutang: 'COA-COA PIUTANG',
            coapiutang_ket: 'KET COA PIUTANG',
            coahutang: 'COA-COA HUTANG',
            coahutang_ket: 'KET COA HUTANG',
            statustitip: 'ID-STATUS TITIP',
            statustitip_text: 'TEXT STATUS TITIP',
            titipcabang_id: 'ID-TITIP CABANG',
            titipcabang: 'NAMA TITIP CABANG',
            alamat: 'JL. MERDEKA',
            npwp: '123',
            namapajak: 'PT. BARU PAJAK',
            alamatpajak: 'JL. PAJAK',
            statusaktif: 'ID-STATUS AKTIF',
            statusaktif_text: 'TEXT STATUS AKTIF'
          })
        );
      });
    });

    test('clearing an optional lookup empties its id and text', async () => {
      const onValid = jest.fn();
      render(
        <FormRelasiWrapper
          defaultValues={{
            ...validData,
            coagiro: '1101',
            coagiro_ket: 'KAS',
            titipcabang_id: 'CB-1',
            titipcabang: 'MEDAN'
          }}
          onValid={onValid}
        />
      );

      await userEvent.click(screen.getByTestId('lookup-clear-COA GIRO'));
      await userEvent.click(screen.getByTestId('lookup-clear-TITIP CABANG'));
      await userEvent.click(saveButton());

      await waitFor(() => {
        expect(onValid).toHaveBeenCalledWith(
          false,
          expect.objectContaining({
            coagiro: '',
            coagiro_ket: '',
            titipcabang_id: '',
            titipcabang: ''
          })
        );
      });
    });
  });
});
