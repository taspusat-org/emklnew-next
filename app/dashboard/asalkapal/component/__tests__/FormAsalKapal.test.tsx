import '@testing-library/jest-dom';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Provider } from 'react-redux';
import { configureStore } from '@reduxjs/toolkit';
import FormAsalKapal from '../FormAsalKapal';
import {
  asalkapalSchema,
  AsalKapalInput
} from '@/lib/validations/asalkapal.validation';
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
            onSelectRow?.({ id: '1', nama: `${label} 1`, text: 'AKTIF' });
          }}
        >
          Select {label}
        </button>
        {errorMessage ? <p>{errorMessage}</p> : null}
      </div>
    );
  };
});

interface MockInputCurrencyProps {
  id?: string;
  value?: string;
  readOnly?: boolean;
  onValueChange?: (value: string) => void;
}

jest.mock('@/components/custom-ui/InputCurrency', () => {
  return function MockInputCurrency({
    id,
    value,
    readOnly,
    onValueChange
  }: MockInputCurrencyProps) {
    return (
      <input
        id={id}
        value={value ?? ''}
        readOnly={readOnly}
        onChange={(e) => onValueChange?.(e.target.value)}
      />
    );
  };
});

const createMockStore = () =>
  configureStore({
    reducer: { lookup: lookupReducer }
  });

interface WrapperProps {
  mode?: string;
  defaultValues?: Partial<AsalKapalInput>;
  onValid?: jest.Mock;
  handleClose?: jest.Mock;
  setPopOver?: jest.Mock;
  isLoadingCreate?: boolean;
  isLoadingUpdate?: boolean;
  isLoadingDelete?: boolean;
}

const FormAsalKapalWrapper = ({
  mode = 'add',
  defaultValues = {},
  onValid = jest.fn(),
  handleClose = jest.fn(),
  setPopOver = jest.fn(),
  isLoadingCreate = false,
  isLoadingUpdate = false,
  isLoadingDelete = false
}: WrapperProps) => {
  const forms = useForm<AsalKapalInput>({
    resolver: zodResolver(asalkapalSchema),
    defaultValues: {
      cabang_id: '',
      cabang: '',
      keterangan: '',
      nominal: '',
      container_id: '',
      container: '',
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
        <FormAsalKapal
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

const validData: Partial<AsalKapalInput> = {
  cabang_id: 'CB-1',
  cabang: 'MEDAN',
  keterangan: 'KAPAL DARI BELAWAN',
  nominal: '10,000.00',
  container_id: 'CT-1',
  container: '20 FT',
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
const keteranganInput = () =>
  screen.getByLabelText(/KETERANGAN/i) as HTMLInputElement;
const nominalInput = () =>
  screen.getByLabelText(/NOMINAL/i) as HTMLInputElement;

describe('FormAsalKapal', () => {
  describe('Rendering', () => {
    test('renders all fields', () => {
      render(<FormAsalKapalWrapper />);

      expect(screen.getByText('Add Asal Kapal')).toBeInTheDocument();
      expect(screen.getByTestId('lookup-CABANG')).toBeInTheDocument();
      expect(keteranganInput()).toBeInTheDocument();
      expect(nominalInput()).toBeInTheDocument();
      expect(screen.getByTestId('lookup-CONTAINER')).toBeInTheDocument();
      expect(screen.getByTestId('lookup-STATUS AKTIF')).toBeInTheDocument();
    });

    test('renders the title for each mode', () => {
      const { rerender } = render(<FormAsalKapalWrapper mode="add" />);
      expect(screen.getByText('Add Asal Kapal')).toBeInTheDocument();

      rerender(<FormAsalKapalWrapper mode="edit" />);
      expect(screen.getByText('Edit Asal Kapal')).toBeInTheDocument();

      rerender(<FormAsalKapalWrapper mode="delete" />);
      expect(screen.getByText('Delete Asal Kapal')).toBeInTheDocument();

      rerender(<FormAsalKapalWrapper mode="view" />);
      expect(screen.getByText('View Asal Kapal')).toBeInTheDocument();
    });

    test('shows SAVE & ADD only in add mode', () => {
      const { rerender } = render(<FormAsalKapalWrapper mode="add" />);
      expect(getBtn('SAVE & ADD')).toBeInTheDocument();

      rerender(<FormAsalKapalWrapper mode="edit" />);
      expect(queryBtn('SAVE & ADD')).not.toBeInTheDocument();
    });

    test('shows DELETE button in delete mode', () => {
      render(<FormAsalKapalWrapper mode="delete" />);
      expect(getBtn('DELETE')).toBeInTheDocument();
    });
  });

  describe('Validation', () => {
    test('shows every required error on empty submit', async () => {
      const onValid = jest.fn();
      render(<FormAsalKapalWrapper onValid={onValid} />);

      await userEvent.click(saveButton());

      await waitFor(() => {
        expect(screen.getByText('CABANG WAJIB DIISI')).toBeInTheDocument();
        expect(screen.getByText('KETERANGAN WAJIB DIISI')).toBeInTheDocument();
        expect(screen.getByText('NOMINAL WAJIB DIISI')).toBeInTheDocument();
        expect(screen.getByText('CONTAINER WAJIB DIISI')).toBeInTheDocument();
        expect(
          screen.getByText('STATUS AKTIF WAJIB DIISI')
        ).toBeInTheDocument();
      });
      expect(onValid).not.toHaveBeenCalled();
    });

    test('rejects a whitespace-only KETERANGAN', async () => {
      const onValid = jest.fn();
      render(
        <FormAsalKapalWrapper
          defaultValues={{ ...validData, keterangan: '   ' }}
          onValid={onValid}
        />
      );

      await userEvent.click(saveButton());

      await waitFor(() => {
        expect(screen.getByText('KETERANGAN WAJIB DIISI')).toBeInTheDocument();
      });
      expect(onValid).not.toHaveBeenCalled();
    });

    test('accepts valid data', async () => {
      const onValid = jest.fn();
      render(
        <FormAsalKapalWrapper defaultValues={validData} onValid={onValid} />
      );

      await userEvent.click(saveButton());

      await waitFor(() => {
        expect(onValid).toHaveBeenCalledWith(
          false,
          expect.objectContaining({
            cabang_id: 'CB-1',
            keterangan: 'KAPAL DARI BELAWAN',
            nominal: '10,000.00',
            container_id: 'CT-1',
            statusaktif: 'ST-1'
          })
        );
      });
    });

    test('clears a lookup error once a row is picked', async () => {
      render(<FormAsalKapalWrapper />);

      await userEvent.click(saveButton());
      await waitFor(() => {
        expect(screen.getByText('CABANG WAJIB DIISI')).toBeInTheDocument();
      });

      await userEvent.click(screen.getByTestId('lookup-button-CABANG'));

      await waitFor(() => {
        expect(
          screen.queryByText('CABANG WAJIB DIISI')
        ).not.toBeInTheDocument();
      });
    });
  });

  describe('Modes', () => {
    test('pre-fills data in edit mode', () => {
      render(<FormAsalKapalWrapper mode="edit" defaultValues={validData} />);

      expect(keteranganInput().value).toBe('KAPAL DARI BELAWAN');
      expect(nominalInput().value).toBe('10,000.00');
    });

    test('keeps inputs editable in add mode', () => {
      render(<FormAsalKapalWrapper mode="add" />);
      expect(keteranganInput()).not.toHaveAttribute('readonly');
      expect(nominalInput()).not.toHaveAttribute('readonly');
      expect(screen.getByTestId('lookup-button-CABANG')).toBeEnabled();
    });

    test.each(['view', 'delete'])('locks every field in %s mode', (mode) => {
      render(<FormAsalKapalWrapper mode={mode} />);

      expect(keteranganInput()).toHaveAttribute('readonly');
      expect(nominalInput()).toHaveAttribute('readonly');
      expect(screen.getByTestId('lookup-button-CABANG')).toBeDisabled();
      expect(screen.getByTestId('lookup-button-CONTAINER')).toBeDisabled();
      expect(screen.getByTestId('lookup-button-STATUS AKTIF')).toBeDisabled();
    });

    test('disables SAVE in view mode', () => {
      render(<FormAsalKapalWrapper mode="view" />);
      expect(saveButton()).toBeDisabled();
    });
  });

  describe('Buttons', () => {
    test('SAVE submits with keepOpenModal = false', async () => {
      const onValid = jest.fn();
      render(
        <FormAsalKapalWrapper defaultValues={validData} onValid={onValid} />
      );

      await userEvent.click(saveButton());

      await waitFor(() => {
        expect(onValid).toHaveBeenCalledWith(false, expect.any(Object));
      });
    });

    test('SAVE & ADD submits with keepOpenModal = true', async () => {
      const onValid = jest.fn();
      render(
        <FormAsalKapalWrapper defaultValues={validData} onValid={onValid} />
      );

      await userEvent.click(getBtn('SAVE & ADD'));

      await waitFor(() => {
        expect(onValid).toHaveBeenCalledWith(true, expect.any(Object));
      });
    });

    test('Cancel calls handleClose', async () => {
      const handleClose = jest.fn();
      render(<FormAsalKapalWrapper handleClose={handleClose} />);

      await userEvent.click(getBtn('Cancel'));
      expect(handleClose).toHaveBeenCalled();
    });

    test('close icon closes the dialog', async () => {
      const handleClose = jest.fn();
      const setPopOver = jest.fn();
      render(
        <FormAsalKapalWrapper
          handleClose={handleClose}
          setPopOver={setPopOver}
        />
      );

      const closeIcon = screen
        .getByText('Add Asal Kapal')
        .parentElement?.querySelector('div[class*="cursor-pointer"]');
      expect(closeIcon).toBeTruthy();
      await userEvent.click(closeIcon as Element);

      expect(setPopOver).toHaveBeenCalledWith(false);
      expect(handleClose).toHaveBeenCalled();
    });
  });

  describe('Loading states', () => {
    test('marks SAVE non-interactive while creating', () => {
      render(<FormAsalKapalWrapper isLoadingCreate={true} />);
      expect(saveButton()).toHaveClass('pointer-events-none');
    });

    test('marks SAVE non-interactive while updating', () => {
      render(<FormAsalKapalWrapper mode="edit" isLoadingUpdate={true} />);
      expect(saveButton()).toHaveClass('pointer-events-none');
    });

    test('marks DELETE non-interactive while deleting', () => {
      render(<FormAsalKapalWrapper mode="delete" isLoadingDelete={true} />);
      expect(getBtn('DELETE')).toHaveClass('pointer-events-none');
    });
  });

  describe('Integration', () => {
    test('submits the values picked through every input', async () => {
      const onValid = jest.fn();
      render(<FormAsalKapalWrapper onValid={onValid} />);

      await userEvent.click(screen.getByTestId('lookup-button-CABANG'));
      await userEvent.type(keteranganInput(), 'KAPAL BARU');
      await userEvent.type(nominalInput(), '25000');
      await userEvent.click(screen.getByTestId('lookup-button-CONTAINER'));
      await userEvent.click(screen.getByTestId('lookup-button-STATUS AKTIF'));

      await userEvent.click(saveButton());

      await waitFor(() => {
        expect(onValid).toHaveBeenCalledWith(
          false,
          expect.objectContaining({
            cabang_id: '1',
            cabang: 'CABANG 1',
            keterangan: 'KAPAL BARU',
            nominal: '25000',
            container_id: '1',
            container: 'CONTAINER 1',
            statusaktif: '1',
            text: 'AKTIF'
          })
        );
      });
    });
  });
});
