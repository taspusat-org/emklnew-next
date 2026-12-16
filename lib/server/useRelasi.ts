import { useMutation, useQuery, useQueryClient } from 'react-query';
import { AxiosError } from 'axios';
import { IErrorResponse } from '@/lib/types/user.type';
import { IRelasiFilter } from '@/lib/types/relasi.type';
import {
  deleteRelasiFn,
  getRelasiFn,
  storeRelasiFn,
  updateRelasiFn
} from '@/lib/apis/relasi.api';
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

export const useGetRelasi = (
  filters: {
    filters?: Partial<IRelasiFilter>;
    page?: number;
    sortBy?: string;
    sortDirection?: string;
    limit?: number;
    search?: string;
  } = {},
  signal?: AbortSignal
) => {
  return useQuery(
    ['relasi', filters],
    async () => await getRelasiFn(filters, signal),
    {
      // page < 1 dipakai grid untuk memaksa refetch (setCurrentPage(0)).
      enabled: !signal?.aborted && (filters.page ?? 1) >= 1,
      staleTime: 0,
      cacheTime: 0
    }
  );
};

// Create/update sengaja tidak invalidate: grid memakai window halaman dari
// response, refetch yang basi bisa menimpa fokus baris.
export const useCreateRelasi = () => {
  const onError = useMutationErrorHandler();
  return useMutation(storeRelasiFn, { onError });
};

export const useUpdateRelasi = () => {
  const onError = useMutationErrorHandler();
  return useMutation(updateRelasiFn, { onError });
};

export const useDeleteRelasi = () => {
  const queryClient = useQueryClient();
  const onError = useMutationErrorHandler();

  return useMutation(deleteRelasiFn, {
    onSuccess: () => {
      void queryClient.invalidateQueries('relasi');
    },
    onError
  });
};
