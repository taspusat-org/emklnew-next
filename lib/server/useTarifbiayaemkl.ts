import { useMutation, useQuery, useQueryClient } from 'react-query';
import {
  deleteTarifbiayaemklFn,
  getTarifbiayaemklFn,
  storeTarifbiayaemklFn,
  updateTarifbiayaemklFn
} from '../apis/tarifbiayaemkl.api';
import { AxiosError } from 'axios';
import { IErrorResponse } from '../types/user.type';
import { useFormError } from '../hooks/formErrorContext';
import { useAlert } from '../store/client/useAlert';

export const useGetTarifbiayaemkl = (
  filters: {
    filters?: Record<string, string>;
    page?: number;
    sortBy?: string;
    sortDirection?: string;
    limit?: number;
    search?: string;
  } = {},
  signal?: AbortSignal
) => {
  return useQuery(
    ['tarifbiayaemkl', filters],
    async () => await getTarifbiayaemklFn(filters, signal),
    {
      // Backend menolak page < 1; cacheTime 0 tetap menjamin refetch saat page
      // kembali ke nilai valid.
      enabled: !signal?.aborted && (filters.page ?? 1) >= 1,
      staleTime: 0,
      cacheTime: 0
    }
  );
};

/**
 * 400 berbentuk array issue -> error per field; selain itu alert. Kombinasi
 * tarif yang sudah ada dikirim backend sebagai pesan teks, jadi tampil di alert.
 */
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

// Create & update sengaja TIDAK invalidateQueries: GridTarifbiayaemkl memakai
// pagedData dari respons untuk data + fokus baris. Refetch tambahan bisa tiba
// paling akhir dan menimpa fokus.
export const useCreateTarifbiayaemkl = () => {
  const onError = useMutationErrorHandler();
  return useMutation(storeTarifbiayaemklFn, { onError });
};

export const useUpdateTarifbiayaemkl = () => {
  const onError = useMutationErrorHandler();
  return useMutation(updateTarifbiayaemklFn, { onError });
};

export const useDeleteTarifbiayaemkl = () => {
  const queryClient = useQueryClient();
  const onError = useMutationErrorHandler();

  return useMutation(deleteTarifbiayaemklFn, {
    onSuccess: () => {
      void queryClient.invalidateQueries('tarifbiayaemkl');
    },
    onError
  });
};
