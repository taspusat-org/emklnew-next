import '@testing-library/jest-dom';
import Form from '../FormShipperProspek';
import { shipperprospekSchema } from '@/lib/validations/shipperprospek.validation';
import {
  renderForm,
  getBtn,
  saveButton,
  userEvent,
  buildValidObject
} from '@/lib/test-utils/formHarness';

jest.mock('@/components/custom-ui/LookUp', () =>
  require('@/lib/test-utils/uiMocks').genericComponentModule()
);
jest.mock('@/components/custom-ui/LookUpModal', () =>
  require('@/lib/test-utils/uiMocks').genericComponentModule()
);
jest.mock('@/components/custom-ui/LookUpModalPengeluaran', () =>
  require('@/lib/test-utils/uiMocks').genericComponentModule()
);
jest.mock('@/components/custom-ui/LookupModalBiayaExtra', () =>
  require('@/lib/test-utils/uiMocks').genericComponentModule()
);
jest.mock('@/components/custom-ui/InputCurrency', () =>
  require('@/lib/test-utils/uiMocks').genericComponentModule()
);
jest.mock('@/components/custom-ui/InputNumeric', () =>
  require('@/lib/test-utils/uiMocks').genericComponentModule()
);
jest.mock('@/components/custom-ui/InputDatePicker', () =>
  require('@/lib/test-utils/uiMocks').genericComponentModule()
);
jest.mock('@/components/custom-ui/InputDateTimePicker', () =>
  require('@/lib/test-utils/uiMocks').genericComponentModule()
);
jest.mock('@/components/custom-ui/InputMonthPicker', () =>
  require('@/lib/test-utils/uiMocks').genericComponentModule()
);
jest.mock('@/components/custom-ui/MultiSelect', () =>
  require('@/lib/test-utils/uiMocks').genericComponentModule()
);
jest.mock('@/components/custom-ui/FilterInput', () =>
  require('@/lib/test-utils/uiMocks').genericComponentModule()
);
jest.mock('@/components/custom-ui/calendar-check', () =>
  require('@/lib/test-utils/uiMocks').genericComponentModule()
);

const schema = shipperprospekSchema;
const validData = buildValidObject(schema);

describe('FormShipperProspek', () => {
  test('renders SAVE and Cancel buttons', () => {
    renderForm(Form, { schema, defaultValues: validData });
    expect(saveButton()).toBeInTheDocument();
    expect(getBtn('Cancel')).toBeInTheDocument();
  });

  test('does not submit an invalid (empty) form', async () => {
    const { onValid } = renderForm(Form, { schema });
    await userEvent.click(saveButton());
    await new Promise((r) => setTimeout(r, 0));
    expect(onValid).not.toHaveBeenCalled();
  });

  test('disables SAVE in view mode', () => {
    renderForm(Form, { schema, mode: 'view', defaultValues: validData });
    expect(saveButton()).toBeDisabled();
  });

  test('cancel triggers handleClose', async () => {
    const { handleClose } = renderForm(Form, {
      schema,
      defaultValues: validData
    });
    await userEvent.click(getBtn('Cancel'));
    expect(handleClose).toHaveBeenCalled();
  });
});

describe('shipperprospekSchema', () => {
  test('menolak nama calon pelanggan / marketing / status aktif kosong', () => {
    const hasil = schema.safeParse({
      namashipperprospek: '',
      marketing_id: '',
      statusaktif: ''
    });
    expect(hasil.success).toBe(false);
    const jalur = hasil.success
      ? []
      : hasil.error.issues.map((i) => String(i.path[0]));
    expect(jalur).toEqual(
      expect.arrayContaining([
        'namashipperprospek',
        'marketing_id',
        'statusaktif'
      ])
    );
  });

  test('menerima field opsional yang null dan angka berupa string', () => {
    const hasil = schema.safeParse({
      namashipperprospek: 'CALON UJI',
      marketing_id: '10106',
      statusaktif: '02-DBCF9E01-C9B1-FE77-9007-89F1DB4F9E7B',
      kodeprospek: null,
      keterangan: null,
      tgltransfer: '15-03-2026',
      creditterm: '30',
      nominalplafon: '150.000.000'
    });
    expect(hasil.success).toBe(true);
  });
});
