'use client';
import React, {
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState
} from 'react';
import 'react-data-grid/lib/styles.scss';
import DataGrid, {
  CellClickArgs,
  CellSelectArgs,
  Column,
  DataGridHandle
} from 'react-data-grid';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useDispatch, useSelector } from 'react-redux';
import { useTheme } from 'next-themes';
import Image from 'next/image';
import {
  FaFileExport,
  FaPrint,
  FaSort,
  FaSortDown,
  FaSortUp,
  FaTimes
} from 'react-icons/fa';
import ActionButton from '@/components/custom-ui/ActionButton';
import DraggableColumn from '@/components/custom-ui/DraggableColumns';
import FilterInput from '@/components/custom-ui/FilterInput';
import FilterOptions from '@/components/custom-ui/FilterOptions';
import { highlightText } from '@/components/custom-ui/HighlightText';
import { EmptyRowsRenderer } from '@/components/EmptyRows';
import { LoadRowsRenderer } from '@/components/LoadRows';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Input } from '@/components/ui/input';
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue
} from '@/components/ui/select';
import { useReportPdfContext } from '@/hooks/ReportPdfProvider';
import { getRelasiFn } from '@/lib/apis/relasi.api';
import { getParameterFn } from '@/lib/apis/parameter.api';
import {
  generateRelasiExportFn,
  generateRelasiReportFn
} from '@/lib/apis/report.api';
import { useFormError } from '@/lib/hooks/formErrorContext';
import {
  useCreateRelasi,
  useDeleteRelasi,
  useGetRelasi,
  useUpdateRelasi
} from '@/lib/server/useRelasi';
import { setHeaderData } from '@/lib/store/headerSlice/headerSlice';
import {
  setProcessed,
  setProcessing
} from '@/lib/store/loadingSlice/loadingSlice';
import {
  clearOpenName,
  setClearLookup
} from '@/lib/store/lookupSlice/lookupSlice';
import { RootState } from '@/lib/store/store';
import {
  IRelasi,
  IRelasiFilter,
  IRelasiGridPosition
} from '@/lib/types/relasi.type';
import { IMeta } from '@/lib/types/error.type';
import {
  cancelPreviousRequest,
  handleContextMenu,
  loadGridConfig,
  resetGridConfig,
  saveGridConfig
} from '@/lib/utils';
import { RelasiInput, relasiSchema } from '@/lib/validations/relasi.validation';
import { NOMOR_CELL_BOX } from '@/constants/constant';
import IcClose from '@/public/image/x.svg';
import FormRelasi from './FormRelasi';

type FilterKey = keyof IRelasiFilter;
type FilterValues = Record<FilterKey, string>;
type StatusColumnKey = 'statusrelasi' | 'statustitip' | 'statusaktif';
type CoaColumnKey = 'coagiro_ket' | 'coapiutang_ket' | 'coahutang_ket';
type TextColumnKey = Exclude<FilterKey, StatusColumnKey | CoaColumnKey>;
type FormField = Exclude<keyof RelasiInput, 'id'>;
type PageCache = Map<number, IRelasi[]>;
type PrefetchFn = (
  pages: number[],
  existingCache?: PageCache,
  knownTotalPages?: number
) => Promise<void>;

interface Filter {
  page: number;
  limit: number;
  search: string;
  filters: FilterValues;
  sortBy: string;
  sortDirection: 'asc' | 'desc';
}

interface MemoBadge {
  MEMO?: string;
  SINGKATAN?: string;
  WARNA?: string;
  WARNATULISAN?: string;
}

const GRID_NAME = 'GridRelasi';
const PAGE_LIMIT = 50;
const WINDOW_SIZE = 5;
const STREAM_BUFFER_SIZE = 5;
const ROW_HEIGHT = 27;
const THRESHOLD_ROWS = 50;
const KEYBOARD_PAGE_ROWS = 8;
const INITIAL_PAGES = [1, 2, 3, 4, 5];

const EMPTY_FILTERS: FilterValues = {
  nama: '',
  statusrelasi: '',
  coagiro_ket: '',
  coapiutang_ket: '',
  coahutang_ket: '',
  statustitip: '',
  titipcabang: '',
  alamat: '',
  npwp: '',
  namapajak: '',
  alamatpajak: '',
  statusaktif: '',
  modifiedby: '',
  created_at: '',
  updated_at: ''
};

const EMPTY_FORM: Record<FormField, string> = {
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
const FORM_FIELDS = Object.keys(EMPTY_FORM) as FormField[];

const STATUS_KEYS: StatusColumnKey[] = [
  'statusrelasi',
  'statustitip',
  'statusaktif'
];
const STATUS_MEMO = {
  statusrelasi: 'statusrelasi_memo',
  statustitip: 'statustitip_memo',
  statusaktif: 'statusaktif_memo'
} as const;
const COA_CODE = {
  coagiro_ket: 'coagiro',
  coapiutang_ket: 'coapiutang',
  coahutang_ket: 'coahutang'
} as const;

const parseMemo = (memo: unknown): MemoBadge | null => {
  if (!memo) return null;
  if (typeof memo === 'object') return memo as MemoBadge;
  try {
    return JSON.parse(String(memo)) as MemoBadge;
  } catch {
    return null;
  }
};

const pageRange = (from: number, step: 1 | -1) =>
  Array.from({ length: STREAM_BUFFER_SIZE }, (_, i) => from + i * step);

const GridRelasi = () => {
  const { theme, resolvedTheme } = useTheme();
  const isDark = theme === 'dark' || resolvedTheme === 'dark';
  const dispatch = useDispatch();
  const { user } = useSelector((state: RootState) => state.auth);
  const userId = user?.id;
  const { clearError } = useFormError();
  const { generateReport, generateExport } = useReportPdfContext();

  const [filters, setFilters] = useState<Filter>({
    page: 1,
    limit: PAGE_LIMIT,
    search: '',
    filters: { ...EMPTY_FILTERS },
    sortBy: 'nama',
    sortDirection: 'asc'
  });
  const [inputValue, setInputValue] = useState('');
  const [filterResetKey, setFilterResetKey] = useState(0);
  const [selectedRow, setSelectedRow] = useState(0);
  const [selectedCellKey, setSelectedCellKey] = useState<string>('nomor');
  const [checkedRows, setCheckedRows] = useState<Set<string>>(new Set());
  const [mode, setMode] = useState('');
  const [popOver, setPopOver] = useState(false);
  // Dinaikkan tiap Save & Add agar LookUp di form re-init dari nilai default.
  const [addFormKey, setAddFormKey] = useState(0);
  const [isFilteringRows, setIsFilteringRows] = useState(false);
  const [dataGridKey, setDataGridKey] = useState(0);
  const [contextMenu, setContextMenu] = useState<{
    x: number;
    y: number;
  } | null>(null);
  const [columnsOrder, setColumnsOrder] = useState<readonly number[]>([]);
  const [columnsWidth, setColumnsWidth] = useState<Record<string, number>>({});

  const [shouldBulkFetch, setShouldBulkFetch] = useState(true);
  const [currentPage, setCurrentPage] = useState(1);
  const [visiblePages, setVisiblePages] = useState<number[]>(INITIAL_PAGES);
  const [pageDataCache, setPageDataCache] = useState<PageCache>(new Map());
  const [totalPages, setTotalPages] = useState(1);
  const [totalItems, setTotalItems] = useState(0);
  const [requestSignal, setRequestSignal] = useState<AbortSignal>();

  const gridRef = useRef<DataGridHandle>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);
  const inputColRefs = useRef<Record<string, HTMLInputElement | null>>({});
  const contextMenuRef = useRef<HTMLDivElement | null>(null);
  const abortControllerRef = useRef<AbortController | null>(null);
  const resizeDebounceTimeout = useRef<ReturnType<typeof setTimeout> | null>(
    null
  );
  const pendingUpdates = useRef<Partial<FilterValues>>({});
  const filterTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const lastDispatchedId = useRef<string | null>(null);
  const parameterDefaultsRef = useRef<
    Record<string, { id: string; text: string }>
  >({});

  const selectedRowRef = useRef(0);
  const selectedCellKeyRef = useRef('nomor');
  const pendingSelectIdxRef = useRef(1);
  const activeFilterInputRef = useRef<HTMLElement | null>(null);
  // Baris yang harus difokuskan (by-id) begitu window data berikutnya tampil.
  const pendingFocusIdRef = useRef<string | null>(null);
  // Menahan efek data selama window pasca-mutasi settle, supaya refetch yang
  // datang belakangan tidak menimpa fokus baris yang baru disimpan.
  const suppressRefetchRef = useRef(false);
  const isPageTransitionRef = useRef(false);
  const jumpToFirstRef = useRef(false);
  const jumpToLastRef = useRef(false);
  const interactionModeRef = useRef<'keyboard' | 'pointer'>('pointer');
  const reanchorFromKeyboardRef = useRef(false);

  const streamBufferRef = useRef<PageCache>(new Map());
  const prefetchingPagesRef = useRef<Set<number>>(new Set());
  // Naik setiap buffer dikosongkan; prefetch dari generasi lama dibuang.
  const bufferGenerationRef = useRef(0);

  const scrollContainerRef = useRef<HTMLDivElement | null>(null);
  const lastScrollTopRef = useRef(0);
  const pendingScrollAdjustment = useRef(0);
  // Ref (bukan state) agar dua event scroll beruntun tidak memicu dua kali.
  const scrollLockRef = useRef(false);

  const columnsRef = useRef<readonly Column<IRelasi>[]>([]);
  const finalColumnsRef = useRef<readonly Column<IRelasi>[]>([]);
  const windowStateRef = useRef<{
    visiblePages: number[];
    pageDataCache: PageCache;
    totalPages: number;
  }>({ visiblePages: INITIAL_PAGES, pageDataCache: new Map(), totalPages: 1 });
  const prefetchPagesRef = useRef<PrefetchFn>(async () => undefined);

  const forms = useForm<RelasiInput>({
    resolver: mode === 'delete' ? undefined : zodResolver(relasiSchema),
    mode: 'onSubmit',
    defaultValues: { ...EMPTY_FORM }
  });
  const {
    setFocus,
    formState: { isSubmitSuccessful }
  } = forms;

  const { mutateAsync: createRelasi, isLoading: isLoadingCreate } =
    useCreateRelasi();
  const { mutateAsync: updateRelasi, isLoading: isLoadingUpdate } =
    useUpdateRelasi();
  const { mutateAsync: deleteRelasi, isLoading: isLoadingDelete } =
    useDeleteRelasi();

  const {
    data: allRelasi,
    isLoading: isLoadingRelasi,
    isError: isErrorRelasi
  } = useGetRelasi(
    {
      ...filters,
      page: shouldBulkFetch ? 1 : currentPage,
      limit: shouldBulkFetch ? filters.limit * WINDOW_SIZE : filters.limit
    },
    requestSignal
  );

  const rows = useMemo(() => {
    const seen = new Set<string>();
    const combined: IRelasi[] = [];
    visiblePages.forEach((page) => {
      (pageDataCache.get(page) ?? []).forEach((row) => {
        if (seen.has(row.id)) return;
        seen.add(row.id);
        combined.push(row);
      });
    });
    return combined;
  }, [visiblePages, pageDataCache]);

  const minVisiblePage = useMemo(
    () => (visiblePages.length > 0 ? Math.min(...visiblePages) : 1),
    [visiblePages]
  );
  const startRow = (minVisiblePage - 1) * filters.limit + 1;
  const isAllSelected = useMemo(
    () => rows.length > 0 && rows.every((row) => checkedRows.has(row.id)),
    [rows, checkedRows]
  );

  const cancelInFlight = useCallback(() => {
    cancelPreviousRequest(abortControllerRef);
    setRequestSignal(abortControllerRef.current?.signal);
  }, []);

  const clearStreamBuffer = useCallback(() => {
    bufferGenerationRef.current += 1;
    streamBufferRef.current = new Map();
    prefetchingPagesRef.current = new Set();
  }, []);

  const resetBufferingCache = useCallback(() => {
    clearStreamBuffer();
    isPageTransitionRef.current = false;
    selectedRowRef.current = 0;
    setSelectedRow(0);
    setShouldBulkFetch(true);
    setCurrentPage(1);
    setPageDataCache(new Map());
    setVisiblePages(INITIAL_PAGES);
    scrollLockRef.current = false;
  }, [clearStreamBuffer]);

  const columnDisplayIndex = useCallback((key: string) => {
    const idx = finalColumnsRef.current.findIndex((col) => col.key === key);
    return idx >= 0 ? idx : 1;
  }, []);

  // Pergeseran window menggeser index baris; selection ikut digeser di render
  // yang sama dengan rows supaya highlight tidak berkedip.
  const shiftSelectionForWindow = useCallback((deltaRows: number) => {
    const next = Math.max(0, selectedRowRef.current + deltaRows);
    selectedRowRef.current = next;
    setSelectedRow(next);
    reanchorFromKeyboardRef.current = interactionModeRef.current === 'keyboard';
  }, []);

  const shiftWindow = useCallback(
    (
      page: number,
      pageRows: IRelasi[],
      direction: 'down' | 'up',
      pagesNow: number[],
      cacheNow: PageCache
    ) => {
      const nextPages =
        direction === 'down'
          ? [...pagesNow, page].slice(-WINDOW_SIZE)
          : [page, ...pagesNow].slice(0, WINDOW_SIZE);
      const removedPages = pagesNow.filter((p) => !nextPages.includes(p));
      const deltaRows =
        direction === 'down'
          ? -removedPages.reduce(
              (sum, p) => sum + (cacheNow.get(p)?.length ?? 0),
              0
            )
          : pageRows.length;

      isPageTransitionRef.current = true;
      pendingScrollAdjustment.current = deltaRows * ROW_HEIGHT;
      shiftSelectionForWindow(deltaRows);
      setVisiblePages(nextPages);
      setPageDataCache((prev) => {
        const next = new Map(prev);
        next.set(page, pageRows);
        removedPages.forEach((p) => next.delete(p));
        return next;
      });
    },
    [shiftSelectionForWindow]
  );

  const cancelPendingFilter = useCallback(() => {
    if (filterTimerRef.current) clearTimeout(filterTimerRef.current);
    filterTimerRef.current = null;
  }, []);

  const scheduleFilterUpdate = useCallback(
    (updates: Partial<FilterValues>) => {
      cancelPendingFilter();
      filterTimerRef.current = setTimeout(() => {
        filterTimerRef.current = null;
        // Buffer hanya berisi update yang belum di-flush.
        pendingUpdates.current = {};
        setFilters((prev) => ({
          ...prev,
          filters: { ...prev.filters, ...updates },
          search: '',
          page: 1
        }));
        setCheckedRows(new Set());
        resetBufferingCache();
      }, 300);
    },
    [cancelPendingFilter, resetBufferingCache]
  );

  const handleFilterInputChange = useCallback(
    (colKey: FilterKey, value: string) => {
      setInputValue('');
      cancelInFlight();
      pendingUpdates.current = { ...pendingUpdates.current, [colKey]: value };

      const active = document.activeElement as HTMLElement | null;
      const isColumnInput =
        !!active &&
        (active.classList.contains('filter-input') ||
          active.tagName === 'INPUT') &&
        active !== inputRef.current;
      activeFilterInputRef.current = isColumnInput ? active : null;
      pendingSelectIdxRef.current = columnDisplayIndex(colKey);

      scheduleFilterUpdate({ ...pendingUpdates.current });
    },
    [cancelInFlight, columnDisplayIndex, scheduleFilterUpdate]
  );

  const handleClearFilter = useCallback(
    (colKey: FilterKey) => {
      cancelInFlight();
      cancelPendingFilter();
      pendingUpdates.current = { ...pendingUpdates.current, [colKey]: '' };
      pendingSelectIdxRef.current = columnDisplayIndex(colKey);

      const updates = { ...pendingUpdates.current };
      pendingUpdates.current = {};
      setFilters((prev) => ({
        ...prev,
        filters: { ...prev.filters, ...updates },
        page: 1
      }));
      setCheckedRows(new Set());
      resetBufferingCache();
    },
    [
      cancelInFlight,
      cancelPendingFilter,
      columnDisplayIndex,
      resetBufferingCache
    ]
  );

  const handleClearAllFilters = useCallback(() => {
    cancelInFlight();
    cancelPendingFilter();
    pendingUpdates.current = {};
    activeFilterInputRef.current = null;
    pendingSelectIdxRef.current = 1;
    setInputValue('');
    setFilters((prev) => ({
      ...prev,
      search: '',
      filters: { ...EMPTY_FILTERS },
      page: 1
    }));
    setFilterResetKey((key) => key + 1);
    setCheckedRows(new Set());
    resetBufferingCache();
  }, [cancelInFlight, cancelPendingFilter, resetBufferingCache]);

  const handleSort = useCallback(
    (column: string) => {
      cancelInFlight();
      activeFilterInputRef.current = null;
      pendingSelectIdxRef.current = columnDisplayIndex(column);
      setFilters((prev) => ({
        ...prev,
        sortBy: column,
        sortDirection:
          prev.sortBy === column && prev.sortDirection === 'asc'
            ? 'desc'
            : 'asc',
        page: 1
      }));
      resetBufferingCache();
    },
    [cancelInFlight, columnDisplayIndex, resetBufferingCache]
  );

  const handleRowSelect = useCallback((rowId: string) => {
    setCheckedRows((prev) => {
      const next = new Set(prev);
      if (next.has(rowId)) {
        next.delete(rowId);
      } else {
        next.add(rowId);
      }
      return next;
    });
  }, []);

  const handleSelectAll = useCallback(() => {
    setCheckedRows(
      isAllSelected ? new Set() : new Set(rows.map((row) => row.id))
    );
  }, [isAllSelected, rows]);

  const columns = useMemo((): Column<IRelasi>[] => {
    const sortIcon = (key: string) => {
      if (filters.sortBy !== key) return <FaSort className="text-zinc-400" />;
      return filters.sortDirection === 'asc' ? (
        <FaSortUp className="font-bold" />
      ) : (
        <FaSortDown className="font-bold" />
      );
    };

    const sortableHeader = (
      key: string,
      label: string,
      filter: React.ReactNode
    ) => (
      <div
        title={label.toUpperCase()}
        className="flex h-full cursor-pointer flex-col items-center gap-1"
      >
        <div
          className="headers-cell h-[50%] px-8"
          onClick={() => handleSort(key)}
          onContextMenu={(event) => setContextMenu(handleContextMenu(event))}
        >
          <p
            className={`text-sm ${
              filters.sortBy === key ? 'font-bold' : 'font-normal'
            }`}
          >
            {label}
          </p>
          <div className="ml-2">{sortIcon(key)}</div>
        </div>
        <div className="relative h-[50%] w-full px-1">{filter}</div>
      </div>
    );

    const filterInput = (key: FilterKey) => (
      <FilterInput
        colKey={key}
        value={filters.filters[key] || ''}
        onChange={(value) => handleFilterInputChange(key, value)}
        onClear={() => handleClearFilter(key)}
        inputRef={(el) => {
          inputColRefs.current[key] = el;
        }}
      />
    );

    const textColumn = (
      key: TextColumnKey,
      label: string,
      width: number
    ): Column<IRelasi> => ({
      key,
      name: label,
      resizable: true,
      draggable: true,
      width,
      headerCellClass: 'column-headers',
      renderHeaderCell: () => sortableHeader(key, label, filterInput(key)),
      renderCell: ({ row }) => {
        const cellValue = row[key] ?? '';
        return (
          <div
            title={cellValue}
            className="m-0 flex h-full cursor-pointer items-center p-0 text-sm"
          >
            {highlightText(cellValue, filters.search, filters.filters[key])}
          </div>
        );
      }
    });

    // Sel menampilkan keterangan COA; kodenya ada di tooltip.
    const coaColumn = (
      key: CoaColumnKey,
      label: string,
      width: number
    ): Column<IRelasi> => ({
      key,
      name: label,
      resizable: true,
      draggable: true,
      width,
      headerCellClass: 'column-headers',
      renderHeaderCell: () => sortableHeader(key, label, filterInput(key)),
      renderCell: ({ row }) => {
        const code = row[COA_CODE[key]] ?? '';
        const cellValue = row[key] ?? code;
        return (
          <div
            title={[code, row[key]].filter(Boolean).join(' - ')}
            className="m-0 flex h-full cursor-pointer items-center p-0 text-sm"
          >
            {highlightText(cellValue, filters.search, filters.filters[key])}
          </div>
        );
      }
    });

    const statusColumn = (
      key: StatusColumnKey,
      label: string,
      grp: string,
      width: number
    ): Column<IRelasi> => ({
      key,
      name: label,
      resizable: true,
      draggable: true,
      width,
      headerCellClass: 'column-headers',
      renderHeaderCell: () =>
        sortableHeader(
          key,
          label,
          <FilterOptions
            key={`${key}-${filterResetKey}`}
            columnKey={key}
            endpoint="parameter"
            value="id"
            label="text"
            filterBy={{ grp, subgrp: grp }}
            onChange={(value) => handleFilterInputChange(key, value)}
          />
        ),
      renderCell: ({ row }) => {
        const memo = parseMemo(row[STATUS_MEMO[key]]);
        if (!memo) {
          return (
            <div title="N/A" className="text-xs text-gray-500">
              N/A
            </div>
          );
        }
        return (
          <div
            title={memo.MEMO}
            className="flex h-full w-full items-center justify-center py-1"
          >
            <div
              className="m-0 flex h-full w-fit cursor-pointer items-center justify-center p-0"
              style={{
                backgroundColor: memo.WARNA,
                color: memo.WARNATULISAN,
                padding: '2px 6px',
                borderRadius: '2px',
                textAlign: 'left',
                fontWeight: '600'
              }}
            >
              <p style={{ fontSize: '13px', color: memo.WARNATULISAN }}>
                {memo.SINGKATAN}
              </p>
            </div>
          </div>
        );
      }
    });

    return [
      {
        key: 'nomor',
        name: 'NO',
        width: 40,
        headerCellClass: 'column-headers',
        renderHeaderCell: () => (
          <div className="flex h-full w-full flex-col gap-1">
            <div
              className="headers-cell h-[50%] w-full"
              onContextMenu={(event) =>
                setContextMenu(handleContextMenu(event))
              }
            >
              <p className="w-full text-center text-sm font-normal">No.</p>
            </div>
            <div className={`h-[50%] w-[calc(100%+2px)] ${NOMOR_CELL_BOX}`}>
              <div className="flex justify-center">
                <Checkbox
                  checked={isAllSelected}
                  onCheckedChange={handleSelectAll}
                  id="header-checkbox"
                />
              </div>
              <div
                title="CLEAR FILTER"
                className="flex cursor-pointer items-center justify-center"
                onClick={handleClearAllFilters}
              >
                <FaTimes className="bg-red-500 text-white" />
              </div>
            </div>
          </div>
        ),
        renderCell: ({ row, rowIdx }) => (
          <div
            className={`-ml-[5px] h-full w-[calc(100%+9px)] cursor-pointer ${NOMOR_CELL_BOX}`}
          >
            <div className="flex justify-center">
              <Checkbox
                checked={checkedRows.has(row.id)}
                onCheckedChange={() => handleRowSelect(row.id)}
                id={`row-checkbox-${row.id}`}
              />
            </div>
            <div className="flex justify-center text-sm">
              {(minVisiblePage - 1) * filters.limit + rowIdx + 1}
            </div>
          </div>
        )
      },
      statusColumn('statusaktif', 'Status Aktif', 'STATUS AKTIF', 110),
      textColumn('nama', 'Nama', 250),
      statusColumn('statusrelasi', 'Status Relasi', 'STATUS RELASI', 130),
      coaColumn('coagiro_ket', 'COA Giro', 200),
      coaColumn('coapiutang_ket', 'COA Piutang', 200),
      coaColumn('coahutang_ket', 'COA Hutang', 200),
      statusColumn('statustitip', 'Status Titip', 'STATUS NILAI', 120),
      textColumn('titipcabang', 'Titip Cabang', 150),
      textColumn('alamat', 'Alamat', 250),
      textColumn('npwp', 'NPWP', 170),
      textColumn('namapajak', 'Nama Pajak', 200),
      textColumn('alamatpajak', 'Alamat Pajak', 250),
      textColumn('modifiedby', 'Modified By', 120),
      textColumn('created_at', 'Created At', 170),
      textColumn('updated_at', 'Updated At', 170)
    ];
  }, [
    filters,
    checkedRows,
    isAllSelected,
    minVisiblePage,
    filterResetKey,
    handleSort,
    handleFilterInputChange,
    handleClearFilter,
    handleClearAllFilters,
    handleSelectAll,
    handleRowSelect
  ]);

  const orderedColumns = useMemo(() => {
    if (columnsOrder.length > 0) {
      return columnsOrder
        .map((orderIndex) => columns[orderIndex])
        .filter((col) => col !== undefined);
    }
    return columns;
  }, [columns, columnsOrder]);

  const finalColumns = useMemo(
    () =>
      orderedColumns.map((col) => ({
        ...col,
        width: columnsWidth[col.key] ?? col.width
      })),
    [orderedColumns, columnsWidth]
  );

  const prefetchPages = useCallback<PrefetchFn>(
    async (pagesToFetch, existingCache, knownTotalPages) => {
      const cacheToCheck = existingCache ?? pageDataCache;
      const maxPage = knownTotalPages ?? totalPages;
      const generation = bufferGenerationRef.current;

      const validPages = pagesToFetch.filter(
        (page) =>
          page >= 1 &&
          page <= maxPage &&
          !streamBufferRef.current.has(page) &&
          !cacheToCheck.has(page) &&
          !prefetchingPagesRef.current.has(page)
      );
      if (validPages.length === 0) return;

      validPages.forEach((page) => prefetchingPagesRef.current.add(page));
      await Promise.allSettled(
        validPages.map(async (page) => {
          try {
            const result = await getRelasiFn({
              ...filters,
              page,
              limit: filters.limit
            });
            if (
              generation === bufferGenerationRef.current &&
              result?.data?.length
            ) {
              const next = new Map(streamBufferRef.current);
              next.set(page, result.data);
              streamBufferRef.current = next;
            }
          } finally {
            if (generation === bufferGenerationRef.current) {
              prefetchingPagesRef.current.delete(page);
            }
          }
        })
      );
    },
    [filters, totalPages, pageDataCache]
  );

  useLayoutEffect(() => {
    columnsRef.current = columns;
    finalColumnsRef.current = finalColumns;
    selectedCellKeyRef.current = selectedCellKey;
    windowStateRef.current = { visiblePages, pageDataCache, totalPages };
    prefetchPagesRef.current = prefetchPages;
  });

  const fetchPageWindow = async (pages: number[]) => {
    const results = await Promise.all(
      pages.map((page) =>
        getRelasiFn({ ...filters, page, limit: filters.limit })
      )
    );
    const cache: PageCache = new Map();
    results.forEach((result, i) => {
      if (result?.data?.length) cache.set(pages[i], result.data);
    });
    return { cache, pagination: results[results.length - 1]?.pagination };
  };

  const applyPagination = (pagination?: IMeta) => {
    if (!pagination) return;
    setTotalPages(Math.max(1, Number(pagination.totalPages) || 1));
    setTotalItems(Number(pagination.totalItems) || 0);
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const searchValue = e.target.value;
    cancelInFlight();
    cancelPendingFilter();
    pendingUpdates.current = {};
    activeFilterInputRef.current = inputRef.current;
    pendingSelectIdxRef.current = 1;

    if (STATUS_KEYS.some((key) => filters.filters[key])) {
      setFilterResetKey((key) => key + 1);
    }
    setInputValue(searchValue);
    setFilters((prev) => ({
      ...prev,
      filters: { ...EMPTY_FILTERS },
      search: searchValue,
      page: 1
    }));
    setCheckedRows(new Set());
    resetBufferingCache();
  };

  const handleClearInput = () => {
    cancelInFlight();
    cancelPendingFilter();
    activeFilterInputRef.current = null;
    pendingSelectIdxRef.current = 1;
    setFilters((prev) => ({ ...prev, search: '', page: 1 }));
    setInputValue('');
    setCheckedRows(new Set());
    resetBufferingCache();
  };

  const handleFilterRows = () => {
    setIsFilteringRows(true);
    setTimeout(() => setIsFilteringRows(false), 1000);
  };

  const currentColumnsOrder = () =>
    columnsOrder.length > 0 ? [...columnsOrder] : columns.map((_, i) => i);

  const onColumnResize = (index: number, width: number) => {
    const columnKey = finalColumns[index]?.key;
    if (!columnKey) return;

    const newWidthMap = { ...columnsWidth, [columnKey]: width };
    setColumnsWidth(newWidthMap);

    if (resizeDebounceTimeout.current) {
      clearTimeout(resizeDebounceTimeout.current);
    }
    const order = currentColumnsOrder();
    resizeDebounceTimeout.current = setTimeout(() => {
      saveGridConfig(String(userId), GRID_NAME, order, newWidthMap);
    }, 300);
  };

  const onColumnsReorder = (sourceKey: string, targetKey: string) => {
    const order = currentColumnsOrder();
    const sourceIndex = order.findIndex(
      (index) => columns[index]?.key === sourceKey
    );
    const targetIndex = order.findIndex(
      (index) => columns[index]?.key === targetKey
    );
    if (sourceIndex < 0 || targetIndex < 0) return;

    order.splice(targetIndex, 0, order.splice(sourceIndex, 1)[0]);
    setColumnsOrder(order);
    saveGridConfig(String(userId), GRID_NAME, order, columnsWidth);
  };

  const requestPage = (page: number) => {
    scrollLockRef.current = true;
    if (page !== currentPage) {
      setCurrentPage(page);
      return;
    }
    // Key query sama tidak memicu fetch ulang; lewati page 0 (disabled) dulu.
    setCurrentPage(0);
    setTimeout(() => setCurrentPage(page), 0);
  };

  const takeFromBuffer = (page: number, direction: 'down' | 'up') => {
    const buffered = streamBufferRef.current.get(page);
    if (!buffered) return false;

    scrollLockRef.current = true;
    const nextBuffer = new Map(streamBufferRef.current);
    nextBuffer.delete(page);
    streamBufferRef.current = nextBuffer;
    shiftWindow(page, buffered, direction, visiblePages, pageDataCache);
    setTimeout(() => {
      scrollLockRef.current = false;
    }, 50);
    void prefetchPages(
      direction === 'down' ? pageRange(page + 1, 1) : pageRange(page - 1, -1)
    );
    return true;
  };

  const handleScroll = (event: React.UIEvent<HTMLDivElement>) => {
    if (isLoadingRelasi || rows.length === 0 || scrollLockRef.current) {
      return;
    }

    const { currentTarget } = event;
    const { scrollTop, clientHeight } = currentTarget;
    if (Math.abs(scrollTop - lastScrollTopRef.current) <= 5) return;

    lastScrollTopRef.current = scrollTop;
    scrollContainerRef.current = currentTarget;

    const firstVisibleRow = Math.floor(scrollTop / ROW_HEIGHT);
    const lastVisibleRow = Math.floor((scrollTop + clientHeight) / ROW_HEIGHT);

    if (rows.length - lastVisibleRow <= THRESHOLD_ROWS) {
      const nextPage = Math.max(...visiblePages) + 1;
      if (nextPage <= totalPages) {
        if (takeFromBuffer(nextPage, 'down')) return;
        if (!pageDataCache.has(nextPage)) {
          requestPage(nextPage);
          return;
        }
      }
    }

    if (firstVisibleRow <= THRESHOLD_ROWS) {
      const prevPage = Math.min(...visiblePages) - 1;
      if (prevPage < 1) return;
      if (takeFromBuffer(prevPage, 'up')) return;
      if (!pageDataCache.has(prevPage)) requestPage(prevPage);
    }
  };

  const selectGridRow = (rowIdx: number) => {
    if (rowIdx < 0 || rowIdx >= rows.length) return;
    selectedRowRef.current = rowIdx;
    setSelectedRow(rowIdx);
  };

  const handleCellClick = (args: CellClickArgs<IRelasi>) => {
    selectGridRow(rows.findIndex((row) => row.id === args.row.id));
  };

  const handleSelectedCellChange = (args: CellSelectArgs<IRelasi>) => {
    setSelectedCellKey(args.column.key);
    if (!args.row) return;
    selectGridRow(rows.findIndex((row) => row.id === args.row.id));
  };

  const focusCell = (rowIdx: number, idx: number) => {
    gridRef.current?.scrollToCell?.({ rowIdx, idx });
    gridRef.current?.selectCell?.({ rowIdx, idx });
  };

  const restoreInputFocus = (element?: HTMLElement | null) => {
    if (!element) return;
    const isInput = element instanceof HTMLInputElement;
    const start = isInput ? element.selectionStart : null;
    const end = isInput ? element.selectionEnd : null;

    window.requestAnimationFrame(() => {
      if (!document.contains(element)) return;
      element.focus({ preventScroll: true });
      if (isInput && start !== null && end !== null) {
        element.setSelectionRange(start, end);
      }
    });
  };

  const currentColumnIdx = () => {
    const idx = finalColumns.findIndex((col) => col.key === selectedCellKey);
    return idx >= 0 ? idx : 0;
  };

  const moveSelectionBy = (delta: number, focusBackTo?: HTMLElement | null) => {
    if (rows.length === 0) return;
    interactionModeRef.current = 'keyboard';
    const nextRow = Math.min(
      Math.max(selectedRowRef.current + delta, 0),
      rows.length - 1
    );
    selectedRowRef.current = nextRow;
    focusCell(nextRow, currentColumnIdx());
    restoreInputFocus(focusBackTo);
  };

  const selectColumn = (nextIdx: number, focusBackTo?: HTMLElement | null) => {
    if (rows.length === 0 || finalColumns.length === 0) return;
    const idx = Math.min(Math.max(nextIdx, 0), finalColumns.length - 1);
    const key = finalColumns[idx]?.key;
    if (key) setSelectedCellKey(String(key));

    const rowIdx = Math.min(
      Math.max(selectedRowRef.current, 0),
      rows.length - 1
    );
    focusCell(rowIdx, idx);
    restoreInputFocus(focusBackTo);
  };

  const handleGoToFirstPage = () => {
    if (rows.length > 0 && visiblePages.includes(1) && pageDataCache.has(1)) {
      selectGridRow(0);
      focusCell(0, 0);
      return;
    }
    jumpToFirstRef.current = true;
    resetBufferingCache();
  };

  const handleGoToLastPage = async () => {
    if (rows.length === 0 || scrollLockRef.current) return;
    if (visiblePages.includes(totalPages) && pageDataCache.has(totalPages)) {
      selectGridRow(rows.length - 1);
      focusCell(rows.length - 1, 0);
      return;
    }

    const startPage = Math.max(1, totalPages - WINDOW_SIZE + 1);
    const pages = Array.from(
      { length: totalPages - startPage + 1 },
      (_, i) => startPage + i
    );

    scrollLockRef.current = true;
    try {
      const { cache, pagination } = await fetchPageWindow(pages);
      clearStreamBuffer();
      isPageTransitionRef.current = false;
      jumpToLastRef.current = true;
      applyPagination(pagination);
      setShouldBulkFetch(false);
      setVisiblePages(pages);
      setPageDataCache(cache);
      setCurrentPage(pages[pages.length - 1]);
    } catch {
      jumpToLastRef.current = false;
    } finally {
      scrollLockRef.current = false;
    }
  };

  const handleGridKeyDownCapture = (
    event: React.KeyboardEvent<HTMLElement>
  ) => {
    const target = event.target as HTMLElement | null;

    if (['ArrowDown', 'ArrowUp', 'PageDown', 'PageUp'].includes(event.key)) {
      interactionModeRef.current = 'keyboard';
    }

    if (event.ctrlKey && (event.key === 'Home' || event.key === 'End')) {
      event.preventDefault();
      event.stopPropagation();
      if (event.key === 'Home') {
        handleGoToFirstPage();
      } else {
        void handleGoToLastPage();
      }
      return;
    }

    const isFilterInput =
      target instanceof HTMLElement &&
      target.classList.contains('filter-input');
    const isGlobalSearchInput =
      !!inputRef.current && target === inputRef.current;
    if (!isFilterInput && !isGlobalSearchInput) return;

    const actions: Record<string, () => void> = {
      ArrowDown: () => moveSelectionBy(1, target),
      ArrowUp: () => moveSelectionBy(-1, target),
      PageDown: () => moveSelectionBy(KEYBOARD_PAGE_ROWS, target),
      PageUp: () => moveSelectionBy(-KEYBOARD_PAGE_ROWS, target),
      ArrowRight: () => selectColumn(currentColumnIdx() + 1, target),
      ArrowLeft: () => selectColumn(currentColumnIdx() - 1, target),
      Home: () => selectColumn(0, target),
      End: () => selectColumn(finalColumns.length - 1, target)
    };
    const action = actions[event.key];
    if (!action) return;

    event.preventDefault();
    event.stopPropagation();
    action();
  };

  const getParameterDefault = async (grp: string, fallbackText: string) => {
    const cached = parameterDefaultsRef.current[grp];
    if (cached) return cached;
    try {
      const result = await getParameterFn({
        filters: { grp: grp.toLowerCase() }
      });
      const params = (result?.data ?? []).filter((p) => p?.grp === grp);
      const row =
        params.find((p) => p?.default === 'YA') ??
        params.find((p) => String(p?.text).toUpperCase() === fallbackText);
      if (!row) return null;
      const value = { id: String(row.id), text: row.text ?? fallbackText };
      parameterDefaultsRef.current[grp] = value;
      return value;
    } catch {
      return null;
    }
  };

  // Default status di-set eksplisit; auto-default LookUp tidak andal.
  const resetAddForm = async () => {
    const [relasi, aktif] = await Promise.all([
      getParameterDefault('STATUS RELASI', 'EMKL'),
      getParameterDefault('STATUS AKTIF', 'AKTIF')
    ]);

    forms.reset({
      ...EMPTY_FORM,
      statusrelasi: relasi?.id ?? '',
      statusrelasi_text: relasi?.text ?? '',
      statusaktif: aktif?.id ?? '',
      statusaktif_text: aktif?.text ?? ''
    });
  };

  // Tampilkan window halaman dari response mutasi lalu fokus baris by-id.
  const applyGridPosition = (
    position: IRelasiGridPosition,
    focusId: string | null
  ) => {
    const pages = position.fetchedPages?.length
      ? position.fetchedPages.map(Number)
      : [Number(position.pageNumber) || 1];
    const cache: PageCache = new Map();
    pages.forEach((page) => {
      const data = position.pagedData?.[String(page)];
      if (data?.length) cache.set(page, data);
    });

    const windowRows = pages.flatMap((page) => cache.get(page) ?? []);
    const focusIdx = focusId
      ? windowRows.findIndex((row) => String(row.id) === String(focusId))
      : -1;
    const targetIndex =
      focusIdx >= 0
        ? focusIdx
        : Math.min(
            Math.max(Number(position.itemIndex) || 0, 0),
            Math.max(windowRows.length - 1, 0)
          );

    suppressRefetchRef.current = true;
    clearStreamBuffer();
    jumpToFirstRef.current = false;
    jumpToLastRef.current = false;
    isPageTransitionRef.current = false;
    pendingFocusIdRef.current = windowRows[targetIndex]
      ? String(windowRows[targetIndex].id)
      : null;
    selectedRowRef.current = targetIndex;

    setSelectedRow(targetIndex);
    setShouldBulkFetch(false);
    setVisiblePages(pages);
    setPageDataCache(cache);
    setCurrentPage(
      pages.includes(Number(position.pageNumber))
        ? Number(position.pageNumber)
        : pages[0]
    );
    if (position.totalPages) setTotalPages(position.totalPages);
    if (position.totalItems != null) setTotalItems(position.totalItems);

    setTimeout(() => {
      suppressRefetchRef.current = false;
    }, 1000);
  };

  const afterSave = async (
    position: IRelasiGridPosition,
    focusId: string | null,
    keepOpenModal: boolean
  ) => {
    clearError();
    if (keepOpenModal) {
      await resetAddForm();
      setAddFormKey((key) => key + 1);
      setPopOver(true);
    } else {
      dispatch(setClearLookup(true));
      forms.reset();
      setPopOver(false);
      setMode('');
    }
    applyGridPosition(position, focusId);
  };

  // Window dimuat ulang utuh supaya batas antarhalaman tetap konsisten.
  const reloadAfterDelete = async (
    deletedId: string,
    focusId: string | null
  ) => {
    const pages = [...visiblePages];
    suppressRefetchRef.current = true;
    clearStreamBuffer();
    isPageTransitionRef.current = false;
    pendingFocusIdRef.current = focusId;
    if (!focusId) {
      selectedRowRef.current = 0;
      setSelectedRow(0);
    }
    setCheckedRows((prev) => {
      if (!prev.has(deletedId)) return prev;
      const next = new Set(prev);
      next.delete(deletedId);
      return next;
    });

    try {
      const { cache, pagination } = await fetchPageWindow(pages);
      applyPagination(pagination);
      setPageDataCache(cache);
    } catch {
      setTotalItems((total) => Math.max(0, total - 1));
      setPageDataCache((prev) => {
        const next: PageCache = new Map();
        prev.forEach((pageRows, page) =>
          next.set(
            page,
            pageRows.filter((row) => row.id !== deletedId)
          )
        );
        return next;
      });
    } finally {
      setTimeout(() => {
        suppressRefetchRef.current = false;
      }, 300);
    }
  };

  const onSubmit = async (values: RelasiInput, keepOpenModal = false) => {
    clearError();
    const selectedRowData = rows[selectedRow];
    dispatch(setProcessing());
    try {
      if (mode === 'delete') {
        if (!selectedRowData) return;
        await deleteRelasi(selectedRowData.id);
        const nextFocus =
          rows[selectedRow + 1] ?? rows[selectedRow - 1] ?? null;
        setPopOver(false);
        setMode('');
        forms.reset();
        await reloadAfterDelete(
          selectedRowData.id,
          nextFocus ? String(nextFocus.id) : null
        );
        return;
      }

      const payload = { ...values, ...filters };

      if (mode === 'add') {
        const result = await createRelasi(payload);
        await afterSave(result, result.newItem?.id ?? null, keepOpenModal);
        return;
      }

      if (mode === 'edit' && selectedRowData) {
        const result = await updateRelasi({
          id: selectedRowData.id,
          fields: payload
        });
        await afterSave(result, result.updatedItem?.id ?? null, false);
      }
    } catch {
      // Error mutasi sudah ditampilkan oleh onError di hook.
    } finally {
      dispatch(setProcessed());
    }
  };

  const handleAdd = async () => {
    setMode('add');
    // Reset sebelum modal dibuka supaya LookUp mount dengan nilai default.
    await resetAddForm();
    setPopOver(true);
  };

  // Isi form SINKRON sebelum modal dibuka: LookUp membaca nilai form saat mount,
  // sedangkan effect baru jalan setelah commit.
  const fillFormFromRow = useCallback(
    (rowData?: IRelasi) => {
      if (!rowData) return;

      forms.setValue('id', rowData.id);
      FORM_FIELDS.forEach((field) => {
        const value = rowData[field];
        forms.setValue(field, value == null ? '' : String(value));
      });
    },
    [forms]
  );

  const openModal = (nextMode: 'edit' | 'delete' | 'view') => {
    if (!rows[selectedRow]) return;
    setMode(nextMode);
    dispatch(setClearLookup(false));
    fillFormFromRow(rows[selectedRow]);
    setPopOver(true);
  };

  const handleClose = () => {
    setPopOver(false);
    setMode('');
    clearError();
    forms.reset();
  };

  const handleExportExcel = async () => {
    await generateExport({
      label: 'Export Relasi',
      payload: {
        search: filters.search,
        filters: filters.filters,
        sortBy: filters.sortBy,
        sortDirection: filters.sortDirection
      },
      apiFn: generateRelasiExportFn
    });
  };

  // Cetak di backend: progres di toast, PDF dibuka di modal viewer.
  const handleReport = async () => {
    await generateReport({
      label: 'Relasi',
      payload: {
        mrtName: 'LaporanRelasi.mrt',
        search: filters.search,
        filters: filters.filters,
        sortBy: filters.sortBy,
        sortDirection: filters.sortDirection,
        judullaporan: 'Laporan Relasi'
      },
      apiFn: generateRelasiReportFn,
      // Tombol Export di viewer memakai filter grid yang sama.
      onExport: () => handleExportExcel()
    });
  };

  const getRowClass = (row: IRelasi) =>
    rows[selectedRow]?.id === row.id ? 'selected-row' : '';

  const rowKeyGetter = (row: IRelasi) => row.id;

  useEffect(() => {
    selectedRowRef.current = selectedRow;
  }, [selectedRow]);

  // 1. Bulk fetch: WINDOW_SIZE halaman pertama dalam satu request.
  useEffect(() => {
    if (!shouldBulkFetch || !allRelasi || suppressRefetchRef.current) {
      return;
    }

    const bulkData = allRelasi.data ?? [];
    const pageSize = filters.limit;
    const serverTotalItems = Number(allRelasi.pagination?.totalItems) || 0;
    const serverTotalPages = Math.max(
      1,
      Math.ceil(serverTotalItems / pageSize)
    );
    setTotalItems(serverTotalItems);
    setTotalPages(serverTotalPages);

    if (bulkData.length === 0) {
      jumpToFirstRef.current = false;
      jumpToLastRef.current = false;
      return;
    }

    const newCache: PageCache = new Map();
    INITIAL_PAGES.forEach((page, i) => {
      const pageData = bulkData.slice(i * pageSize, (i + 1) * pageSize);
      if (pageData.length > 0) newCache.set(page, pageData);
    });

    // Sinkronisasi hasil react-query ke cache window halaman (state lokal).
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setPageDataCache(newCache);
    setVisiblePages(INITIAL_PAGES);
    setShouldBulkFetch(false);
    scrollLockRef.current = false;

    const lastLoadedPage = Math.min(WINDOW_SIZE, serverTotalPages);
    const initialPrefetch = pageRange(lastLoadedPage + 1, 1).filter(
      (page) => page <= serverTotalPages
    );
    if (initialPrefetch.length > 0) {
      void prefetchPagesRef.current(
        initialPrefetch,
        newCache,
        serverTotalPages
      );
    }
  }, [allRelasi, shouldBulkFetch, filters.limit]);

  // 2. Fetch per halaman saat scroll melewati buffer.
  useEffect(() => {
    if (shouldBulkFetch || suppressRefetchRef.current || !allRelasi) {
      return;
    }

    const {
      visiblePages: pagesNow,
      pageDataCache: cacheNow,
      totalPages: totalNow
    } = windowStateRef.current;
    const newRows = allRelasi.data ?? [];
    const maxVisible = Math.max(...pagesNow);
    const minVisible = Math.min(...pagesNow);
    const isScrollDown = currentPage >= maxVisible;

    if (currentPage === maxVisible + 1) {
      shiftWindow(currentPage, newRows, 'down', pagesNow, cacheNow);
    } else if (currentPage === minVisible - 1) {
      shiftWindow(currentPage, newRows, 'up', pagesNow, cacheNow);
    } else if (pagesNow.includes(currentPage)) {
      isPageTransitionRef.current = true;
      setPageDataCache((prev) => {
        const next = new Map(prev);
        next.set(currentPage, newRows);
        return next;
      });
    }

    const knownTotalPages = allRelasi.pagination
      ? Math.max(1, Number(allRelasi.pagination.totalPages) || 1)
      : totalNow;
    if (allRelasi.pagination) {
      setTotalPages(knownTotalPages);
      setTotalItems(Number(allRelasi.pagination.totalItems) || 0);
    }

    setTimeout(() => {
      scrollLockRef.current = false;
      const pagesToPrefetch = isScrollDown
        ? pageRange(currentPage + 1, 1).filter((p) => p <= knownTotalPages)
        : pageRange(currentPage - 1, -1).filter((p) => p >= 1);
      if (pagesToPrefetch.length > 0) {
        setTimeout(
          () =>
            void prefetchPagesRef.current(
              pagesToPrefetch,
              undefined,
              knownTotalPages
            ),
          200
        );
      }
    }, 100);
  }, [allRelasi, currentPage, shouldBulkFetch, shiftWindow]);

  // Fetch halaman gagal: buka kunci agar scroll berikutnya bisa mencoba lagi.
  useEffect(() => {
    if (isErrorRelasi) scrollLockRef.current = false;
  }, [isErrorRelasi]);

  // 3. Fokus/selection setiap kali isi window berubah.
  useEffect(() => {
    if (rows.length === 0) return;

    const focusId = pendingFocusIdRef.current;
    if (focusId != null) {
      pendingFocusIdRef.current = null;
      const found = rows.findIndex((row) => String(row.id) === focusId);
      const target =
        found >= 0 ? found : Math.min(selectedRowRef.current, rows.length - 1);
      selectedRowRef.current = target;
      setTimeout(() => {
        setSelectedRow(target);
        gridRef.current?.scrollToCell?.({ rowIdx: target, idx: 1 });
        gridRef.current?.selectCell?.({ rowIdx: target, idx: 1 });
      }, 50);
      return;
    }

    if (jumpToFirstRef.current || jumpToLastRef.current) {
      const target = jumpToLastRef.current ? rows.length - 1 : 0;
      jumpToFirstRef.current = false;
      jumpToLastRef.current = false;
      selectedRowRef.current = target;
      setTimeout(() => {
        setSelectedRow(target);
        gridRef.current?.scrollToCell?.({ rowIdx: target, idx: 0 });
        gridRef.current?.selectCell?.({ rowIdx: target, idx: 0 });
      }, 50);
      return;
    }

    if (isPageTransitionRef.current) {
      isPageTransitionRef.current = false;
      if (selectedRowRef.current > rows.length - 1) {
        const target = rows.length - 1;
        selectedRowRef.current = target;
        setTimeout(() => setSelectedRow(target), 0);
      }
      return;
    }

    const targetIdx = pendingSelectIdxRef.current;
    const inputToRestore = activeFilterInputRef.current;
    setTimeout(() => {
      if (inputToRestore && document.contains(inputToRestore)) {
        inputToRestore.focus({ preventScroll: true });
        requestAnimationFrame(() => {
          gridRef.current?.scrollToCell?.({ rowIdx: 0, idx: targetIdx });
          gridRef.current?.selectCell?.({ rowIdx: 0, idx: targetIdx });
          requestAnimationFrame(() => {
            if (document.contains(inputToRestore)) {
              inputToRestore.focus({ preventScroll: true });
            }
          });
        });
      } else {
        gridRef.current?.scrollToCell?.({ rowIdx: 0, idx: targetIdx });
        gridRef.current?.selectCell?.({ rowIdx: 0, idx: targetIdx });
      }
    }, 50);
  }, [rows]);

  // Kompensasi scrollTop setelah window bergeser agar tampilan tidak loncat.
  useLayoutEffect(() => {
    const container = scrollContainerRef.current;
    if (pendingScrollAdjustment.current === 0 || !container) return;

    container.scrollTop += pendingScrollAdjustment.current;
    lastScrollTopRef.current = container.scrollTop;
    pendingScrollAdjustment.current = 0;

    // Mouse scroll tidak boleh memindahkan sel aktif; hanya navigasi keyboard.
    if (reanchorFromKeyboardRef.current) {
      const idxFromKey = finalColumnsRef.current.findIndex(
        (col) => col.key === selectedCellKeyRef.current
      );
      gridRef.current?.selectCell?.({
        rowIdx: selectedRowRef.current,
        idx: idxFromKey >= 0 ? idxFromKey : 1
      });
    }
    reanchorFromKeyboardRef.current = false;
  }, [rows]);

  useEffect(() => {
    const selectedRowData = rows[selectedRow];
    if (selectedRowData && selectedRowData.id !== lastDispatchedId.current) {
      dispatch(setHeaderData(selectedRowData));
      lastDispatchedId.current = selectedRowData.id;
    }
  }, [rows, selectedRow, dispatch]);

  // Jangan isi ulang form saat mode add: refetch background akan menimpa
  // input user dengan nilai baris terpilih.
  useEffect(() => {
    if (mode === 'add') return;
    fillFormFromRow(rows[selectedRow]);
  }, [fillFormFromRow, rows, selectedRow, mode]);

  useEffect(() => {
    if (!userId) return;
    loadGridConfig(
      String(userId),
      GRID_NAME,
      [...columnsRef.current],
      setColumnsOrder,
      setColumnsWidth
    );
  }, [userId]);

  useEffect(() => {
    if (isSubmitSuccessful) {
      requestAnimationFrame(() => setFocus('nama'));
    }
  }, [isSubmitSuccessful, setFocus]);

  useEffect(() => {
    document.querySelectorAll('.column-headers').forEach((element) => {
      element.classList.remove('c1kqdw7y7-0-0-beta-47');
    });
  });

  useEffect(() => {
    const headerCells = document.querySelectorAll('.rdg-header-row .rdg-cell');
    headerCells.forEach((cell) => cell.setAttribute('tabindex', '-1'));

    const preventScrollOnSpace = (event: KeyboardEvent) => {
      if (
        event.key === ' ' &&
        !(
          event.target instanceof HTMLInputElement ||
          event.target instanceof HTMLTextAreaElement
        )
      ) {
        event.preventDefault();
      }
    };
    const handleClickOutside = (event: MouseEvent) => {
      if (
        contextMenuRef.current &&
        !contextMenuRef.current.contains(event.target as Node)
      ) {
        setContextMenu(null);
      }
    };

    document.addEventListener('keydown', preventScrollOnSpace);
    window.addEventListener('mousedown', handleClickOutside);
    return () => {
      document.removeEventListener('keydown', preventScrollOnSpace);
      window.removeEventListener('mousedown', handleClickOutside);
    };
  }, []);

  useEffect(() => {
    const handleEscape = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return;
      clearError();
      forms.reset();
      setMode('');
      setPopOver(false);
      dispatch(clearOpenName());
    };

    document.addEventListener('keydown', handleEscape);
    return () => document.removeEventListener('keydown', handleEscape);
  }, [forms, clearError, dispatch]);

  useEffect(() => cancelPendingFilter, [cancelPendingFilter]);

  return (
    <div className="flex h-[100%] w-full justify-center">
      <div
        onKeyDownCapture={handleGridKeyDownCapture}
        onWheelCapture={() => {
          interactionModeRef.current = 'pointer';
        }}
        onPointerDownCapture={() => {
          interactionModeRef.current = 'pointer';
        }}
        className="flex h-[100%] w-full flex-col rounded-sm border border-border bg-background"
      >
        <div className="flex h-[38px] w-full flex-row items-center justify-between rounded-t-sm border-b border-border bg-background-grid-header px-2">
          <div className="flex flex-row items-center">
            <label htmlFor="relasi-search" className="text-xs">
              SEARCH :
            </label>
            <div className="relative flex w-[200px] flex-row items-center">
              <Input
                id="relasi-search"
                ref={inputRef}
                value={inputValue}
                onChange={handleInputChange}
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
            <div>
              <Select
                defaultValue="ALL ROWS"
                onValueChange={handleFilterRows}
                disabled={isFilteringRows}
              >
                <SelectTrigger className="filter-select z-[999999] h-8 w-full cursor-pointer overflow-hidden rounded-sm border border-input-border bg-background-input p-2 text-xs font-thin">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent align="end">
                  <SelectGroup>
                    <SelectItem
                      className="text=xs cursor-pointer"
                      value="ALL ROWS"
                    >
                      <p className="text-sm font-normal">ALL ROWS</p>
                    </SelectItem>
                    <SelectItem
                      className="text=xs cursor-pointer"
                      value="CHECKED ROWS"
                    >
                      <p className="text-sm font-normal">CHECKED ROWS</p>
                    </SelectItem>
                    <SelectItem
                      className="text=xs cursor-pointer"
                      value="UNCHECKED ROWS"
                    >
                      <p className="text-sm font-normal">UNCHECKED ROWS</p>
                    </SelectItem>
                  </SelectGroup>
                </SelectContent>
              </Select>
            </div>

            <DraggableColumn
              defaultColumns={columns}
              saveColumns={finalColumns}
              userId={String(userId)}
              gridName={GRID_NAME}
              setColumnsOrder={setColumnsOrder}
              setColumnsWidth={setColumnsWidth}
              onReset={() => {
                setDataGridKey((prevKey) => prevKey + 1);
                gridRef.current?.selectCell({ rowIdx: 0, idx: 0 });
              }}
            />
          </div>
        </div>

        <DataGrid
          key={dataGridKey}
          ref={gridRef}
          columns={finalColumns}
          rows={rows}
          rowClass={getRowClass}
          rowKeyGetter={rowKeyGetter}
          onCellClick={handleCellClick}
          onSelectedCellChange={handleSelectedCellChange}
          headerRowHeight={70}
          rowHeight={ROW_HEIGHT}
          className={`${isDark ? 'rdg-dark' : 'rdg-light'} fill-grid`}
          enableVirtualization={true}
          onColumnResize={onColumnResize}
          onColumnsReorder={onColumnsReorder}
          onScroll={handleScroll}
          renderers={{ noRowsFallback: <EmptyRowsRenderer /> }}
        />
        <div className="flex flex-row justify-between border border-x-0 border-b-0 border-border bg-background-grid-header p-2">
          <ActionButton
            module="RELASI"
            onAdd={handleAdd}
            onEdit={() => openModal('edit')}
            onDelete={() => openModal('delete')}
            onView={() => openModal('view')}
            rowsLength={rows.length}
            totalItems={totalItems}
            startRow={startRow}
            customActions={[
              {
                label: 'Print',
                icon: <FaPrint />,
                shortcut: 'P',
                onClick: () => void handleReport(),
                className: 'bg-cyan-500 hover:bg-cyan-700'
              },
              {
                label: 'Export',
                icon: <FaFileExport />,
                onClick: () => void handleExportExcel(),
                className: 'bg-green-600 hover:bg-green-700'
              }
            ]}
          />
          {isLoadingRelasi ? <LoadRowsRenderer /> : null}
          {contextMenu && (
            <div
              ref={contextMenuRef}
              className="bg-background-input"
              style={{
                position: 'fixed',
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
                    String(userId),
                    GRID_NAME,
                    columns,
                    setColumnsOrder,
                    setColumnsWidth
                  );
                  setContextMenu(null);
                  setDataGridKey((prevKey) => prevKey + 1);
                  gridRef.current?.selectCell({ rowIdx: 0, idx: 0 });
                }}
              >
                Reset
              </Button>
            </div>
          )}
        </div>
      </div>
      <FormRelasi
        key={addFormKey}
        popOver={popOver}
        handleClose={handleClose}
        setPopOver={setPopOver}
        isLoadingUpdate={isLoadingUpdate}
        isLoadingDelete={isLoadingDelete}
        forms={forms}
        mode={mode}
        onSubmit={(keepOpenModal: boolean) =>
          void forms.handleSubmit((values) => onSubmit(values, keepOpenModal))()
        }
        isLoadingCreate={isLoadingCreate}
      />
    </div>
  );
};

export default GridRelasi;
