import '@testing-library/jest-dom';
import Form from '../FormPanjarHeader';
import { panjarHeaderSchema } from '@/lib/validations/panjarheader.validation';
import {
  renderForm,
  getBtn,
  saveButton,
  userEvent,
  waitFor
} from '@/lib/test-utils/formHarness';

jest.mock('@/components/custom-ui/LookUp', () =>
  require('@/lib/test-utils/uiMocks').genericComponentModule()
);
jest.mock('@/components/custom-ui/InputCurrency', () =>
  require('@/lib/test-utils/uiMocks').genericComponentModule()
);
jest.mock('@/components/custom-ui/InputDatePicker', () =>
  require('@/lib/test-utils/uiMocks').genericComponentModule()
);
// Default jenis order MUATAN diambil lewat api2 saat add tanpa jenis order.
jest.mock('@/lib/utils/AxiosInstance', () => ({
  api2: { get: jest.fn().mockResolvedValue({ data: { data: [] } }) }
}));

const schema = panjarHeaderSchema;
const header = {
  nobukti: '',
  jenisorder_id: 'JO-1',
  jenisorder_nama: 'MUATAN',
  biayaemkl_id: 'BE-1',
  biayaemkl_nama: 'SEAL PELAYARAN',
  keterangan: 'PANJAR',
  details: []
};

/** Tombol hapus baris detail (ikon tempat sampah, tanpa teks). */
const deleteRowButtons = () =>
  Array.from(
    document.querySelectorAll<HTMLButtonElement>('button.text-red-500')
  );

describe('FormPanjarHeader', () => {
  test('renders SAVE and Cancel buttons', () => {
    renderForm(Form, { schema, defaultValues: header });
    expect(saveButton()).toBeInTheDocument();
    expect(getBtn('Cancel')).toBeInTheDocument();
  });

  test('mode add: baris detail kosong bawaan ditolak validasi', async () => {
    const { onValid } = renderForm(Form, { schema, defaultValues: header });
    await waitFor(() => expect(deleteRowButtons()).toHaveLength(1));

    await userEvent.click(saveButton());
    await new Promise((r) => setTimeout(r, 0));

    expect(onValid).not.toHaveBeenCalled();
  });

  test('baris terakhir boleh dihapus: panjar tanpa rincian tersimpan', async () => {
    const { onValid } = renderForm(Form, { schema, defaultValues: header });
    await waitFor(() => expect(deleteRowButtons()).toHaveLength(1));

    await userEvent.click(deleteRowButtons()[0]);
    await waitFor(() => expect(deleteRowButtons()).toHaveLength(0));
    await userEvent.click(saveButton());

    await waitFor(() => expect(onValid).toHaveBeenCalled());
    const [, values] = onValid.mock.calls[0];
    expect(values.details).toEqual([]);
    expect(values.tglbukti).toMatch(/^\d{2}-\d{2}-\d{4}$/);
  });

  test('disables SAVE in view mode', () => {
    renderForm(Form, { schema, mode: 'view', defaultValues: header });
    expect(saveButton()).toBeDisabled();
  });

  test('cancel triggers handleClose', async () => {
    const { handleClose } = renderForm(Form, {
      schema,
      defaultValues: header
    });
    await userEvent.click(getBtn('Cancel'));
    expect(handleClose).toHaveBeenCalled();
  });
});
