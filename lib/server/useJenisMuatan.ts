import { useMutation, useQuery, useQueryClient } from 'react-query';
import {
  deleteJenisMuatanFn,
  getJenisMuatanFn,
  storeJenisMuatanFn,
  updateJenisMuatanFn
} from '../apis/jenismuatan.api';
import { AxiosError } from 'axios';
import { IErrorResponse } from '../types/user.type';
import { useFormError } from '../hooks/formErrorContext';
import { useAlert } from '../store/client/useAlert';

export const useGetJenisMuatan = (
  filters: {
    filters?: {
      nama?: string;
      keterangan?: string;
      statusaktif?: string;
      modifiedby?: string;
      created_at?: string;
      updated_at?: string;
    };
    page?: number;
    sortBy?: string;
    sortDirection?: string;
    limit?: number;
    search?: string;
  } = {},
  signal?: AbortSignal
) => {
  return useQuery(
    ['jenismuatan', filters],
    async () => await getJenisMuatanFn(filters, signal),
    {
      // Backend menolak page < 1; cacheTime 0 tetap menjamin refetch saat page
      // kembali ke nilai valid.
      enabled: !signal?.aborted && (filters.page ?? 1) >= 1,
      staleTime: 0,
      cacheTime: 0
    }
  );
};

/** 400 berbentuk array issue -> error per field; selain itu alert. */
const useMutationErrorHandler = () => {
  const { setError } = useFormError();
  const { alert } = useAlert();

  return (error: AxiosError) => {
    const errorResponse = error.response?.data as IErrorResponse;
    if (errorResponse === undefined) return;

    const errorFields = errorResponse.message || [];
    if (errorResponse.statusCode === 400 && Array.isArray(errorFields)) {
      errorFields.forEach((err: { path: string[]; message: string }) => {
        setError(err.path[0], err.message);
      });
    } else {
      alert({
        title: errorResponse.message ?? 'Gagal',
        variant: 'danger',
        submitText: 'OK'
      });
    }
  };
};

// Create & update sengaja TIDAK invalidateQueries: GridJenisMuatan memakai
// pagedData dari respons untuk data + fokus baris. Refetch tambahan bisa tiba
// paling akhir dan menimpa fokus.
export const useCreateJenisMuatan = () => {
  const onError = useMutationErrorHandler();
  return useMutation(storeJenisMuatanFn, { onError });
};

export const useUpdateJenisMuatan = () => {
  const onError = useMutationErrorHandler();
  return useMutation(updateJenisMuatanFn, { onError });
};

export const useDeleteJenisMuatan = () => {
  const queryClient = useQueryClient();
  const onError = useMutationErrorHandler();

  return useMutation(deleteJenisMuatanFn, {
    onSuccess: () => {
      void queryClient.invalidateQueries('jenismuatan');
    },
    onError
  });
};
