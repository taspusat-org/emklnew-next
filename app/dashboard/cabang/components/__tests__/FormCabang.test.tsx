import '@testing-library/jest-dom';
import Form from '../FormCabang';
import { cabangSchema } from '@/lib/validations/cabang.validation';
import {
  renderForm,
  screen,
  waitFor,
  getBtn,
  queryBtn,
  saveButton,
  userEvent
} from '@/lib/test-utils/formHarness';

// FormCabang wires lookupValue -> forms.setValue('statusaktif', <varchar id>).
jest.mock('@/components/custom-ui/LookUp', () => {
  return function MockLookUp({ lookupValue, disabled, label }: any) {
    return (
      <div data-testid={`lookup-${label}`}>
        <button
          type="button"
          data-testid={`lookup-button-${label}`}
          onClick={() => lookupValue && lookupValue('1')}
          disabled={disabled}
        >
          Select {label}
        </button>
      </div>
    );
  };
});

const schema = cabangSchema;
const emptyValues = {
  kodecabang: '',
  nama: '',
  keterangan: '',
  statusaktif: ''
};
const validData = {
  kodecabang: 'JKT',
  nama: 'JAKARTA',
  keterangan: 'Cabang Jakarta',
  statusaktif: '1',
  statusaktif_text: 'AKTIF'
};

const kodeInput = () =>
  screen.getByLabelText(/Kode Cabang/i) as HTMLInputElement;
const namaInput = () =>
  screen.getByLabelText(/Nama Cabang/i) as HTMLInputElement;
const ketInput = () => screen.getByLabelText(/Keterangan/i) as HTMLInputElement;

describe('FormCabang', () => {
  describe('Rendering', () => {
    test('renders all fields', () => {
      renderForm(Form, { schema, defaultValues: emptyValues });
      expect(screen.getByText('Add Cabang')).toBeInTheDocument();
      expect(kodeInput()).toBeInTheDocument();
      expect(namaInput()).toBeInTheDocument();
      expect(ketInput()).toBeInTheDocument();
      expect(screen.getByTestId('lookup-STATUS AKTIF')).toBeInTheDocument();
    });

    test.each([
      ['add', 'Add Cabang'],
      ['edit', 'Edit Cabang'],
      ['delete', 'Delete Cabang'],
      ['view', 'View Cabang']
    ])('renders title for %s mode', (mode, title) => {
      renderForm(Form, { schema, mode, defaultValues: emptyValues });
      expect(screen.getByText(title)).toBeInTheDocument();
    });

    test('shows SAVE & ADD only in add mode', () => {
      renderForm(Form, { schema, mode: 'add', defaultValues: emptyValues });
      expect(getBtn('SAVE & ADD')).toBeInTheDocument();
    });

    test('hides SAVE & ADD in edit mode', () => {
      renderForm(Form, { schema, mode: 'edit', defaultValues: validData });
      expect(queryBtn('SAVE & ADD')).not.toBeInTheDocument();
    });

    test('shows DELETE button in delete mode', () => {
      renderForm(Form, { schema, mode: 'delete', defaultValues: validData });
      expect(getBtn('DELETE')).toBeInTheDocument();
    });
  });

  describe('Validation', () => {
    test('shows required errors on empty submit', async () => {
      const { onValid } = renderForm(Form, {
        schema,
        defaultValues: emptyValues
      });
      await userEvent.click(saveButton());

      await waitFor(() => {
        expect(
          screen.getByText(/KODE CABANG WAJIB DIISI/i)
        ).toBeInTheDocument();
        expect(screen.getByText(/NAMA WAJIB DIISI/i)).toBeInTheDocument();
        expect(screen.getByText(/KETERANGAN WAJIB DIISI/i)).toBeInTheDocument();
      });
      expect(onValid).not.toHaveBeenCalled();
    });

    test('rejects whitespace-only keterangan', async () => {
      const { onValid } = renderForm(Form, {
        schema,
        defaultValues: { ...validData, keterangan: '   ' }
      });
      await userEvent.click(saveButton());

      await waitFor(() => {
        expect(screen.getByText(/KETERANGAN WAJIB DIISI/i)).toBeInTheDocument();
      });
      expect(onValid).not.toHaveBeenCalled();
    });

    test('clears NAMA error after valid input', async () => {
      renderForm(Form, { schema, defaultValues: emptyValues });
      await userEvent.click(saveButton());
      await waitFor(() => {
        expect(screen.getByText(/NAMA WAJIB DIISI/i)).toBeInTheDocument();
      });

      await userEvent.type(namaInput(), 'JAKARTA');
      await waitFor(() => {
        expect(screen.queryByText(/NAMA WAJIB DIISI/i)).not.toBeInTheDocument();
      });
    });
  });

  describe('Modes', () => {
    test('inputs editable in add and edit mode', () => {
      renderForm(Form, { schema, mode: 'edit', defaultValues: validData });
      expect(kodeInput()).not.toBeDisabled();
      expect(namaInput()).not.toBeDisabled();
      expect(ketInput()).not.toBeDisabled();
      expect(kodeInput().value).toBe('JKT');
      expect(namaInput().value).toBe('JAKARTA');
    });

    test('inputs and lookup disabled in view mode', () => {
      renderForm(Form, { schema, mode: 'view', defaultValues: validData });
      expect(kodeInput()).toBeDisabled();
      expect(namaInput()).toBeDisabled();
      expect(ketInput()).toBeDisabled();
      expect(screen.getByTestId('lookup-button-STATUS AKTIF')).toBeDisabled();
      expect(saveButton()).toBeDisabled();
    });

    test('inputs disabled in delete mode', () => {
      renderForm(Form, { schema, mode: 'delete', defaultValues: validData });
      expect(namaInput()).toBeDisabled();
      expect(screen.getByTestId('lookup-button-STATUS AKTIF')).toBeDisabled();
    });
  });

  describe('Buttons', () => {
    test('SAVE submits with keepOpenModal=false', async () => {
      const { onValid } = renderForm(Form, {
        schema,
        defaultValues: validData
      });
      await userEvent.click(saveButton());
      await waitFor(() => {
        expect(onValid).toHaveBeenCalledWith(false, expect.any(Object));
      });
    });

    test('SAVE & ADD submits with keepOpenModal=true', async () => {
      const { onValid } = renderForm(Form, {
        schema,
        mode: 'add',
        defaultValues: validData
      });
      await userEvent.click(getBtn('SAVE & ADD'));
      await waitFor(() => {
        expect(onValid).toHaveBeenCalledWith(true, expect.any(Object));
      });
    });

    test('Cancel triggers handleClose', async () => {
      const { handleClose } = renderForm(Form, {
        schema,
        defaultValues: validData
      });
      await userEvent.click(getBtn('Cancel'));
      expect(handleClose).toHaveBeenCalled();
    });

    test('close icon calls setPopOver(false) and handleClose', async () => {
      const { handleClose, setPopOver } = renderForm(Form, {
        schema,
        defaultValues: validData
      });
      const closeIcon = screen
        .getByText('Add Cabang')
        .parentElement?.querySelector('div[class*="cursor-pointer"]');
      expect(closeIcon).toBeTruthy();
      await userEvent.click(closeIcon as Element);

      expect(setPopOver).toHaveBeenCalledWith(false);
      expect(handleClose).toHaveBeenCalled();
    });
  });

  describe('Loading states', () => {
    test('SAVE non-interactive while creating', () => {
      renderForm(Form, {
        schema,
        defaultValues: validData,
        props: { isLoadingCreate: true }
      });
      expect(saveButton()).toHaveClass('pointer-events-none');
    });

    test('SAVE non-interactive while updating', () => {
      renderForm(Form, {
        schema,
        mode: 'edit',
        defaultValues: validData,
        props: { isLoadingUpdate: true }
      });
      expect(saveButton()).toHaveClass('pointer-events-none');
    });

    test('DELETE non-interactive while deleting', () => {
      renderForm(Form, {
        schema,
        mode: 'delete',
        defaultValues: validData,
        props: { isLoadingDelete: true }
      });
      expect(getBtn('DELETE')).toHaveClass('pointer-events-none');
    });
  });

  describe('Integration', () => {
    test('fills fields + status aktif lookup and submits', async () => {
      const { onValid } = renderForm(Form, {
        schema,
        defaultValues: emptyValues
      });

      await userEvent.type(kodeInput(), 'SBY');
      await userEvent.type(namaInput(), 'SURABAYA');
      await userEvent.type(ketInput(), 'Cabang Surabaya');
      await userEvent.click(screen.getByTestId('lookup-button-STATUS AKTIF'));
      await userEvent.click(saveButton());

      await waitFor(() => {
        expect(onValid).toHaveBeenCalledWith(
          false,
          expect.objectContaining({
            kodecabang: 'SBY',
            nama: 'SURABAYA',
            keterangan: 'Cabang Surabaya',
            statusaktif: '1'
          })
        );
      });
    });
  });
});
