import '@testing-library/jest-dom';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Provider } from 'react-redux';
import { configureStore } from '@reduxjs/toolkit';
import FormAkuntansi from '../FormAkuntansi';
import {
  akuntansiSchema,
  AkuntansiInput
} from '@/lib/validations/akuntansi.validation';
import lookupReducer from '@/lib/store/lookupSlice/lookupSlice';
import { FormErrorProvider } from '@/lib/hooks/formErrorContext';

interface MockLookUpProps {
  label: string;
  disabled?: boolean;
  errorMessage?: string;
  lookupValue?: (id: string) => void;
  onSelectRow?: (row: Record<string, string>) => void;
}

// LookUp asli butuh API & redux lookup; mock cukup meneruskan pilihan baris
// ke callback form dan menampilkan errorMessage-nya.
jest.mock('@/components/custom-ui/LookUp', () => {
  return function MockLookUp({
    label,
    disabled,
    errorMessage,
    lookupValue,
    onSelectRow
  }: MockLookUpProps) {
    return (
      <div data-testid={`lookup-${label}`}>
        <button
          type="button"
          data-testid={`lookup-button-${label}`}
          disabled={disabled}
          onClick={() => {
            lookupValue?.('1');
            onSelectRow?.({ id: '1', text: 'AKTIF' });
          }}
        >
          Select {label}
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

interface WrapperProps {
  mode?: string;
  defaultValues?: Partial<AkuntansiInput>;
  onValid?: jest.Mock;
  handleClose?: jest.Mock;
  setPopOver?: jest.Mock;
  isLoadingCreate?: boolean;
  isLoadingUpdate?: boolean;
  isLoadingDelete?: boolean;
}

const FormAkuntansiWrapper = ({
  mode = 'add',
  defaultValues = {},
  onValid = jest.fn(),
  handleClose = jest.fn(),
  setPopOver = jest.fn(),
  isLoadingCreate = false,
  isLoadingUpdate = false,
  isLoadingDelete = false
}: WrapperProps) => {
  const forms = useForm<AkuntansiInput>({
    resolver: zodResolver(akuntansiSchema),
    defaultValues: {
      nama: '',
      keterangan: '',
      statusaktif: '',
      text: '',
      ...defaultValues
    },
    mode: 'onSubmit'
  });

  // Sama seperti grid: validasi zod dulu, onValid hanya dipanggil bila lolos.
  const onSubmit = (keepOpenModal: boolean) =>
    forms.handleSubmit((data) => onValid(keepOpenModal, data))();

  return (
    <Provider store={createMockStore()}>
      <FormErrorProvider>
        <FormAkuntansi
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

const validData: Partial<AkuntansiInput> = {
  nama: 'HUTANG',
  keterangan: 'HUTANG USAHA',
  statusaktif: 'ST-1',
  text: 'AKTIF'
};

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
const namaInput = () => screen.getByLabelText(/NAMA/i) as HTMLInputElement;
const keteranganInput = () =>
  screen.getByLabelText(/KETERANGAN/i) as HTMLInputElement;

describe('FormAkuntansi', () => {
  describe('Rendering', () => {
    test('renders all fields', () => {
      render(<FormAkuntansiWrapper />);

      expect(screen.getByText('Add Akuntansi')).toBeInTheDocument();
      expect(namaInput()).toBeInTheDocument();
      expect(keteranganInput()).toBeInTheDocument();
      expect(screen.getByTestId('lookup-STATUS AKTIF')).toBeInTheDocument();
    });

    test('renders the title for each mode', () => {
      const { rerender } = render(<FormAkuntansiWrapper mode="add" />);
      expect(screen.getByText('Add Akuntansi')).toBeInTheDocument();

      rerender(<FormAkuntansiWrapper mode="edit" />);
      expect(screen.getByText('Edit Akuntansi')).toBeInTheDocument();

      rerender(<FormAkuntansiWrapper mode="delete" />);
      expect(screen.getByText('Delete Akuntansi')).toBeInTheDocument();

      rerender(<FormAkuntansiWrapper mode="view" />);
      expect(screen.getByText('View Akuntansi')).toBeInTheDocument();
    });

    test('shows SAVE & ADD only in add mode', () => {
      const { rerender } = render(<FormAkuntansiWrapper mode="add" />);
      expect(getBtn('SAVE & ADD')).toBeInTheDocument();

      rerender(<FormAkuntansiWrapper mode="edit" />);
      expect(queryBtn('SAVE & ADD')).not.toBeInTheDocument();
    });

    test('shows DELETE button in delete mode', () => {
      render(<FormAkuntansiWrapper mode="delete" />);
      expect(getBtn('DELETE')).toBeInTheDocument();
    });
  });

  describe('Validation', () => {
    test('shows every required error on empty submit', async () => {
      const onValid = jest.fn();
      render(<FormAkuntansiWrapper onValid={onValid} />);

      await userEvent.click(saveButton());

      await waitFor(() => {
        expect(screen.getByText('NAMA WAJIB DIISI')).toBeInTheDocument();
        expect(screen.getByText('KETERANGAN WAJIB DIISI')).toBeInTheDocument();
        expect(
          screen.getByText('STATUS AKTIF WAJIB DIISI')
        ).toBeInTheDocument();
      });
      expect(onValid).not.toHaveBeenCalled();
    });

    test('rejects a whitespace-only NAMA and KETERANGAN', async () => {
      const onValid = jest.fn();
      render(
        <FormAkuntansiWrapper
          defaultValues={{ ...validData, nama: '   ', keterangan: '   ' }}
          onValid={onValid}
        />
      );

      await userEvent.click(saveButton());

      await waitFor(() => {
        expect(screen.getByText('NAMA WAJIB DIISI')).toBeInTheDocument();
        expect(screen.getByText('KETERANGAN WAJIB DIISI')).toBeInTheDocument();
      });
      expect(onValid).not.toHaveBeenCalled();
    });

    test('accepts valid data', async () => {
      const onValid = jest.fn();
      render(
        <FormAkuntansiWrapper defaultValues={validData} onValid={onValid} />
      );

      await userEvent.click(saveButton());

      await waitFor(() => {
        expect(onValid).toHaveBeenCalledWith(
          false,
          expect.objectContaining({
            nama: 'HUTANG',
            keterangan: 'HUTANG USAHA',
            statusaktif: 'ST-1'
          })
        );
      });
    });

    test('clears the status aktif error once a row is picked', async () => {
      render(<FormAkuntansiWrapper />);

      await userEvent.click(saveButton());
      await waitFor(() => {
        expect(
          screen.getByText('STATUS AKTIF WAJIB DIISI')
        ).toBeInTheDocument();
      });

      await userEvent.click(screen.getByTestId('lookup-button-STATUS AKTIF'));

      await waitFor(() => {
        expect(
          screen.queryByText('STATUS AKTIF WAJIB DIISI')
        ).not.toBeInTheDocument();
      });
    });
  });

  describe('Modes', () => {
    test('pre-fills data in edit mode', () => {
      render(<FormAkuntansiWrapper mode="edit" defaultValues={validData} />);

      expect(namaInput().value).toBe('HUTANG');
      expect(keteranganInput().value).toBe('HUTANG USAHA');
    });

    test('keeps inputs editable in add mode', () => {
      render(<FormAkuntansiWrapper mode="add" />);
      expect(namaInput()).not.toHaveAttribute('readonly');
      expect(keteranganInput()).not.toHaveAttribute('readonly');
      expect(screen.getByTestId('lookup-button-STATUS AKTIF')).toBeEnabled();
    });

    test.each(['view', 'delete'])('locks every field in %s mode', (mode) => {
      render(<FormAkuntansiWrapper mode={mode} />);

      expect(namaInput()).toHaveAttribute('readonly');
      expect(keteranganInput()).toHaveAttribute('readonly');
      expect(screen.getByTestId('lookup-button-STATUS AKTIF')).toBeDisabled();
    });

    test('disables SAVE in view mode', () => {
      render(<FormAkuntansiWrapper mode="view" />);
      expect(saveButton()).toBeDisabled();
    });
  });

  describe('Buttons', () => {
    test('SAVE submits with keepOpenModal = false', async () => {
      const onValid = jest.fn();
      render(
        <FormAkuntansiWrapper defaultValues={validData} onValid={onValid} />
      );

      await userEvent.click(saveButton());

      await waitFor(() => {
        expect(onValid).toHaveBeenCalledWith(false, expect.any(Object));
      });
    });

    test('SAVE & ADD submits with keepOpenModal = true', async () => {
      const onValid = jest.fn();
      render(
        <FormAkuntansiWrapper defaultValues={validData} onValid={onValid} />
      );

      await userEvent.click(getBtn('SAVE & ADD'));

      await waitFor(() => {
        expect(onValid).toHaveBeenCalledWith(true, expect.any(Object));
      });
    });

    test('Alt+S saves and Alt+C cancels', async () => {
      const onValid = jest.fn();
      const handleClose = jest.fn();
      render(
        <FormAkuntansiWrapper
          defaultValues={validData}
          onValid={onValid}
          handleClose={handleClose}
        />
      );

      await userEvent.keyboard('{Alt>}s{/Alt}');
      await waitFor(() => {
        expect(onValid).toHaveBeenCalledWith(false, expect.any(Object));
      });

      await userEvent.keyboard('{Alt>}c{/Alt}');
      expect(handleClose).toHaveBeenCalled();
    });

    test('Alt+S is ignored in view mode', async () => {
      const onValid = jest.fn();
      render(
        <FormAkuntansiWrapper
          mode="view"
          defaultValues={validData}
          onValid={onValid}
        />
      );

      await userEvent.keyboard('{Alt>}s{/Alt}');
      await new Promise((resolve) => setTimeout(resolve, 0));
      expect(onValid).not.toHaveBeenCalled();
    });

    test('Cancel calls handleClose', async () => {
      const handleClose = jest.fn();
      render(<FormAkuntansiWrapper handleClose={handleClose} />);

      await userEvent.click(getBtn('Cancel'));
      expect(handleClose).toHaveBeenCalled();
    });

    test('close icon closes the dialog', async () => {
      const handleClose = jest.fn();
      const setPopOver = jest.fn();
      render(
        <FormAkuntansiWrapper
          handleClose={handleClose}
          setPopOver={setPopOver}
        />
      );

      const closeIcon = screen
        .getByText('Add Akuntansi')
        .parentElement?.querySelector('div[class*="cursor-pointer"]');
      expect(closeIcon).toBeTruthy();
      await userEvent.click(closeIcon as Element);

      expect(setPopOver).toHaveBeenCalledWith(false);
      expect(handleClose).toHaveBeenCalled();
    });
  });

  describe('Loading states', () => {
    test('marks SAVE non-interactive while creating', () => {
      render(<FormAkuntansiWrapper isLoadingCreate={true} />);
      expect(saveButton()).toHaveClass('pointer-events-none');
    });

    test('marks SAVE non-interactive while updating', () => {
      render(<FormAkuntansiWrapper mode="edit" isLoadingUpdate={true} />);
      expect(saveButton()).toHaveClass('pointer-events-none');
    });

    test('marks DELETE non-interactive while deleting', () => {
      render(<FormAkuntansiWrapper mode="delete" isLoadingDelete={true} />);
      expect(getBtn('DELETE')).toHaveClass('pointer-events-none');
    });
  });

  describe('Integration', () => {
    test('submits the values typed and picked through every input', async () => {
      const onValid = jest.fn();
      render(<FormAkuntansiWrapper onValid={onValid} />);

      await userEvent.type(namaInput(), 'PIUTANG');
      await userEvent.type(keteranganInput(), 'PIUTANG USAHA');
      await userEvent.click(screen.getByTestId('lookup-button-STATUS AKTIF'));

      await userEvent.click(saveButton());

      await waitFor(() => {
        expect(onValid).toHaveBeenCalledWith(
          false,
          expect.objectContaining({
            nama: 'PIUTANG',
            keterangan: 'PIUTANG USAHA',
            statusaktif: '1',
            text: 'AKTIF'
          })
        );
      });
    });
  });
});
