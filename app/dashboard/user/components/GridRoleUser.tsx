/* eslint-disable @typescript-eslint/no-explicit-any */
'use client';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import 'react-data-grid/lib/styles.scss';
import DataGrid, {
  CellClickArgs,
  CellKeyDownArgs,
  Column,
  DataGridHandle
} from 'react-data-grid';
import { useSelector } from 'react-redux';
import { RootState } from '@/lib/store/store';
import ActionButton from '@/components/custom-ui/ActionButton';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useDispatch } from 'react-redux';
import FormUserRole from './FormUserRole';
import { useGetUserRole, useUpdateUserRole } from '@/lib/server/useUser';
import {
  UserRoleInput,
  userRoleSchema
} from '@/lib/validations/user.validation';
import {
  formatDateTime,
  handleContextMenu,
  loadGridConfig,
  resetGridConfig,
  saveGridConfig
} from '@/lib/utils';
import { FaFileExport, FaPrint } from 'react-icons/fa';
import { ImSpinner2 } from 'react-icons/im';
import { useReportPdfContext } from '@/hooks/ReportPdfProvider';
import {
  generateUserRoleExportFn,
  generateUserRoleReportFn
} from '@/lib/apis/report.api';
import { resetUser, setUser } from '@/lib/store/userSlice/userSlice';
import { Button } from '@/components/ui/button';
import { useTheme } from 'next-themes';
import { EmptyRowsRenderer } from '@/components/EmptyRows';
import { LoadRowsRenderer } from '@/components/LoadRows';

interface Row {
  id: string;
  rolename: string;
  modifiedby: string;
  created_at: string;
  updated_at: string;
}

const GridRoleUser = () => {
  const { theme, resolvedTheme } = useTheme();
  const isDark = theme === 'dark' || resolvedTheme === 'dark';
  const roleUserDetail = useSelector((state: RootState) => state.user.value);
  const {
    data: userrole,
    isLoading: isLoadingUserRole,
    refetch
  } = useGetUserRole(roleUserDetail?.id ?? '');
  const dispatch = useDispatch();
  const { generateReport, generateExport } = useReportPdfContext();
  const [columnsOrder, setColumnsOrder] = useState<readonly number[]>([]);
  const [columnsWidth, setColumnsWidth] = useState<{ [key: string]: number }>(
    {}
  );
  const gridRef = useRef<DataGridHandle>(null);

  const [dataGridKey, setDataGridKey] = useState(0);
  const resizeDebounceTimeout = useRef<NodeJS.Timeout | null>(null); // Timer debounce untuk resize

  const contextMenuRef = useRef<HTMLDivElement | null>(null);
  const [contextMenu, setContextMenu] = useState<{
    x: number;
    y: number;
  } | null>(null);
  const [rows, setRows] = useState<Row[]>([]);
  const [selectedRow, setSelectedRow] = useState<number>(0);
  const { user } = useSelector((state: RootState) => state.auth);
  const [popOver, setPopOver] = useState<boolean>(false);
  const { mutate: updateUserRole, isLoading: isLoadingUpdate } =
    useUpdateUserRole();

  const forms = useForm<UserRoleInput>({
    resolver: zodResolver(userRoleSchema),
    mode: 'onSubmit',
    defaultValues: {
      userId: '',
      username: '',
      roleIds: []
    }
  });
  const columns = useMemo((): Column<Row>[] => {
    return [
      {
        key: 'nomor',
        name: 'NO',
        width: 50,
        headerCellClass: 'column-headers',
        renderHeaderCell: () => (
          <div
            title="NO."
            className="flex h-full w-full cursor-pointer flex-col justify-center px-2"
            onContextMenu={(event) => setContextMenu(handleContextMenu(event))}
          >
            <p className="text-center text-sm font-normal">No.</p>
          </div>
        ),
        renderCell: (props: any) => {
          // Grid ini tidak berjendela: seluruh role milik satu user dimuat
          // sekaligus, jadi rowIdx SUDAH nomor barisnya. Jangan findIndex per
          // sel seperti grid berjendela: virtualisasi di grid ini mati, jadi
          // 501 sel x cari di 501 baris = 251 ribu perbandingan tiap render.
          const nomor = props.rowIdx + 1;
          return (
            <div
              title={String(nomor)}
              className="flex h-full w-full items-center justify-center text-sm"
            >
              {nomor}
            </div>
          );
        }
      },
      {
        key: 'rolename',
        headerCellClass: 'column-headers',
        name: 'Nama Role',
        resizable: true,
        draggable: true,
        width: 150,
        renderHeaderCell: (column: any) => (
          <div
            title="NAMA ROLE"
            className="flex h-full w-full cursor-pointer flex-col justify-center px-2"
            onContextMenu={(event) => setContextMenu(handleContextMenu(event))}
          >
            <p className="text-sm font-normal">Nama Role</p>
          </div>
        ),
        renderCell: (props: any) => {
          return (
            <div
              title={props.row.rolename ?? ''}
              className="m-0 flex h-full cursor-pointer items-center p-0 text-sm"
            >
              <p className="text-sm font-normal">{props.row.rolename}</p>
            </div>
          );
        }
      },
      {
        key: 'modifiedby',
        width: 150,
        resizable: true,
        draggable: true,
        headerCellClass: 'column-headers',
        name: 'Modified By',
        renderHeaderCell: (column: any) => (
          <div
            title="MODIFIED BY"
            className="flex h-full w-full cursor-pointer flex-col justify-center px-2"
            onContextMenu={(event) => setContextMenu(handleContextMenu(event))}
          >
            <p className="text-sm font-normal">Modified By</p>
          </div>
        ),
        renderCell: (props: any) => {
          return (
            <div
              title={props.row.modifiedby ?? ''}
              className="m-0 flex h-full cursor-pointer items-center p-0 text-sm"
            >
              <p className="text-sm font-normal">{props.row.modifiedby}</p>
            </div>
          );
        }
      },
      {
        key: 'created_at',
        width: 250,
        resizable: true,
        draggable: true,
        headerCellClass: 'column-headers',
        name: 'Created At',
        renderHeaderCell: (column: any) => (
          <div
            title="CREATED AT"
            className="flex h-full w-full cursor-pointer flex-col justify-center px-2"
            onContextMenu={(event) => setContextMenu(handleContextMenu(event))}
          >
            <p className="text-sm font-normal">Created At</p>
          </div>
        ),
        renderCell: (props: any) => {
          return (
            <div
              title={formatDateTime(props.row.created_at) ?? ''}
              className="m-0 flex h-full w-full cursor-pointer items-center p-0 text-sm"
            >
              {formatDateTime(props.row.created_at) === null
                ? '0'
                : formatDateTime(props.row.created_at)}
            </div>
          );
        }
      },
      {
        key: 'updated_at',
        name: 'Updated At',
        width: 250,
        resizable: true,
        draggable: true,
        headerCellClass: 'column-headers',
        renderHeaderCell: (column: any) => (
          <div
            title="UPDATED AT"
            className="flex h-full w-full cursor-pointer flex-col justify-center px-2"
            onContextMenu={(event) => setContextMenu(handleContextMenu(event))}
          >
            <p className="text-sm font-normal">Updated At</p>
          </div>
        ),
        renderCell: (props: any) => {
          return (
            <div
              title={formatDateTime(props.row.updated_at) ?? ''}
              className="m-0 flex h-full w-full cursor-pointer items-center p-0 text-sm"
            >
              {formatDateTime(props.row.updated_at) === null
                ? '0'
                : formatDateTime(props.row.updated_at)}
            </div>
          );
        }
      }
    ];
    // Tanpa dependency: tidak ada sel yang membaca `rows` lagi, jadi kolomnya
    // tidak perlu dirakit ulang tiap kali 501 barisnya berubah.
  }, []);
  function handleCellClick(args: CellClickArgs<Row>) {
    const clickedRow = args.row;
    const rowIndex = rows.findIndex((r) => r.id === clickedRow.id);
    if (rowIndex !== -1) {
      setSelectedRow(rowIndex);
    }
  }
  function getRowClass(row: Row, rowIdx: number) {
    // rowIdx dari grid, bukan findIndex: alasannya sama dengan kolom No.
    return rowIdx === selectedRow ? 'selected-row' : '';
  }
  const onColumnResize = (index: number, width: number) => {
    // 1) Dapatkan key kolom yang di-resize
    const columnKey = columns[columnsOrder[index]].key;

    // 2) Update state width seketika (biar kolom langsung responsif)
    const newWidthMap = { ...columnsWidth, [columnKey]: width };
    setColumnsWidth(newWidthMap);

    // 3) Bersihkan timeout sebelumnya agar tidak menumpuk
    if (resizeDebounceTimeout.current) {
      clearTimeout(resizeDebounceTimeout.current);
    }

    // 4) Set ulang timer: hanya ketika 300ms sejak resize terakhir berlalu,
    //    saveGridConfig akan dipanggil
    resizeDebounceTimeout.current = setTimeout(() => {
      saveGridConfig(user.id, 'GridRoleUser', [...columnsOrder], newWidthMap);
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

      saveGridConfig(user.id, 'GridRoleUser', [...newOrder], columnsWidth);
      return newOrder;
    });
  };
  const handleClose = () => {
    setPopOver(false);
    forms.reset();
  };
  const onSuccess = () => {
    setPopOver(false);
    forms.reset();
    // Memanggil refetch untuk mengambil data terbaru setelah update
    refetch();
  };

  const onSubmit = (values: UserRoleInput) => {
    updateUserRole(values, {
      onSuccess
    });
  };

  const handleEdit = () => {
    if (selectedRow !== null) {
      const rowData = rows[selectedRow];

      forms.setValue('userId', String(roleUserDetail?.id ?? ''));
      forms.setValue('username', roleUserDetail?.username as unknown as string);
    }
    setPopOver(true);
  };

  // Payload cuma userId + sort: grid ini tidak berjendela dan tidak punya
  // filter per kolom. userId WAJIB karena userrole tabel pivot.
  const handleExportExcel = async () => {
    const userId = String(roleUserDetail?.id ?? '');
    if (!userId) return;

    await generateExport({
      label: 'Export User Role',
      payload: {
        userId,
        sortBy: 'rolename',
        sortDirection: 'asc' as const
      },
      apiFn: generateUserRoleExportFn
    });
  };

  const handleReport = async () => {
    const userId = String(roleUserDetail?.id ?? '');
    if (!userId) return;

    await generateReport({
      label: 'User Role',
      payload: {
        mrtName: 'LaporanUserRole.mrt',
        userId,
        sortBy: 'rolename',
        sortDirection: 'asc' as const
        // judullaporan dibiarkan kosong: backend menyusunnya dari nama user di
        // view, jadi tidak ikut rusak kalau bentuk field user di redux berubah.
      },
      apiFn: generateUserRoleReportFn,
      // Tombol Export di viewer memakai user yang sama.
      onExport: () => handleExportExcel()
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
  const orderedColumns = useMemo(() => {
    if (Array.isArray(columnsOrder) && columnsOrder.length > 0) {
      // filter key columns dengan key yg ada di columnsWidth
      const filteredColumns = columns.filter((col) =>
        Object.prototype.hasOwnProperty.call(columnsWidth, col.key)
      );
      // Mapping dan filter untuk menghindari undefined
      return columnsOrder
        .map((orderIndex) => filteredColumns[orderIndex])
        .filter((col) => col !== undefined);
    }
    return columns;
  }, [columns, columnsOrder]);

  // Update properti width pada setiap kolom berdasarkan state columnsWidth
  const finalColumns = useMemo(() => {
    return orderedColumns.map((col) => ({
      ...col,
      width: columnsWidth[col.key] ?? col.width
    }));
  }, [orderedColumns, columnsWidth]);

  useEffect(() => {
    loadGridConfig(
      user.id,
      'GridRoleUser',
      columns,
      setColumnsOrder,
      setColumnsWidth
    );
  }, []);

  useEffect(() => {
    window.addEventListener('mousedown', handleClickOutside);
    return () => {
      window.removeEventListener('mousedown', handleClickOutside);
    };
  }, []);
  useEffect(() => {
    if (roleUserDetail?.id && userrole) {
      // Check if userrole exists and map to rows only when roleUserDetail.id is available
      const formattedRows = userrole.data.map((item: any) => ({
        id: item.id,
        rolename: item.rolename,
        created_at: item.created_at,
        modifiedby: item.modifiedby,
        updated_at: item.updated_at // Ensure this matches the expected type
      }));

      setRows(formattedRows); // Set data yang sudah diformat ke rows
    } else {
      setRows([]); // Clear rows if roleUserDetail.id is not set
    }
  }, [userrole, roleUserDetail?.id]); // Trigger only when roleUserDetail.id changes or userrole changes
  async function handleKeyDown(
    args: CellKeyDownArgs<Row>,
    event: React.KeyboardEvent
  ) {
    if (event.key === 'ArrowUp' && args.rowIdx === 0) {
      event.preventDefault();
    }
  }

  useEffect(() => {
    const headerCells = document.querySelectorAll('.rdg-header-row .rdg-cell');
    headerCells.forEach((cell) => {
      cell.setAttribute('tabindex', '-1');
    });
  }, []);

  return (
    <div className={`flex h-[100%] w-full justify-center`}>
      <div className="flex h-[100%] w-full flex-col border border-border bg-background">
        <DataGrid
          key={dataGridKey}
          ref={gridRef}
          columns={finalColumns}
          rowClass={getRowClass}
          onColumnResize={onColumnResize}
          onColumnsReorder={onColumnsReorder}
          rows={rows}
          headerRowHeight={null}
          rowHeight={30}
          onCellClick={handleCellClick}
          onCellKeyDown={handleKeyDown}
          renderers={{
            noRowsFallback: <EmptyRowsRenderer />
          }}
          className={`${isDark ? 'rdg-dark' : 'rdg-light'} fill-grid`}
          enableVirtualization={false}
        />
        {contextMenu && (
          <div
            ref={contextMenuRef}
            className="bg-background-input"
            style={{
              position: 'fixed', // Fixed agar koordinat sesuai dengan viewport
              top: contextMenu.y, // Pastikan contextMenu.y berasal dari event.clientY
              left: contextMenu.x, // Pastikan contextMenu.x berasal dari event.clientX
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
                  'GridRoleUser',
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
        <div className="flex flex-row justify-between border border-x-0 border-b-0 border-border bg-background-grid-header p-2">
          <ActionButton
            module="ROLE-USER"
            onEdit={handleEdit}
            customActions={[
              {
                label: 'Print',
                icon: <FaPrint />,
                onClick: () => handleReport(),
                className: 'bg-cyan-500 hover:bg-cyan-700',
                // Tanpa user terpilih tidak ada baris, dan backend menolak 400.
                disabled: !roleUserDetail?.id
              },
              {
                label: 'Export',
                icon: <FaFileExport />,
                onClick: () => handleExportExcel(),
                className: 'bg-green-600 hover:bg-green-700',
                disabled: !roleUserDetail?.id
              }
            ]}
          />
          {isLoadingUserRole ? <LoadRowsRenderer /> : null}
        </div>
      </div>
      <FormUserRole
        popOver={popOver}
        handleClose={handleClose}
        setPopOver={setPopOver}
        forms={forms}
        onSubmit={forms.handleSubmit(onSubmit)}
        isLoadingUpdate={isLoadingUpdate}
      />
    </div>
  );
};

export default GridRoleUser;
