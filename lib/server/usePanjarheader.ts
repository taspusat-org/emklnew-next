import axios, { AxiosError } from 'axios';
import { useDispatch } from 'react-redux';
import { useAlert } from '../store/client/useAlert';
import { IErrorResponse } from '../types/blheader.type';
import { useFormError } from '../hooks/formErrorContext';
import {
  QueryClient,
  useMutation,
  useQuery,
  useQueryClient
} from 'react-query';
import {
  setProcessed,
  setProcessing
} from '../store/loadingSlice/loadingSlice';
import {
  deletePanjarHeaderFn,
  getAllPanjarHeaderFn,
  getPanjarMuatanDetailFn,
  storePanjarHeaderFn,
  updatePanjarHeaderFn
} from '../apis/panjarheader.api';

const invalidatePanjar = (queryClient: QueryClient) => {
  void queryClient.invalidateQueries('panjarheader');
  void queryClient.invalidateQueries('panjarmuatandetail');
};

/**
 * 400 berisi daftar issue -> error per field. Path digabung titik supaya error
 * baris detail ('details.2.nominal') sampai ke sel yang tepat; path[0] saja
 * akan menempelkan semuanya ke 'details'. Error lain (409 sedang dikunci, 404,
 * 500, atau 400 berupa teks) tampil sebagai alert.
 */
export const handlePanjarMutationError = (
  error: AxiosError,
  {
    alert,
    setError,
    fallbackTitle
  }: {
    alert: ReturnType<typeof useAlert>['alert'];
    setError: ReturnType<typeof useFormError>['setError'];
    fallbackTitle: string;
  }
) => {
  if (axios.isCancel(error) || error.code === 'ERR_CANCELED') return;
  if (!error.response) return;

  const errorResponse = error.response.data as IErrorResponse | undefined;

  if (
    errorResponse?.statusCode === 400 &&
    Array.isArray(errorResponse.message)
  ) {
    errorResponse.message.forEach(
      (issue: { path?: (string | number)[]; message: string }) => {
        const field = (issue.path ?? []).join('.');
        if (field) setError(field, issue.message);
      }
    );
    return;
  }

  const message = errorResponse?.message;
  alert({
    title:
      typeof message === 'string' && message.trim() ? message : fallbackTitle,
    variant: 'danger',
    submitText: 'OK'
  });
};

export const useGetAllPanjarHeader = (
  filters: {
    page?: number;
    limit?: number;
    search?: string;
    sortBy?: string;
    sortDirection?: string;
    filters?: {
      tglbukti?: string;
      nobukti?: string;
      jenisorder_nama?: string;
      biayaemkl_nama?: string;
      keterangan?: string;
      total?: string;
      modifiedby?: string;
      created_at?: string;
      updated_at?: string;
      tglDari?: string | null;
      tglSampai?: string | null;
    };
  } = {},
  signal?: AbortSignal
) => {
  // TANPA dispatch(setProcessing()): overlay loading global hanya untuk mutasi.
  // Grid berjendela menembak bulk fetch + prefetch; overlay di sini membuat
  // layar berkedip terus. Indikatornya ada di footer grid (LoadRowsRenderer).
  return useQuery(
    ['panjarheader', filters],
    async () => await getAllPanjarHeaderFn(filters, signal),
    {
      enabled: !signal?.aborted && (filters.page ?? 1) >= 1,
      staleTime: 0,
      cacheTime: 0
    }
  );
};

export const useGetPanjarMuatanDetail = (
  id?: string,
  filters: {
    page?: number;
    limit?: number;
    search?: string;
    sortBy?: string;
    sortDirection?: string;
    filters?: {
      nobukti?: string;
      orderanmuatan_nobukti?: string;
      estimasi?: string;
      nominal?: string;
      keterangan?: string;
    };
  } = {},
  signal?: AbortSignal
) => {
  // Key 'panjarmuatandetail' (bukan 'panjarheader') supaya cache header &
  // detail tidak saling menimpa.
  return useQuery(
    ['panjarmuatandetail', id, filters],
    async () => await getPanjarMuatanDetailFn(id!, filters, signal),
    {
      // Tanpa id header tidak ada yang perlu diambil.
      enabled: !!id && !signal?.aborted && (filters.page ?? 1) >= 1,
      staleTime: 0,
      cacheTime: 0
    }
  );
};

export const useCreatePanjarHeader = () => {
  const { setError } = useFormError();
  const queryClient = useQueryClient();
  const dispatch = useDispatch();
  const { alert } = useAlert();

  return useMutation(storePanjarHeaderFn, {
    onMutate: () => {
      dispatch(setProcessing());
    },
    onSuccess: () => {
      invalidatePanjar(queryClient);
    },
    onError: (error: AxiosError) =>
      handlePanjarMutationError(error, {
        alert,
        setError,
        fallbackTitle: 'GAGAL MENYIMPAN DATA PANJAR'
      }),
    onSettled: () => {
      dispatch(setProcessed());
    }
  });
};

export const useUpdatePanjarHeader = () => {
  const { setError } = useFormError();
  const queryClient = useQueryClient();
  const dispatch = useDispatch();
  const { alert } = useAlert();

  return useMutation(updatePanjarHeaderFn, {
    onMutate: () => {
      dispatch(setProcessing());
    },
    onSuccess: () => {
      invalidatePanjar(queryClient);
    },
    onError: (error: AxiosError) =>
      handlePanjarMutationError(error, {
        alert,
        setError,
        fallbackTitle: 'GAGAL MENGUBAH DATA PANJAR'
      }),
    onSettled: () => {
      dispatch(setProcessed());
    }
  });
};

export const useDeletePanjarHeader = () => {
  const { setError } = useFormError();
  const queryClient = useQueryClient();
  const { alert } = useAlert();

  return useMutation(deletePanjarHeaderFn, {
    onSuccess: () => {
      invalidatePanjar(queryClient);
    },
    onError: (error: AxiosError) =>
      handlePanjarMutationError(error, {
        alert,
        setError,
        fallbackTitle: 'GAGAL MENGHAPUS DATA PANJAR'
      })
  });
};
