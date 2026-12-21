import '@testing-library/jest-dom';
import Form from '../FormPanjarHeader';
import { panjarHeaderSchema } from '@/lib/validations/panjarheader.validation';
import {
  renderForm,
  getBtn,
  saveButton,
  screen,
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

/** Tombol tambah baris detail (ikon plus di baris TOTAL). */
const addRowButton = () =>
  document.querySelector<HTMLButtonElement>('button[class*="text-[#076fde]"]')!;

/** Input KETERANGAN tiap baris detail yang sedang tampil. */
const keteranganInputs = () =>
  Array.from(document.querySelectorAll<HTMLInputElement>('input.min-h-9'));

const filterDetailInput = () =>
  screen.getByPlaceholderText('Cari baris detail') as HTMLInputElement;

describe('FormPanjarHeader', () => {
  test('tab detail berlabel Panjar Muatan Detail, tanpa angka badge', async () => {
    renderForm(Form, { schema, defaultValues: header });
    await waitFor(() => expect(deleteRowButtons()).toHaveLength(1));
    const tab = screen.getByRole('tab', { name: 'Panjar Muatan Detail' });
    expect(tab).toHaveTextContent(/^Panjar Muatan Detail$/);

    await userEvent.click(addRowButton());
    await waitFor(() => expect(deleteRowButtons()).toHaveLength(2));
    expect(tab).toHaveTextContent(/^Panjar Muatan Detail$/);
  });

  test('FILTER DETAIL hanya menyembunyikan baris; aksi mengenai baris asli', async () => {
    renderForm(Form, { schema, defaultValues: header });
    await waitFor(() => expect(deleteRowButtons()).toHaveLength(1));
    await userEvent.click(addRowButton());
    await waitFor(() => expect(keteranganInputs()).toHaveLength(2));

    await userEvent.type(keteranganInputs()[0], 'ALPHA');
    await userEvent.type(keteranganInputs()[1], 'BETA');

    await userEvent.type(filterDetailInput(), 'beta');
    await waitFor(() => expect(keteranganInputs()).toHaveLength(1));
    expect(keteranganInputs()[0]).toHaveValue('BETA');
    expect(
      screen.getByText('Menampilkan 1 dari 2 baris detail')
    ).toBeInTheDocument();

    // Mengetik di baris tersaring mengubah baris BETA, bukan baris pertama.
    await userEvent.type(keteranganInputs()[0], 'X');
    expect(keteranganInputs()[0]).toHaveValue('BETAX');

    // Hapus baris yang tampil (BETAX) -> baris ALPHA harus tetap ada.
    await userEvent.click(deleteRowButtons()[0]);
    await waitFor(() => expect(deleteRowButtons()).toHaveLength(0));

    await userEvent.click(
      screen.getByRole('button', { name: 'Hapus filter detail' })
    );
    await waitFor(() => expect(keteranganInputs()).toHaveLength(1));
    expect(keteranganInputs()[0]).toHaveValue('ALPHA');
  });

  test('tambah baris saat filter aktif: filter dikosongkan', async () => {
    renderForm(Form, { schema, defaultValues: header });
    await waitFor(() => expect(deleteRowButtons()).toHaveLength(1));

    await userEvent.type(filterDetailInput(), 'tidak-ada');
    await waitFor(() => expect(deleteRowButtons()).toHaveLength(0));

    await userEvent.click(addRowButton());
    await waitFor(() => expect(deleteRowButtons()).toHaveLength(2));
    expect(filterDetailInput()).toHaveValue('');
  });

  test('Enter di FILTER DETAIL tidak menyimpan form', async () => {
    const { onValid } = renderForm(Form, { schema, defaultValues: header });
    await waitFor(() => expect(deleteRowButtons()).toHaveLength(1));
    // Tanpa baris detail form valid, jadi submit pasti memanggil onValid.
    await userEvent.click(deleteRowButtons()[0]);
    await waitFor(() => expect(deleteRowButtons()).toHaveLength(0));

    await userEvent.type(filterDetailInput(), 'abc{enter}');
    await new Promise((r) => setTimeout(r, 0));
    expect(onValid).not.toHaveBeenCalled();
    expect(filterDetailInput()).toHaveValue('abc');
  });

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
