'use client';

import Image from 'next/image';
import { debounce } from 'lodash';
import { useTheme } from 'next-themes';
import 'react-data-grid/lib/styles.scss';
import { useForm } from 'react-hook-form';
import IcClose from '@/public/image/x.svg';
import { Input } from '@/components/ui/input';
import { RootState } from '@/lib/store/store';
import { Button } from '@/components/ui/button';
import usePermissions from '@/hooks/hasPermission';
import { zodResolver } from '@hookform/resolvers/zod';
import { useAlert } from '@/lib/store/client/useAlert';
import { useSelector, useDispatch } from 'react-redux';
import { LoadRowsRenderer } from '@/components/LoadRows';
import { EmptyRowsRenderer } from '@/components/EmptyRows';
import { useReportPdfContext } from '@/hooks/ReportPdfProvider';
import { useFormError } from '@/lib/hooks/formErrorContext';
import FilterInput from '@/components/custom-ui/FilterInput';
import ActionButton from '@/components/custom-ui/ActionButton';
import FormStatusJobMasukGudang from './FormStatusJobMasukGudang';
import { setHeaderData } from '@/lib/store/headerSlice/headerSlice';
import { filterStatusJob, statusJob } from '@/lib/types/statusJob.type';
import { FaFileExport, FaPrint } from 'react-icons/fa';
import { FaSort, FaSortDown, FaSortUp, FaTimes } from 'react-icons/fa';
import React, {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState
} from 'react';
import {
  setProcessed,
  setProcessing
} from '@/lib/store/loadingSlice/loadingSlice';
import {
  clearOpenName,
  setClearLookup
} from '@/lib/store/lookupSlice/lookupSlice';
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger
} from '@/components/ui/tooltip';
import {
  statusJobHeaderInput,
  statusJobHeaderSchema
} from '@/lib/validations/statusjob.validation';
import {
  cancelPreviousRequest,
  handleContextMenu,
  loadGridConfig,
  resetGridConfig,
  saveGridConfig
} from '@/lib/utils';
import DataGrid, {
  CellClickArgs,
  CellKeyDownArgs,
  Column,
  DataGridHandle
} from 'react-data-grid';
import {
  useCreateStatusJob,
  useDeleteStatusJob,
  useGetAllStatusJob,
  useUpdateStatusJob
} from '@/lib/server/useStatusJob';
import { checkValidationStatusJobFn } from '@/lib/apis/statusjob.api';
import {
  generateStatusJobExportFn,
  generateStatusJobReportFn
} from '@/lib/apis/report.api';
import DraggableColumn from '@/components/custom-ui/DraggableColumns';
import { highlightText } from '@/components/custom-ui/HighlightText';

interface Filter {
  page: number;
  limit: number;
  search: string;
  filters: typeof filterStatusJob;
  sortBy: string;
  sortDirection: 'asc' | 'desc';
}

/** Jenis order & jenis status yang sedang tampil di grid (hasil klik Reload). */
interface AppliedGroup {
  jenisorder_id: string;
  jenisorder_nama: string;
  statusjob: string;
  statusjob_nama: string;
}

/** Respons create/update: baris yang disimpan + jendela halaman di sekitarnya. */
interface SaveResponse {
  newItem?: statusJob;
  updatedItem?: statusJob;
  itemIndex: number;
  pageNumber: number;
  fetchedPages: number[];
  pagedData: Record<string, statusJob[]>;
}

const PAGE_LIMIT = 30;

const EMPTY_APPLIED: AppliedGroup = {
  jenisorder_id: '',
  jenisorder_nama: '',
  statusjob: '',
  statusjob_nama: ''
};

const todayText = () => {
  const now = new Date();
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${pad(now.getDate())}-${pad(
    now.getMonth() + 1
  )}-${now.getFullYear()}`;
};

/** Pesan galat form RHF (termasuk baris detail) untuk alert saat simpan ditolak. */
const collectFormMessages = (
  errors: unknown,
  path: string[] = []
): string[] => {
  if (!errors || typeof errors !== 'object') return [];
  const node = errors as Record<string, unknown> & { message?: unknown };
  if (typeof node.message === 'string' && node.message) {
    const index = path[0] === 'details' ? Number(path[1]) : NaN;
    return [
      Number.isFinite(index)
        ? `BARIS ${index + 1}: ${node.message}`
        : node.message
    ];
  }
  return Object.entries(node)
    .filter(([key]) => key !== 'ref')
    .flatMap(([key, value]) => collectFormMessages(value, [...path, key]));
};

const GridStatusJob = () => {
  const { alert } = useAlert();
  const dispatch = useDispatch();
  const { clearError } = useFormError();
  const { theme, resolvedTheme } = useTheme();
  const isDark = theme === 'dark' || resolvedTheme === 'dark';
  const { user } = useSelector((state: RootState) => state.auth);
  const { hasPermission, loading: loadingPermission } = usePermissions();
  const { generateReport, generateExport } = useReportPdfContext();
  const {
    selectedDate,
    selectedDate2,
    selectedJenisOrderan,
    selectedJenisOrderanNama,
    selectedJenisStatusJob,
    selectedJenisStatusJobNama,
    onReload
  } = useSelector((state: RootState) => state.filter);

  const gridRef = useRef<DataGridHandle>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);
  const contextMenuRef = useRef<HTMLDivElement | null>(null);
  const debounceTimerRef = useRef<NodeJS.Timeout | null>(null);
  const resizeDebounceTimeout = useRef<NodeJS.Timeout | null>(null);
  const inputColRefs = useRef<{ [key: string]: HTMLInputElement | null }>({});
  const abortControllerRef = useRef<AbortController | null>(null);

  const [mode, setMode] = useState<string>('');
  const [totalPages, setTotalPages] = useState(1);
  const [inputValue, setInputValue] = useState('');
  const [addFormKey, setAddFormKey] = useState(0);
  const [dataGridKey, setDataGridKey] = useState(0);
  const [currentPage, setCurrentPage] = useState(1);
  const [popOver, setPopOver] = useState<boolean>(false);
  const [selectedRow, setSelectedRow] = useState<number>(0);
  const [columnsOrder, setColumnsOrder] = useState<readonly number[]>([]);
  const [applied, setApplied] = useState<AppliedGroup>(EMPTY_APPLIED);
  // Halaman yang sedang dimuat: nomor halaman -> baris. rows = gabungan urut.
  const [pages, setPages] = useState<Record<number, statusJob[]>>({});
  const [contextMenu, setContextMenu] = useState<{
    x: number;
    y: number;
  } | null>(null);
  const [columnsWidth, setColumnsWidth] = useState<{ [key: string]: number }>(
    {}
  );
  const [filters, setFilters] = useState<Filter>({
    page: 1,
    limit: PAGE_LIMIT,
    // Jenis order & jenis status kosong sampai Reload pertama: backend
    // mengembalikan data kosong, bukan seluruh tanggal.
    filters: {
      ...filterStatusJob,
      tglDari: selectedDate,
      tglSampai: selectedDate2
    },
    search: '',
    sortBy: 'tglstatus',
    sortDirection: 'asc'
  });

  const {
    data: allDataStatusJob,
    isLoading: isLoadingStatusJob,
    refetch
  } = useGetAllStatusJob(
    { ...filters, page: currentPage },
    abortControllerRef.current?.signal
  );

  const { mutateAsync: createStatusJob, isLoading: isLoadingCreate } =
    useCreateStatusJob();
  const { mutateAsync: updateStatusJob, isLoading: isLoadingUpdate } =
    useUpdateStatusJob();
  const { mutateAsync: deleteStatusJob, isLoading: isLoadingDelete } =
    useDeleteStatusJob();

  const forms = useForm<statusJobHeaderInput>({
    // Hapus tidak butuh isian form yang valid.
    resolver:
      mode === 'delete' ? undefined : zodResolver(statusJobHeaderSchema),
    mode: 'onSubmit'
  });

  const rows = useMemo(
    () =>
      Object.keys(pages)
        .map(Number)
        .sort((a, b) => a - b)
        .flatMap((page) => pages[page]),
    [pages]
  );
  const startRow = useMemo(() => {
    const keys = Object.keys(pages).map(Number);
    return keys.length ? (Math.min(...keys) - 1) * PAGE_LIMIT + 1 : 1;
  }, [pages]);

  const resetPaging = () => {
    setPages({});
    setCurrentPage(1);
    setSelectedRow(0);
  };

  /** Pasang pilihan filter (jenis order, jenis status, periode) ke grid. */
  const applySelection = () => {
    cancelPreviousRequest(abortControllerRef);
    setApplied({
      jenisorder_id: selectedJenisOrderan ?? '',
      jenisorder_nama: selectedJenisOrderanNama ?? '',
      statusjob: selectedJenisStatusJob ?? '',
      statusjob_nama: selectedJenisStatusJobNama ?? ''
    });
    setFilters((prev) => ({
      ...prev,
      page: 1,
      filters: {
        ...prev.filters,
        tglDari: selectedDate,
        tglSampai: selectedDate2,
        jenisOrderan: selectedJenisOrderan ?? '',
        jenisStatusJob: selectedJenisStatusJob ?? ''
      }
    }));
    resetPaging();
  };

  const debouncedFilterUpdate = useRef(
    debounce((colKey: string, value: string) => {
      setFilters((prev) => ({
        ...prev,
        filters: { ...prev.filters, [colKey]: value },
        page: 1,
        search: ''
      }));
      resetPaging();
    }, 300)
  ).current;

  const handleFilterInputChange = useCallback(
    (colKey: string, value: string) => {
      cancelPreviousRequest(abortControllerRef);
      setInputValue(''); // Reset global search input saat filter kolom diubah
      debouncedFilterUpdate(colKey, value);
    },
    []
  );

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    cancelPreviousRequest(abortControllerRef);
    const searchValue = e.target.value;
    setInputValue(searchValue);

    if (debounceTimerRef.current) clearTimeout(debounceTimerRef.current);

    debounceTimerRef.current = setTimeout(() => {
      setFilters((prev) => ({
        ...prev,
        filters: { ...prev.filters, tglstatus: '' },
        search: searchValue,
        page: 1
      }));
      resetPaging();

      setTimeout(() => {
        gridRef?.current?.selectCell({ rowIdx: 0, idx: 1 });
      }, 100);
      setTimeout(() => {
        inputRef.current?.focus();
      }, 200);
    }, 300);
  };

  const handleClearFilter = useCallback((colKey: string) => {
    cancelPreviousRequest(abortControllerRef);
    debouncedFilterUpdate.cancel();

    setFilters((prev) => ({
      ...prev,
      filters: { ...prev.filters, [colKey]: '' },
      page: 1
    }));
    resetPaging();
  }, []);

  const handleClearInput = () => {
    setFilters((prev) => ({ ...prev, search: '', page: 1 }));
    setInputValue('');
    resetPaging();
  };

  const handleSort = (column: string) => {
    cancelPreviousRequest(abortControllerRef);
    const originalIndex = columns.findIndex((col) => col.key === column);
    // Index tampilan mengikuti urutan kolom hasil drag; tanpa reorder = index asli.
    const displayIndex =
      columnsOrder.length > 0
        ? columnsOrder.findIndex((idx) => idx === originalIndex)
        : originalIndex;

    const newSortOrder =
      filters.sortBy === column && filters.sortDirection === 'asc'
        ? 'desc'
        : 'asc';

    setFilters((prev) => ({
      ...prev,
      sortBy: column,
      sortDirection: newSortOrder,
      page: 1
    }));
    resetPaging();
    setTimeout(() => {
      gridRef?.current?.selectCell({ rowIdx: 0, idx: displayIndex });
    }, 250);
  };

  const columns = useMemo((): Column<statusJob>[] => {
    return [
      {
        key: 'nomor',
        name: 'NO',
        width: 50,
        headerCellClass: 'column-headers',
        renderHeaderCell: () => (
          <div className="flex h-full flex-col items-center gap-1">
            <div className="headers-cell h-[50%] items-center justify-center text-center">
              <p className="text-sm font-normal">No.</p>
            </div>

            <div
              className="flex h-[50%] w-full cursor-pointer items-center justify-center"
              onClick={() => {
                debouncedFilterUpdate.cancel();
                setFilters((prev) => ({
                  ...prev,
                  search: '',
                  filters: { ...prev.filters, tglstatus: '' },
                  page: 1
                }));
                setInputValue('');
                resetPaging();
                setTimeout(() => {
                  gridRef?.current?.selectCell({ rowIdx: 0, idx: 1 });
                }, 0);
              }}
            >
              <FaTimes className="bg-red-500 text-white" />
            </div>
          </div>
        ),
        renderCell: (props: any) => (
          <div className="flex h-full w-full cursor-pointer items-center justify-center text-sm">
            {startRow + props.rowIdx}
          </div>
        )
      },
      {
        key: 'tglstatus',
        name: 'tgl status',
        resizable: true,
        draggable: true,
        headerCellClass: 'column-headers',
        width: 250,
        renderHeaderCell: () => (
          <div className="flex h-full cursor-pointer flex-col items-center gap-1">
            <div
              className="headers-cell h-[50%]"
              onClick={() => handleSort('tglstatus')}
              onContextMenu={(event) =>
                setContextMenu(handleContextMenu(event))
              }
            >
              <p
                className={`text-sm ${
                  filters.sortBy === 'tglstatus' ? 'font-bold' : 'font-normal'
                }`}
              >
                {applied.statusjob_nama
                  ? `TANGGAL ${applied.statusjob_nama}`
                  : 'TANGGAL STATUS'}
              </p>
              <div className="ml-2">
                {filters.sortBy === 'tglstatus' &&
                filters.sortDirection === 'asc' ? (
                  <FaSortUp className="font-bold" />
                ) : filters.sortBy === 'tglstatus' &&
                  filters.sortDirection === 'desc' ? (
                  <FaSortDown className="font-bold" />
                ) : (
                  <FaSort className="text-zinc-400" />
                )}
              </div>
            </div>

            <div className="relative h-[50%] w-full px-1">
              <FilterInput
                colKey="tglstatus"
                value={filters.filters.tglstatus || ''}
                onChange={(value) =>
                  handleFilterInputChange('tglstatus', value)
                }
                onClear={() => handleClearFilter('tglstatus')}
                inputRef={(el) => {
                  inputColRefs.current['tglstatus'] = el;
                }}
              />
            </div>
          </div>
        ),
        renderCell: (props: any) => {
          const columnFilter = filters.filters.tglstatus || '';
          const cellValue = props.row.tglstatus || '';
          return (
            <TooltipProvider delayDuration={0}>
              <Tooltip>
                <TooltipTrigger asChild>
                  <div className="m-0 flex h-full cursor-pointer items-center p-0 text-sm">
                    {highlightText(cellValue, filters.search, columnFilter)}
                  </div>
                </TooltipTrigger>
                <TooltipContent
                  side="right"
                  className="rounded-none border border-zinc-400 bg-white text-sm text-zinc-900"
                >
                  <p>{cellValue}</p>
                </TooltipContent>
              </Tooltip>
            </TooltipProvider>
          );
        }
      }
    ];
  }, [filters, applied.statusjob_nama, startRow]);

  const orderedColumns = useMemo(() => {
    if (Array.isArray(columnsOrder) && columnsOrder.length > 0) {
      // Hanya kolom yang key-nya ada di columnsWidth (kolom yang disimpan).
      const filteredColumns = columns.filter((col) =>
        Object.prototype.hasOwnProperty.call(columnsWidth, col.key)
      );
      return columnsOrder
        .map((orderIndex) => filteredColumns[orderIndex])
        .filter((col) => col !== undefined);
    }
    return columns;
  }, [columns, columnsOrder, columnsWidth]);

  const finalColumns = useMemo(() => {
    return orderedColumns.map((col) => ({
      ...col,
      width: columnsWidth[col.key] ?? col.width
    }));
  }, [orderedColumns, columnsWidth]);

  // ─── Hak akses ────────────────────────────────────────────────────────────
  // Selain hak CRUD halaman (STATUS-JOB), user harus punya hak
  // `ORDERAN<JENIS> -> <STATUS> -> YA` (mis. ORDERANMUATAN / MASUK GUDANG -> YA)
  // untuk jenis order & status yang sedang tampil.
  const canInputStatus =
    !!applied.jenisorder_nama &&
    !!applied.statusjob_nama &&
    hasPermission(
      `ORDERAN${applied.jenisorder_nama}`,
      `${applied.statusjob_nama} -> YA`
    );

  const groupOf = (row: statusJob) => ({
    tglstatus: row.tglstatus,
    jenisorder_id: row.jenisorder_id,
    statusjob: row.statusjob
  });

  const resetAddForm = () => {
    forms.reset({
      tglstatus: todayText(),
      jenisorder_id: applied.jenisorder_id,
      jenisorder_nama: applied.jenisorder_nama,
      statusjob: applied.statusjob,
      statusjob_nama: applied.statusjob_nama,
      details: []
    });
    setAddFormKey((key) => key + 1);
  };

  const handleAdd = () => {
    if (!applied.jenisorder_id || !applied.statusjob) {
      alert({
        title: 'PILIH JENIS ORDERAN DAN JENIS STATUS, LALU KLIK RELOAD!',
        variant: 'danger',
        submitText: 'OK'
      });
      return;
    }
    setMode('add');
    resetAddForm();
    setPopOver(true);
  };

  const handleEdit = async () => {
    const row = rows[selectedRow];
    if (!row) {
      alert({
        title: 'PILIH DATA YANG INGIN DI EDIT!',
        variant: 'danger',
        submitText: 'OK'
      });
      return;
    }

    const result = await checkValidationStatusJobFn({
      aksi: 'EDIT',
      ...groupOf(row)
    });
    if (result.data.status === 'failed') {
      alert({
        title: result.data.message,
        variant: 'danger',
        submitText: 'OK'
      });
      return;
    }
    setMode('edit');
    setPopOver(true);
  };

  const handleDelete = async () => {
    const row = rows[selectedRow];
    if (!row) {
      alert({
        title: 'PILIH DATA YANG INGIN DI HAPUS!',
        variant: 'danger',
        submitText: 'OK'
      });
      return;
    }

    try {
      dispatch(setProcessing());
      const result = await checkValidationStatusJobFn({
        aksi: 'DELETE',
        ...groupOf(row)
      });
      if (result.data.status === 'failed') {
        alert({
          title: result.data.message,
          variant: 'danger',
          submitText: 'OK'
        });
        return;
      }
      setMode('delete');
      setPopOver(true);
    } finally {
      dispatch(setProcessed());
    }
  };

  const handleView = () => {
    if (!rows[selectedRow]) return;
    setMode('view');
    setPopOver(true);
  };

  const handleClose = () => {
    setPopOver(false);
    setMode('');
    clearError();
    forms.reset();
  };

  // Cetak & export dijalankan di BACKEND (background job + socket); progres
  // muncul di toast. Yang dikirim hanya kunci kelompok baris terpilih — laporan
  // memuat seluruh job kelompok itu.
  const handleExportExcel = async () => {
    const row = rows[selectedRow];
    if (!row) {
      alert({
        title: 'PILIH DATA YANG INGIN DI EXPORT!',
        variant: 'danger',
        submitText: 'OK'
      });
      return;
    }
    await generateExport({
      label: 'Export Status Job',
      payload: groupOf(row),
      apiFn: generateStatusJobExportFn
    });
  };

  const handleReport = async () => {
    const row = rows[selectedRow];
    if (!row) {
      alert({
        title: 'PILIH DATA YANG INGIN DI CETAK!',
        variant: 'danger',
        submitText: 'OK'
      });
      return;
    }
    await generateReport({
      label: 'Status Job',
      payload: {
        mrtName: 'LaporanStatusJob.mrt',
        ...groupOf(row),
        judullaporan: 'LAPORAN STATUS JOB'
      },
      apiFn: generateStatusJobReportFn,
      onExport: () => handleExportExcel()
    });
  };

  // ─── Setelah simpan / hapus ───────────────────────────────────────────────

  /**
   * Pasang jendela halaman dari respons simpan (tanpa Redis) dan fokus ke baris
   * yang baru disimpan (dicari lewat id kelompok; itemIndex hanya cadangan).
   */
  const applyWindow = (data: SaveResponse, focusId?: string) => {
    const nextPages: Record<number, statusJob[]> = {};
    data.fetchedPages.forEach((page) => {
      nextPages[page] = data.pagedData[String(page)] ?? [];
    });
    const flat = data.fetchedPages.flatMap((page) => nextPages[page]);
    const found = focusId ? flat.findIndex((row) => row.id === focusId) : -1;
    const target =
      found >= 0
        ? found
        : Math.min(Math.max(data.itemIndex, 0), Math.max(flat.length - 1, 0));

    setPages(nextPages);
    setCurrentPage(data.pageNumber);
    setSelectedRow(target);
    dispatch(setHeaderData(flat[target] ?? {}));
    setTimeout(() => {
      gridRef?.current?.selectCell({ rowIdx: target, idx: 1 });
    }, 200);
  };

  const onSaved = (
    data: SaveResponse,
    item: statusJob | undefined,
    keepOpenModal: boolean
  ) => {
    dispatch(setClearLookup(true));
    clearError();
    applyWindow(data, item?.id);

    if (keepOpenModal) {
      setMode('add');
      resetAddForm();
      setPopOver(true);
      return;
    }
    forms.reset();
    setPopOver(false);
    setMode('');
  };

  const onDeleted = (row: statusJob) => {
    setPopOver(false);
    setMode('');
    setPages((prev) =>
      Object.fromEntries(
        Object.entries(prev).map(([page, list]) => [
          page,
          list.filter((item) => item.id !== row.id)
        ])
      )
    );
    const next = Math.max(0, selectedRow - 1);
    setSelectedRow(next);
    setTimeout(() => {
      gridRef?.current?.selectCell({ rowIdx: next, idx: 1 });
    }, 100);
    // Segarkan halaman aktif supaya jumlah & batas halaman ikut benar.
    void refetch();
  };

  const onSubmit = async (
    values: statusJobHeaderInput,
    keepOpenModal: unknown = false
  ) => {
    clearError();
    const row = rows[selectedRow];
    // handleSubmit meneruskan event sebagai argumen kedua (Enter di form); hanya
    // `true` dari tombol "Save & Add" yang menahan modal tetap terbuka.
    const keepOpen = keepOpenModal === true;

    try {
      dispatch(setProcessing());

      if (mode === 'delete') {
        if (!row) return;
        await deleteStatusJob(groupOf(row));
        onDeleted(row);
        return;
      }

      if (mode === 'add') {
        const data: SaveResponse = await createStatusJob({
          ...values,
          ...filters // search, filters, sortBy, sortDirection, limit: posisi baris
        });
        onSaved(data, data.newItem, keepOpen);
        return;
      }

      if (mode === 'edit' && row) {
        const data: SaveResponse = await updateStatusJob({
          tglstatus: row.tglstatus,
          fields: { ...values, ...filters }
        });
        onSaved(data, data.updatedItem, false);
      }
    } catch (error: any) {
      // Error 400/409/404/500 sudah ditampilkan hook (form / alert).
      if (error?.response?.status === undefined) console.error(error);
    } finally {
      dispatch(setProcessed());
    }
  };

  const onInvalid = (errors: unknown) => {
    const messages = collectFormMessages(errors);
    if (messages.length) {
      alert({
        title: messages.slice(0, 3).join(' | '),
        variant: 'danger',
        submitText: 'OK'
      });
    }
  };

  const onColumnResize = (index: number, width: number) => {
    const columnKey = columns[columnsOrder[index]].key;
    const newWidthMap = { ...columnsWidth, [columnKey]: width };
    setColumnsWidth(newWidthMap);

    if (resizeDebounceTimeout.current) {
      clearTimeout(resizeDebounceTimeout.current);
    }
    // Simpan setelah 300ms sejak resize terakhir.
    resizeDebounceTimeout.current = setTimeout(() => {
      saveGridConfig(user.id, 'GridStatusJob', [...columnsOrder], newWidthMap);
    }, 300);
  };

  const onColumnsReorder = (sourceKey: string, targetKey: string) => {
    setColumnsOrder((prevOrder) => {
      const sourceIndex = prevOrder.findIndex(
        (index) => columns[index].key === sourceKey
      );
      const targetIndex = prevOrder.findIndex(
        (index) => columns[index].key === targetKey
      );

      const newOrder = [...prevOrder];
      newOrder.splice(targetIndex, 0, newOrder.splice(sourceIndex, 1)[0]);

      saveGridConfig(user.id, 'GridStatusJob', [...newOrder], columnsWidth);
      return newOrder;
    });
  };

  const handleClickOutside = (event: MouseEvent) => {
    if (
      contextMenuRef.current &&
      !contextMenuRef.current.contains(event.target as Node)
    ) {
      setContextMenu(null);
    }
  };

  document.querySelectorAll('.column-headers').forEach((element) => {
    element.classList.remove('c1kqdw7y7-0-0-beta-47');
  });

  function handleCellClick(args: CellClickArgs<statusJob>) {
    const rowIndex = rows.findIndex((r) => r.id === args.row.id);
    if (rowIndex !== -1) {
      setSelectedRow(rowIndex);
      dispatch(setHeaderData(rows[rowIndex]));
    }
  }

  function getRowClass(row: statusJob) {
    return rows[selectedRow]?.id === row.id ? 'selected-row' : '';
  }

  function rowKeyGetter(row: statusJob) {
    return row.id;
  }

  function isAtTop({ currentTarget }: React.UIEvent<HTMLDivElement>): boolean {
    return currentTarget.scrollTop <= 10;
  }

  function isAtBottom(event: React.UIEvent<HTMLDivElement>): boolean {
    const { currentTarget } = event;
    if (!currentTarget) return false;

    return (
      currentTarget.scrollTop + currentTarget.clientHeight >=
      currentTarget.scrollHeight - 2
    );
  }

  /** Muat halaman berikut/sebelumnya yang belum ada di `pages` saat scroll mentok. */
  function handleScroll(event: React.UIEvent<HTMLDivElement>) {
    if (isLoadingStatusJob || rows.length === 0) return;
    const keys = Object.keys(pages)
      .map(Number)
      .sort((a, b) => a - b);
    if (keys.length === 0) return;

    if (isAtBottom(event)) {
      const next = keys[keys.length - 1] + 1;
      if (next <= totalPages && !(next in pages)) setCurrentPage(next);
    }
    if (isAtTop(event)) {
      const prev = keys[0] - 1;
      if (prev >= 1 && !(prev in pages)) setCurrentPage(prev);
    }
  }

  function handleKeyDown(
    args: CellKeyDownArgs<statusJob>,
    event: React.KeyboardEvent
  ) {
    const visibleRowCount = 10;

    if (event.key === 'ArrowDown') {
      setSelectedRow((prev) => Math.min(prev + 1, rows.length - 1));
    } else if (event.key === 'ArrowUp') {
      setSelectedRow((prev) => Math.max(prev - 1, 0));
    } else if (event.key === 'PageDown') {
      setSelectedRow((prev) =>
        Math.min(prev + visibleRowCount - 2, rows.length - 1)
      );
    } else if (event.key === 'PageUp') {
      setSelectedRow((prev) => Math.max(prev - visibleRowCount + 2, 0));
    }
  }

  // ─── Efek ─────────────────────────────────────────────────────────────────

  useEffect(() => {
    return () => {
      if (debounceTimerRef.current) clearTimeout(debounceTimerRef.current);
      if (resizeDebounceTimeout.current) {
        clearTimeout(resizeDebounceTimeout.current);
      }
      debouncedFilterUpdate.cancel();
    };
  }, []);

  useEffect(() => {
    loadGridConfig(
      user.id,
      'GridStatusJob',
      columns,
      setColumnsOrder,
      setColumnsWidth
    );
  }, []);

  // Filter (jenis order, jenis status, periode) hanya dipasang saat Reload:
  // FilterGrid menyalakan onReload setelah default MUATAN / MASUK GUDANG
  // ditemukan, dan setiap kali user menekan tombol Reload.
  useEffect(() => {
    if (onReload) applySelection();
  }, [onReload]);

  // Data halaman aktif masuk ke `pages`. Halaman yang dimuat DI ATAS jendela
  // menggeser index baris, jadi baris terpilih ikut digeser.
  useEffect(() => {
    if (!allDataStatusJob) return;
    const incoming = allDataStatusJob.data ?? [];
    const keys = Object.keys(pages).map(Number);
    if (keys.length > 0 && currentPage < Math.min(...keys)) {
      setSelectedRow((prev) => prev + incoming.length);
    }
    setPages((prev) => ({ ...prev, [currentPage]: incoming }));
    setTotalPages(Math.max(1, allDataStatusJob.pagination?.totalPages ?? 1));
  }, [allDataStatusJob]);

  // Baris pertama otomatis terpilih setelah data baru dimuat dari halaman 1.
  useEffect(() => {
    if (rows.length > 0 && selectedRow >= rows.length) {
      setSelectedRow(rows.length - 1);
    }
  }, [rows, selectedRow]);

  // Detail (GridStatusJobMasukGudang) membaca kelompok terpilih dari Redux.
  useEffect(() => {
    dispatch(setHeaderData(rows[selectedRow] ?? {}));
  }, [rows, selectedRow, dispatch]);

  // Isian header form (edit/view/delete) mengikuti baris terpilih.
  useEffect(() => {
    if (!popOver || mode === 'add') return;
    const row = rows[selectedRow];
    if (!row) return;
    forms.setValue('tglstatus', row.tglstatus);
    forms.setValue('jenisorder_id', row.jenisorder_id);
    forms.setValue('jenisorder_nama', row.jenisorder_nama);
    forms.setValue('statusjob', row.statusjob);
    forms.setValue('statusjob_nama', row.statusjob_nama);
  }, [forms, selectedRow, rows, mode, popOver]);

  useEffect(() => {
    const headerCells = document.querySelectorAll('.rdg-header-row .rdg-cell');
    headerCells.forEach((cell) => {
      cell.setAttribute('tabindex', '-1');
    });
  }, []);

  useEffect(() => {
    window.addEventListener('mousedown', handleClickOutside);
    return () => {
      window.removeEventListener('mousedown', handleClickOutside);
    };
  }, []);

  useEffect(() => {
    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        forms.reset();
        setMode('');
        clearError();
        setPopOver(false);
        dispatch(clearOpenName());
      }
    };

    document.addEventListener('keydown', handleEscape);
    return () => {
      document.removeEventListener('keydown', handleEscape);
    };
  }, [forms]);

  return (
    <div className={`flex h-[100%] w-full justify-center`}>
      <div className="flex h-[100%] w-full flex-col rounded-sm border border-border bg-background">
        <div className="flex h-[38px] w-full flex-row items-center justify-between rounded-t-sm border-b border-border bg-background-grid-header px-2">
          <div className="flex flex-row items-center">
            <label htmlFor="" className="text-xs">
              SEARCH :
            </label>
            <div className="relative flex w-[200px] flex-row items-center">
              <Input
                ref={inputRef}
                value={inputValue}
                onChange={(e) => {
                  handleInputChange(e);
                }}
                className="m-2 h-[28px] w-[200px] rounded-sm"
                placeholder="Type to search..."
              />
              {(filters.search !== '' || inputValue !== '') && (
                <Button
                  type="button"
                  variant="ghost"
                  className="absolute right-2 text-gray-500 hover:bg-transparent"
                  onClick={handleClearInput}
                >
                  <Image src={IcClose} width={15} height={15} alt="close" />
                </Button>
              )}
            </div>
          </div>
          <div className="flex flex-row items-center">
            <DraggableColumn
              defaultColumns={columns}
              saveColumns={finalColumns}
              userId={user.id}
              gridName="GridStatusJob"
              setColumnsOrder={setColumnsOrder}
              setColumnsWidth={setColumnsWidth}
              onReset={() => {
                setDataGridKey((prevKey) => prevKey + 1);
                gridRef?.current?.selectCell({ rowIdx: 0, idx: 0 });
              }}
            />
          </div>
        </div>

        <DataGrid
          key={dataGridKey}
          ref={gridRef}
          columns={finalColumns}
          rows={rows}
          rowKeyGetter={rowKeyGetter}
          rowClass={getRowClass}
          onCellClick={handleCellClick}
          headerRowHeight={70}
          rowHeight={30}
          className={`${isDark ? 'rdg-dark' : 'rdg-light'} fill-grid`}
          enableVirtualization={false}
          onColumnResize={onColumnResize}
          onColumnsReorder={onColumnsReorder}
          onCellKeyDown={handleKeyDown}
          onScroll={handleScroll}
          renderers={{
            noRowsFallback: <EmptyRowsRenderer />
          }}
        />
        <div className="flex flex-row justify-between border border-x-0 border-b-0 border-border bg-background-grid-header p-2">
          <ActionButton
            module="STATUS-JOB"
            onAdd={handleAdd}
            onDelete={handleDelete}
            onView={handleView}
            onEdit={handleEdit}
            // Subject = kelas ACO (tag controller), action = method HTTP; selain
            // itu butuh hak `ORDERAN<JENIS> -> <STATUS> -> YA`.
            disableAdd={
              loadingPermission ||
              !hasPermission('STATUS-JOB', 'POST') ||
              !canInputStatus
            }
            disableEdit={
              loadingPermission ||
              !hasPermission('STATUS-JOB', 'PUT') ||
              !canInputStatus
            }
            disableDelete={
              loadingPermission ||
              !hasPermission('STATUS-JOB', 'DELETE') ||
              !canInputStatus
            }
            disableView={
              loadingPermission || !hasPermission('STATUS-JOB', 'GET')
            }
            rowsLength={rows.length}
            totalItems={
              allDataStatusJob ? allDataStatusJob.pagination.totalItems : 0
            }
            startRow={startRow}
            customActions={[
              {
                label: 'Print',
                icon: <FaPrint />,
                shortcut: 'P',
                onClick: () => handleReport(),
                className: 'bg-cyan-500 hover:bg-cyan-700'
              },
              {
                label: 'Export',
                icon: <FaFileExport />,
                onClick: () => handleExportExcel(),
                className: 'bg-green-600 hover:bg-green-700'
              }
            ]}
          />
          {isLoadingStatusJob ? <LoadRowsRenderer /> : null}
          {contextMenu && (
            <div
              ref={contextMenuRef}
              className="bg-background-input"
              style={{
                position: 'fixed', // Fixed agar koordinat sesuai dengan viewport
                top: contextMenu.y,
                left: contextMenu.x,
                boxShadow: '0px 4px 8px rgba(0, 0, 0, 0.2)',
                padding: '8px',
                borderRadius: '4px',
                zIndex: 1000
              }}
            >
              <Button
                variant="default"
                onClick={() => {
                  resetGridConfig(
                    user.id,
                    'GridStatusJob',
                    columns,
                    setColumnsOrder,
                    setColumnsWidth
                  );
                  setContextMenu(null);
                  setDataGridKey((prevKey) => prevKey + 1);
                  gridRef?.current?.selectCell({ rowIdx: 0, idx: 0 });
                }}
              >
                Reset
              </Button>
            </div>
          )}
        </div>
      </div>
      <FormStatusJobMasukGudang
        key={addFormKey}
        popOver={popOver}
        handleClose={handleClose}
        setPopOver={setPopOver}
        isLoadingCreate={isLoadingCreate}
        isLoadingUpdate={isLoadingUpdate}
        isLoadingDelete={isLoadingDelete}
        forms={forms}
        mode={mode}
        onSubmit={forms.handleSubmit(onSubmit as any, onInvalid)}
      />
    </div>
  );
};

export default GridStatusJob;
