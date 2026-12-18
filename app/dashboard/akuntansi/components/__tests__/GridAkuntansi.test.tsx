import '@testing-library/jest-dom';
import {
  act,
  fireEvent,
  render,
  screen,
  waitFor
} from '@testing-library/react';
import GridAkuntansi from '../GridAkuntansi';
import { IAkuntansi } from '@/lib/types/akuntansi.type';

const mockUseGet = jest.fn();
const mockGenerateExport = jest.fn();
const mockGenerateReport = jest.fn();
const mockGetAkuntansi = jest.fn();
const mockDispatch = jest.fn();
const mockCreate = jest.fn();
const mockUpdate = jest.fn();
const mockDelete = jest.fn();

jest.mock('next-themes', () => ({
  useTheme: () => ({ theme: 'light', resolvedTheme: 'light' })
}));

jest.mock('react-redux', () => ({
  useDispatch: () => mockDispatch,
  useSelector: (selector: (state: unknown) => unknown) =>
    selector({ auth: { user: { id: 7, username: 'tester' } } })
}));

jest.mock('@/lib/hooks/formErrorContext', () => ({
  useFormError: () => ({
    clearError: jest.fn(),
    errors: {},
    setError: jest.fn()
  })
}));

jest.mock('@/hooks/ReportPdfProvider', () => ({
  useReportPdfContext: () => ({
    generateExport: (...args: unknown[]) => mockGenerateExport(...args),
    generateReport: (...args: unknown[]) => mockGenerateReport(...args)
  })
}));

jest.mock('@/lib/server/useAkuntansi', () => ({
  useGetAkuntansi: (...args: unknown[]) => mockUseGet(...args),
  useCreateAkuntansi: () => ({
    mutateAsync: (...args: unknown[]) => mockCreate(...args),
    isLoading: false
  }),
  useUpdateAkuntansi: () => ({
    mutateAsync: (...args: unknown[]) => mockUpdate(...args),
    isLoading: false
  }),
  useDeleteAkuntansi: () => ({
    mutateAsync: (...args: unknown[]) => mockDelete(...args),
    isLoading: false
  })
}));

jest.mock('@/lib/apis/akuntansi.api', () => ({
  getAkuntansiFn: (...args: unknown[]) => mockGetAkuntansi(...args)
}));

jest.mock('@/lib/apis/parameter.api', () => ({
  getParameterFn: jest.fn().mockResolvedValue({ data: [] })
}));

jest.mock('@/lib/apis/report.api', () => ({
  generateAkuntansiExportFn: jest.fn(),
  generateAkuntansiReportFn: jest.fn()
}));

jest.mock('@/lib/utils', () => ({
  ...jest.requireActual('@/lib/utils'),
  loadGridConfig: jest.fn(),
  saveGridConfig: jest.fn(),
  resetGridConfig: jest.fn()
}));

interface MockFormProps {
  popOver: boolean;
  mode: string;
  forms: {
    setValue: (name: string, value: string) => void;
    getValues: (name: string) => string;
  };
  onSubmit: (keepOpenModal: boolean) => void;
  handleClose: () => void;
}
// Form asli butuh LookUp/redux; mock cukup mengisi nilai lalu memanggil
// onSubmit seperti tombol SAVE / SAVE & ADD.
jest.mock('../FormAkuntansi', () => {
  return function MockFormAkuntansi({
    popOver,
    mode,
    forms,
    onSubmit,
    handleClose
  }: MockFormProps) {
    if (!popOver) return null;
    const fill = () => {
      if (mode !== 'add') return;
      forms.setValue('nama', 'AKUN BARU');
      forms.setValue('keterangan', 'KET BARU');
      forms.setValue('statusaktif', 'ST-1');
    };
    return (
      <div
        data-testid="form"
        data-mode={mode}
        data-nama={forms.getValues('nama')}
      >
        <button
          onClick={() => {
            fill();
            onSubmit(false);
          }}
        >
          form-save
        </button>
        <button
          onClick={() => {
            fill();
            onSubmit(true);
          }}
        >
          form-save-add
        </button>
        <button onClick={handleClose}>form-cancel</button>
      </div>
    );
  };
});
jest.mock('@/components/custom-ui/DraggableColumns', () => () => null);
jest.mock('@/components/custom-ui/FilterOptions', () => () => null);

interface MockFilterInputProps {
  colKey: string;
  onChange: (value: string) => void;
}
jest.mock('@/components/custom-ui/FilterInput', () => {
  return function MockFilterInput({ colKey, onChange }: MockFilterInputProps) {
    return (
      <input
        aria-label={`filter-${colKey}`}
        className="filter-input"
        onChange={(e) => onChange(e.target.value)}
      />
    );
  };
});

interface MockAction {
  label: string;
  onClick: () => void;
}
jest.mock('@/components/custom-ui/ActionButton', () => {
  return function MockActionButton({
    customActions,
    totalItems,
    onAdd,
    onEdit,
    onDelete,
    onView
  }: {
    customActions: MockAction[];
    totalItems: number;
    onAdd: () => void;
    onEdit: () => void;
    onDelete: () => void;
    onView: () => void;
  }) {
    return (
      <div>
        <span data-testid="total-items">{totalItems}</span>
        <button onClick={onAdd}>Add</button>
        <button onClick={onEdit}>Edit</button>
        <button onClick={onDelete}>Delete</button>
        <button onClick={onView}>View</button>
        {customActions.map((action) => (
          <button key={action.label} onClick={action.onClick}>
            {action.label}
          </button>
        ))}
      </div>
    );
  };
});

// react-data-grid memakai virtualisasi (tinggi 0 di jsdom); ganti dengan tabel
// sederhana yang tetap memanggil renderHeaderCell/renderCell milik grid.
jest.mock('react-data-grid', () => {
  const React = require('react');
  const DataGrid = React.forwardRef(function MockDataGrid(
    props: {
      columns: Array<{
        key: string;
        renderHeaderCell?: (a: unknown) => unknown;
        renderCell?: (a: unknown) => unknown;
      }>;
      rows: Array<{ id: string }>;
      rowClass?: (row: { id: string }) => string;
      onCellClick?: (a: unknown) => void;
    },
    ref: unknown
  ) {
    React.useImperativeHandle(ref, () => ({
      selectCell: jest.fn(),
      scrollToCell: jest.fn()
    }));
    return React.createElement(
      'div',
      { 'data-testid': 'grid' },
      React.createElement(
        'div',
        { 'data-testid': 'grid-header' },
        props.columns.map((column) =>
          React.createElement(
            'div',
            { key: column.key, 'data-testid': `header-${column.key}` },
            column.renderHeaderCell?.({ column })
          )
        )
      ),
      props.rows.map((row, rowIdx) =>
        React.createElement(
          'div',
          {
            key: row.id,
            'data-testid': `row-${row.id}`,
            className: props.rowClass?.(row),
            onClick: () => props.onCellClick?.({ row })
          },
          props.columns.map((column) =>
            React.createElement(
              'span',
              { key: column.key, 'data-cell': column.key },
              column.renderCell?.({ row, rowIdx, column })
            )
          )
        )
      )
    );
  });
  return { __esModule: true, default: DataGrid };
});

const makeRow = (n: number): IAkuntansi => ({
  id: `ID-${n}`,
  nama: `AKUN ${n}`,
  keterangan: `KETERANGAN ${n}`,
  statusaktif: 'ST-1',
  text: 'AKTIF',
  memo: JSON.stringify({
    MEMO: 'AKTIF',
    SINGKATAN: 'A',
    WARNA: '#009933',
    WARNATULISAN: '#FFF'
  }),
  modifiedby: 'ADMIN',
  created_at: '01-01-2026 10:00:00',
  updated_at: '01-01-2026 10:00:00'
});

const rows = [makeRow(1), makeRow(2), makeRow(3)];
// Referensi stabil: efek grid bergantung pada identitas objek data.
const queryResult = {
  data: {
    data: rows,
    type: 'local',
    pagination: {
      currentPage: 1,
      totalPages: 1,
      totalItems: 3,
      itemsPerPage: 250
    }
  },
  isLoading: false,
  isError: false
};

const lastQueryArgs = () => {
  const calls = mockUseGet.mock.calls;
  return calls[calls.length - 1][0];
};

describe('GridAkuntansi', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockUseGet.mockReturnValue(queryResult);
    mockGetAkuntansi.mockResolvedValue({
      data: [],
      type: 'local',
      pagination: { currentPage: 1, totalPages: 1, totalItems: 3 }
    });
  });

  test('requests the first window of 5 pages sorted by nama asc', async () => {
    render(<GridAkuntansi />);

    // Panggilan pertama = bulk fetch: 5 halaman x 50 baris dalam satu request.
    expect(mockUseGet.mock.calls[0][0]).toMatchObject({
      page: 1,
      limit: 250,
      sortBy: 'nama',
      sortDirection: 'asc',
      search: ''
    });
    await waitFor(() =>
      expect(screen.getByTestId('row-ID-1')).toBeInTheDocument()
    );
  });

  test('renders rows with sequential numbers and the total count', async () => {
    render(<GridAkuntansi />);

    await waitFor(() => {
      expect(screen.getByTestId('row-ID-3')).toBeInTheDocument();
    });
    const numbers = [1, 2, 3].map(
      (n) =>
        screen.getByTestId(`row-ID-${n}`).querySelector('[data-cell="nomor"]')
          ?.textContent
    );
    expect(numbers).toEqual(['1', '2', '3']);
    expect(screen.getByTestId('total-items')).toHaveTextContent('3');
    expect(screen.getByText('AKUN 2')).toBeInTheDocument();
  });

  test('header checkbox checks and unchecks every loaded row', async () => {
    render(<GridAkuntansi />);
    await waitFor(() =>
      expect(screen.getByTestId('row-ID-1')).toBeInTheDocument()
    );

    const header = screen.getByTestId('header-nomor');
    const headerBox = header.querySelector('button[role="checkbox"]');
    expect(headerBox).toHaveAttribute('aria-checked', 'false');

    fireEvent.click(headerBox as Element);
    await waitFor(() => {
      const boxes = screen.getAllByRole('checkbox');
      expect(boxes.length).toBe(4);
      boxes.forEach((box) =>
        expect(box).toHaveAttribute('aria-checked', 'true')
      );
    });

    fireEvent.click(
      screen
        .getByTestId('header-nomor')
        .querySelector('button[role="checkbox"]') as Element
    );
    await waitFor(() => {
      screen
        .getAllByRole('checkbox')
        .forEach((box) => expect(box).toHaveAttribute('aria-checked', 'false'));
    });
  });

  test('a single row checkbox toggles only that row', async () => {
    render(<GridAkuntansi />);
    await waitFor(() =>
      expect(screen.getByTestId('row-ID-2')).toBeInTheDocument()
    );

    const rowBox = screen
      .getByTestId('row-ID-2')
      .querySelector('button[role="checkbox"]') as Element;
    fireEvent.click(rowBox);

    await waitFor(() => {
      expect(rowBox).toHaveAttribute('aria-checked', 'true');
    });
    expect(
      screen.getByTestId('row-ID-1').querySelector('button[role="checkbox"]')
    ).toHaveAttribute('aria-checked', 'false');
    // Belum semua baris tercentang.
    expect(
      screen
        .getByTestId('header-nomor')
        .querySelector('button[role="checkbox"]')
    ).toHaveAttribute('aria-checked', 'false');
  });

  test('clicking the Nama header toggles the sort direction', async () => {
    render(<GridAkuntansi />);
    await waitFor(() =>
      expect(screen.getByTestId('row-ID-1')).toBeInTheDocument()
    );

    fireEvent.click(
      screen
        .getByTestId('header-nama')
        .querySelector('.headers-cell') as Element
    );

    await waitFor(() => {
      expect(lastQueryArgs()).toMatchObject({
        sortBy: 'nama',
        sortDirection: 'desc',
        page: 1
      });
    });

    fireEvent.click(
      screen
        .getByTestId('header-keterangan')
        .querySelector('.headers-cell') as Element
    );
    await waitFor(() => {
      expect(lastQueryArgs()).toMatchObject({
        sortBy: 'keterangan',
        sortDirection: 'asc'
      });
    });
  });

  test('global search is sent as `search` with empty column filters', async () => {
    render(<GridAkuntansi />);
    await waitFor(() =>
      expect(screen.getByTestId('row-ID-1')).toBeInTheDocument()
    );

    fireEvent.change(screen.getByPlaceholderText('Type to search...'), {
      target: { value: 'hutang' }
    });

    await waitFor(() => {
      const args = lastQueryArgs();
      expect(args.search).toBe('hutang');
      expect(Object.values(args.filters).every((value) => value === '')).toBe(
        true
      );
    });
  });

  test('a column filter is debounced and resets the global search', async () => {
    render(<GridAkuntansi />);
    await waitFor(() =>
      expect(screen.getByTestId('row-ID-1')).toBeInTheDocument()
    );

    fireEvent.change(screen.getByPlaceholderText('Type to search...'), {
      target: { value: 'abc' }
    });
    await waitFor(() => expect(lastQueryArgs().search).toBe('abc'));

    fireEvent.change(screen.getByLabelText('filter-nama'), {
      target: { value: 'akun' }
    });
    // Belum terkirim sebelum debounce habis.
    expect(lastQueryArgs().filters.nama).toBe('');

    await waitFor(
      () => {
        expect(lastQueryArgs().filters.nama).toBe('akun');
      },
      { timeout: 2000 }
    );
    expect(lastQueryArgs().search).toBe('');
  });

  test('the clear button in the NO header resets every filter', async () => {
    render(<GridAkuntansi />);
    await waitFor(() =>
      expect(screen.getByTestId('row-ID-1')).toBeInTheDocument()
    );

    fireEvent.change(screen.getByPlaceholderText('Type to search...'), {
      target: { value: 'abc' }
    });
    await waitFor(() => expect(lastQueryArgs().search).toBe('abc'));

    fireEvent.click(screen.getByTitle('CLEAR FILTER'));
    await waitFor(() => {
      expect(lastQueryArgs().search).toBe('');
    });
  });

  test('Export sends the active search, filters and sort to the background job', async () => {
    render(<GridAkuntansi />);
    await waitFor(() =>
      expect(screen.getByTestId('row-ID-1')).toBeInTheDocument()
    );

    fireEvent.change(screen.getByPlaceholderText('Type to search...'), {
      target: { value: 'hutang' }
    });
    await waitFor(() => expect(lastQueryArgs().search).toBe('hutang'));

    await act(async () => {
      fireEvent.click(screen.getByText('Export'));
    });

    expect(mockGenerateExport).toHaveBeenCalledTimes(1);
    const options = mockGenerateExport.mock.calls[0][0];
    expect(options.label).toBe('Export Akuntansi');
    expect(options.payload).toMatchObject({
      search: 'hutang',
      sortBy: 'nama',
      sortDirection: 'asc'
    });
    expect(options.payload).not.toHaveProperty('page');
    expect(options.payload).not.toHaveProperty('limit');
    expect(typeof options.apiFn).toBe('function');
  });

  test('Print sends the active filters to the background report job', async () => {
    render(<GridAkuntansi />);
    await waitFor(() =>
      expect(screen.getByTestId('row-ID-1')).toBeInTheDocument()
    );

    fireEvent.change(screen.getByPlaceholderText('Type to search...'), {
      target: { value: 'hutang' }
    });
    await waitFor(() => expect(lastQueryArgs().search).toBe('hutang'));

    await act(async () => {
      fireEvent.click(screen.getByText('Print'));
    });

    expect(mockGenerateReport).toHaveBeenCalledTimes(1);
    const options = mockGenerateReport.mock.calls[0][0];
    expect(options.label).toBe('Akuntansi');
    expect(options.payload).toMatchObject({
      mrtName: 'LaporanAkuntansi.mrt',
      search: 'hutang',
      sortBy: 'nama',
      sortDirection: 'asc',
      judullaporan: 'Laporan Akuntansi'
    });
    expect(options.payload).not.toHaveProperty('page');
    expect(options.payload).not.toHaveProperty('limit');
    expect(typeof options.apiFn).toBe('function');

    // Tombol Export di viewer memakai filter grid yang sama.
    await act(async () => {
      options.onExport();
    });
    expect(mockGenerateExport).toHaveBeenCalledTimes(1);
  });

  describe('CRUD', () => {
    const waitForRows = () =>
      waitFor(() => expect(screen.getByTestId('row-ID-1')).toBeInTheDocument());

    const newRow = makeRow(9);
    const position = (list: IAkuntansi[], itemIndex: number) => ({
      itemIndex,
      pageNumber: 1,
      fetchedPages: [1],
      pagedData: { '1': list },
      totalPages: 1,
      totalItems: list.length
    });

    test('Add posts the form with the grid state and focuses the saved row', async () => {
      mockCreate.mockResolvedValue({
        newItem: newRow,
        ...position([newRow, ...rows], 0)
      });
      render(<GridAkuntansi />);
      await waitForRows();

      fireEvent.click(screen.getByText('Add'));
      const form = await screen.findByTestId('form');
      expect(form).toHaveAttribute('data-mode', 'add');

      fireEvent.click(screen.getByText('form-save'));

      await waitFor(() => expect(mockCreate).toHaveBeenCalledTimes(1));
      expect(mockCreate.mock.calls[0][0]).toMatchObject({
        nama: 'AKUN BARU',
        keterangan: 'KET BARU',
        statusaktif: 'ST-1',
        // State grid dikirim agar backend menghitung posisi baris baru.
        page: 1,
        limit: 50,
        search: '',
        sortBy: 'nama',
        sortDirection: 'asc'
      });
      expect(mockCreate.mock.calls[0][0].filters).toEqual(
        expect.objectContaining({ nama: '', statusaktif: '' })
      );

      // Window dari response dipakai langsung, modal tertutup (SAVE).
      await waitFor(() => {
        expect(screen.getByTestId('row-ID-9')).toBeInTheDocument();
      });
      expect(screen.queryByTestId('form')).not.toBeInTheDocument();
      expect(screen.getByTestId('row-ID-9').className).toContain(
        'selected-row'
      );
    });

    test('Save & Add keeps the modal open in add mode', async () => {
      mockCreate.mockResolvedValue({
        newItem: newRow,
        ...position([newRow, ...rows], 0)
      });
      render(<GridAkuntansi />);
      await waitForRows();

      fireEvent.click(screen.getByText('Add'));
      await screen.findByTestId('form');
      fireEvent.click(screen.getByText('form-save-add'));

      await waitFor(() => expect(mockCreate).toHaveBeenCalledTimes(1));
      await waitFor(() => {
        expect(screen.getByTestId('row-ID-9')).toBeInTheDocument();
      });
      expect(screen.getByTestId('form')).toHaveAttribute('data-mode', 'add');
    });

    test('a failed create leaves the modal open and the grid unchanged', async () => {
      mockCreate.mockRejectedValue(new Error('400'));
      render(<GridAkuntansi />);
      await waitForRows();

      fireEvent.click(screen.getByText('Add'));
      await screen.findByTestId('form');
      fireEvent.click(screen.getByText('form-save'));

      await waitFor(() => expect(mockCreate).toHaveBeenCalledTimes(1));
      expect(screen.getByTestId('form')).toBeInTheDocument();
      expect(screen.queryByTestId('row-ID-9')).not.toBeInTheDocument();
    });

    test('Edit opens the modal with the selected row already filled in', async () => {
      render(<GridAkuntansi />);
      await waitForRows();

      fireEvent.click(screen.getByTestId('row-ID-2'));
      fireEvent.click(screen.getByText('Edit'));

      const form = await screen.findByTestId('form');
      expect(form.dataset.mode).toBe('edit');
      expect(form.dataset.nama).toBe('AKUN 2');
    });

    test('Edit updates the selected row and refocuses it from the response', async () => {
      const edited = { ...rows[1], nama: 'AKUN 2 EDIT' };
      mockUpdate.mockResolvedValue({
        updatedItem: edited,
        ...position([rows[0], edited, rows[2]], 1)
      });
      render(<GridAkuntansi />);
      await waitForRows();

      fireEvent.click(screen.getByTestId('row-ID-2'));
      fireEvent.click(screen.getByText('Edit'));
      expect((await screen.findByTestId('form')).dataset.mode).toBe('edit');
      fireEvent.click(screen.getByText('form-save'));

      await waitFor(() => expect(mockUpdate).toHaveBeenCalledTimes(1));
      const call = mockUpdate.mock.calls[0][0];
      expect(call.id).toBe('ID-2');
      expect(call.fields).toMatchObject({
        nama: 'AKUN 2',
        keterangan: 'KETERANGAN 2',
        statusaktif: 'ST-1',
        sortBy: 'nama'
      });

      await waitFor(() => {
        expect(screen.getByText('AKUN 2 EDIT')).toBeInTheDocument();
      });
      expect(screen.queryByTestId('form')).not.toBeInTheDocument();
      expect(screen.getByTestId('row-ID-2').className).toContain(
        'selected-row'
      );
    });

    test('Delete removes the selected row and focuses the next one', async () => {
      mockDelete.mockResolvedValue({ status: 200 });
      mockGetAkuntansi.mockResolvedValue({
        data: [rows[0], rows[2]],
        type: 'local',
        pagination: { currentPage: 1, totalPages: 1, totalItems: 2 }
      });
      render(<GridAkuntansi />);
      await waitForRows();

      fireEvent.click(screen.getByTestId('row-ID-2'));
      fireEvent.click(screen.getByText('Delete'));
      expect((await screen.findByTestId('form')).dataset.mode).toBe('delete');
      fireEvent.click(screen.getByText('form-save'));

      await waitFor(() => expect(mockDelete).toHaveBeenCalledWith('ID-2'));
      await waitFor(() => {
        expect(screen.queryByTestId('row-ID-2')).not.toBeInTheDocument();
      });
      expect(screen.queryByTestId('form')).not.toBeInTheDocument();
      expect(screen.getByTestId('total-items')).toHaveTextContent('2');
      await waitFor(() => {
        expect(screen.getByTestId('row-ID-3').className).toContain(
          'selected-row'
        );
      });
    });

    test('Edit/Delete/View do nothing without a loaded row', async () => {
      mockUseGet.mockReturnValue({
        data: {
          data: [],
          type: 'local',
          pagination: {
            currentPage: 1,
            totalPages: 1,
            totalItems: 0,
            itemsPerPage: 250
          }
        },
        isLoading: false,
        isError: false
      });
      render(<GridAkuntansi />);

      fireEvent.click(screen.getByText('Edit'));
      fireEvent.click(screen.getByText('Delete'));
      fireEvent.click(screen.getByText('View'));
      expect(screen.queryByTestId('form')).not.toBeInTheDocument();
    });

    test('Escape closes the modal', async () => {
      render(<GridAkuntansi />);
      await waitForRows();

      fireEvent.click(screen.getByTestId('row-ID-1'));
      fireEvent.click(screen.getByText('View'));
      await screen.findByTestId('form');

      fireEvent.keyDown(document, { key: 'Escape' });
      await waitFor(() => {
        expect(screen.queryByTestId('form')).not.toBeInTheDocument();
      });
    });
  });
});
