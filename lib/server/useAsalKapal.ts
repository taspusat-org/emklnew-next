import { useMutation, useQuery, useQueryClient } from 'react-query';
import { AxiosError } from 'axios';
import { IErrorResponse } from '@/lib/types/user.type';
import { IAsalKapalFilter } from '@/lib/types/asalkapal.type';
import {
  deleteAsalKapalFn,
  getAsalKapalFn,
  storeAsalKapalFn,
  updateAsalKapalFn
} from '@/lib/apis/asalkapal.api';
import { useAlert } from '@/lib/store/client/useAlert';
import { useFormError } from '@/lib/hooks/formErrorContext';

/**
 * Error 400 (zod) dipetakan ke field form; selain itu tampil sebagai alert,
 * bukan string exception mentah.
 */
const useMutationErrorHandler = () => {
  const { setError } = useFormError();
  const { alert } = useAlert();

  return (error: AxiosError) => {
    const status = error.response?.status;
    const errorResponse = error.response?.data as IErrorResponse | undefined;

    // Tanpa response / timeout sudah ditangani global di AxiosInstance.
    if (!errorResponse || status === 408 || status === 504) return;

    const errorFields = errorResponse.message || [];
    if (errorResponse.statusCode === 400 && Array.isArray(errorFields)) {
      errorFields.forEach((err: { path: string[]; message: string }) => {
        const path = err.path?.[0];
        if (path) setError(path, err.message);
      });
      return;
    }

    alert({
      title: Array.isArray(errorResponse.message)
        ? 'Gagal'
        : errorResponse.message ?? 'Gagal',
      variant: 'danger',
      submitText: 'OK'
    });
  };
};

export const useGetAsalKapal = (
  filters: {
    filters?: Partial<IAsalKapalFilter>;
    page?: number;
    sortBy?: string;
    sortDirection?: string;
    limit?: number;
    search?: string;
  } = {},
  signal?: AbortSignal
) => {
  return useQuery(
    ['asalkapal', filters],
    async () => await getAsalKapalFn(filters, signal),
    {
      // page < 1 dipakai grid untuk memaksa refetch (setCurrentPage(0));
      // backend menolak page 0, jadi jangan fetch.
      enabled: !signal?.aborted && (filters.page ?? 1) >= 1,
      staleTime: 0,
      cacheTime: 0
    }
  );
};

// Create/update sengaja TIDAK invalidateQueries: onSuccess grid memakai window
// halaman dari response lalu memfokuskan baris by-id. Refetch currentPage yang
// basi bisa tiba belakangan dan menimpa fokus ke baris pertama.
export const useCreateAsalKapal = () => {
  const onError = useMutationErrorHandler();
  return useMutation(storeAsalKapalFn, { onError });
};

export const useUpdateAsalKapal = () => {
  const onError = useMutationErrorHandler();
  return useMutation(updateAsalKapalFn, { onError });
};

export const useDeleteAsalKapal = () => {
  const queryClient = useQueryClient();
  const onError = useMutationErrorHandler();

  return useMutation(deleteAsalKapalFn, {
    onSuccess: () => {
      void queryClient.invalidateQueries('asalkapal');
    },
    onError
  });
};
