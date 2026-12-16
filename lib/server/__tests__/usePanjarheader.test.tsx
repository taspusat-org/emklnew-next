import React from 'react';
import { AxiosError } from 'axios';
import { renderHook, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider, setLogger } from 'react-query';

jest.mock('@/lib/apis/panjarheader.api', () => ({
  getAllPanjarHeaderFn: jest.fn().mockResolvedValue({ data: [] }),
  getPanjarMuatanDetailFn: jest.fn().mockResolvedValue({ data: [] }),
  storePanjarHeaderFn: jest.fn(),
  updatePanjarHeaderFn: jest.fn(),
  deletePanjarHeaderFn: jest.fn()
}));

jest.mock('react-redux', () => ({
  useDispatch: () => jest.fn()
}));

jest.mock('@/lib/hooks/formErrorContext', () => ({
  useFormError: () => ({ setError: jest.fn() })
}));

jest.mock('@/lib/store/client/useAlert', () => ({
  useAlert: () => ({ alert: jest.fn() })
}));

setLogger({
  log: () => undefined,
  warn: () => undefined,
  error: () => undefined
});

import {
  getAllPanjarHeaderFn,
  getPanjarMuatanDetailFn
} from '@/lib/apis/panjarheader.api';
import {
  handlePanjarMutationError,
  useGetAllPanjarHeader,
  useGetPanjarMuatanDetail
} from '@/lib/server/usePanjarheader';

const wrapper = ({ children }: { children: React.ReactNode }) => (
  <QueryClientProvider
    client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}
  >
    {children}
  </QueryClientProvider>
);

beforeEach(() => {
  jest.clearAllMocks();
});

describe('useGetPanjarMuatanDetail', () => {
  const panjarId = '02-abc';

  test('tidak fetch saat page = 0 (fase antara setCurrentPage(0))', async () => {
    renderHook(
      () => useGetPanjarMuatanDetail(panjarId, { page: 0, limit: 50 }),
      { wrapper }
    );

    await new Promise((r) => setTimeout(r, 50));
    expect(getPanjarMuatanDetailFn).not.toHaveBeenCalled();
  });

  test('fetch saat page valid', async () => {
    renderHook(
      () => useGetPanjarMuatanDetail(panjarId, { page: 2, limit: 50 }),
      { wrapper }
    );

    await waitFor(() => expect(getPanjarMuatanDetailFn).toHaveBeenCalled());
  });

  test('tetap fetch saat dipanggil tanpa filters (jalur FormPanjarHeader)', async () => {
    renderHook(() => useGetPanjarMuatanDetail(panjarId), { wrapper });

    await waitFor(() =>
      expect(getPanjarMuatanDetailFn).toHaveBeenCalledWith(
        panjarId,
        {},
        undefined
      )
    );
  });

  test('tidak fetch saat id kosong', async () => {
    renderHook(() => useGetPanjarMuatanDetail(undefined), { wrapper });

    await new Promise((r) => setTimeout(r, 50));
    expect(getPanjarMuatanDetailFn).not.toHaveBeenCalled();
  });
});

describe('useGetAllPanjarHeader', () => {
  test('tidak fetch saat page = 0', async () => {
    renderHook(() => useGetAllPanjarHeader({ page: 0, limit: 50 }), {
      wrapper
    });

    await new Promise((r) => setTimeout(r, 50));
    expect(getAllPanjarHeaderFn).not.toHaveBeenCalled();
  });

  test('fetch saat page valid', async () => {
    renderHook(() => useGetAllPanjarHeader({ page: 1, limit: 50 }), {
      wrapper
    });

    await waitFor(() => expect(getAllPanjarHeaderFn).toHaveBeenCalled());
  });
});

describe('handlePanjarMutationError', () => {
  const axiosError = (status: number, data: unknown) =>
    ({ response: { status, data }, code: undefined }) as unknown as AxiosError;

  test('400 per field: path digabung titik sampai ke baris detail', () => {
    const alert = jest.fn();
    const setError = jest.fn();

    handlePanjarMutationError(
      axiosError(400, {
        statusCode: 400,
        message: [
          { path: ['jenisorder_id'], message: 'JENIS ORDER WAJIB DIISI' },
          {
            path: ['details', 2, 'nominal'],
            message: 'NOMINAL HARUS LEBIH DARI 0'
          }
        ]
      }),
      { alert, setError, fallbackTitle: 'GAGAL' }
    );

    expect(setError).toHaveBeenCalledWith(
      'jenisorder_id',
      'JENIS ORDER WAJIB DIISI'
    );
    expect(setError).toHaveBeenCalledWith(
      'details.2.nominal',
      'NOMINAL HARUS LEBIH DARI 0'
    );
    expect(alert).not.toHaveBeenCalled();
  });

  test('409 (sedang dikunci) tampil sebagai alert berpesan backend', () => {
    const alert = jest.fn();
    const setError = jest.fn();

    handlePanjarMutationError(
      axiosError(409, {
        statusCode: 409,
        message: 'DATA SEDANG DIEDIT OLEH BUDI.'
      }),
      { alert, setError, fallbackTitle: 'GAGAL' }
    );

    expect(alert).toHaveBeenCalledWith(
      expect.objectContaining({ title: 'DATA SEDANG DIEDIT OLEH BUDI.' })
    );
    expect(setError).not.toHaveBeenCalled();
  });

  test('request yang dibatalkan diabaikan', () => {
    const alert = jest.fn();
    const setError = jest.fn();

    handlePanjarMutationError(
      { code: 'ERR_CANCELED' } as unknown as AxiosError,
      { alert, setError, fallbackTitle: 'GAGAL' }
    );

    expect(alert).not.toHaveBeenCalled();
    expect(setError).not.toHaveBeenCalled();
  });
});
