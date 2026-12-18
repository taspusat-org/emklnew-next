import axios, { AxiosError } from 'axios';
import { useDispatch } from 'react-redux';
import { useAlert } from '../store/client/useAlert';
import { useFormError } from '../hooks/formErrorContext';
import {
  QueryClient,
  useMutation,
  useQuery,
  useQueryClient
} from 'react-query';
import { IErrorResponse } from '../types/statusJob.type';
import {
  deleteStatusJobFn,
  getAllStatusJobFn,
  getStatusJobMasukGudangByTglStatusFn,
  storeStatusJobFn,
  updateStatusJobFn
} from '../apis/statusjob.api';
import {
  setProcessed,
  setProcessing
} from '../store/loadingSlice/loadingSlice';

// Key header & detail dipisah supaya cache keduanya tidak saling menimpa dan
// simpan/hapus bisa menyegarkan detail tanpa memuat ulang jendela header.
const HEADER_KEY = 'statusjob';
const DETAIL_KEY = 'statusjob-detail';

const invalidateDetail = (queryClient: QueryClient) => {
  void queryClient.invalidateQueries(DETAIL_KEY);
};

/** Field form yang tidak punya tempat menampilkan error sendiri di modal. */
const ALERT_FIELDS = new Set(['details', 'jenisorder_id', 'statusjob']);

/**
 * 400 berisi daftar issue -> error per field (path digabung titik). Issue pada
 * baris detail atau field yang terkunci (jenis order/status) tidak punya sel
 * untuk menampilkan pesannya, jadi juga ditampilkan sebagai alert. Error lain
 * (409 sedang dikunci, 404, 500, atau 400 berupa teks) tampil sebagai alert.
 */
const handleStatusJobMutationError = (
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
  const message = errorResponse?.message;

  if (errorResponse?.statusCode === 400 && Array.isArray(message)) {
    const toAlert: string[] = [];
    message.forEach((issue) => {
      const path = issue.path ?? [];
      const field = path.join('.');
      if (field) setError(field, issue.message);
      if (ALERT_FIELDS.has(String(path[0] ?? ''))) {
        const row = path[0] === 'details' ? Number(path[1]) + 1 : NaN;
        toAlert.push(
          Number.isFinite(row)
            ? `BARIS ${row}: ${issue.message}`
            : issue.message
        );
      }
    });
    if (toAlert.length) {
      alert({
        title: toAlert.join(' | '),
        variant: 'danger',
        submitText: 'OK'
      });
    }
    return;
  }

  alert({
    title:
      typeof message === 'string' && message.trim() ? message : fallbackTitle,
    variant: 'danger',
    submitText: 'OK'
  });
};

export const useGetAllStatusJob = (
  filters: {
    page?: number;
    limit?: number;
    search?: string;
    sortBy?: string;
    sortDirection?: string;
    filters?: {
      tglstatus?: string;
      jenisOrderan?: string;
      jenisStatusJob?: string;
      tglDari?: string | null;
      tglSampai?: string | null;
    };
  } = {},
  signal?: AbortSignal
) => {
  // TANPA dispatch(setProcessing()): overlay loading global hanya untuk
  // mutasi; indikator muat grid ada di footer (LoadRowsRenderer).
  return useQuery(
    [HEADER_KEY, filters],
    async () => await getAllStatusJobFn(filters, signal),
    {
      enabled: !signal?.aborted && (filters.page ?? 1) >= 1,
      staleTime: 0,
      cacheTime: 0
    }
  );
};

export const useGetAllStatusJobMasukGudangByTglStatus = (
  tglstatus: string,
  filters: {
    page?: number;
    limit?: number;
    search?: string;
    sortBy?: string;
    sortDirection?: string;
    filters?: {
      job_text?: string;
      tglorder?: string;
      nocontainer?: string;
      noseal?: string;
      shipper_text?: string;
      nosp?: string;
      lokasistuffing_text?: string;
      keterangan?: string;
      jenisOrderan?: string;
      jenisStatusJob?: string;
    };
  } = {},
  signal?: AbortSignal
) => {
  return useQuery(
    [DETAIL_KEY, tglstatus, filters],
    async () =>
      await getStatusJobMasukGudangByTglStatusFn(tglstatus, filters, signal),
    {
      // Tanpa tanggal kelompok tidak ada yang perlu diambil.
      enabled: !!tglstatus && !signal?.aborted,
      staleTime: 0,
      cacheTime: 0
    }
  );
};

export const useCreateStatusJob = () => {
  const { setError } = useFormError();
  const queryClient = useQueryClient();
  const dispatch = useDispatch();
  const { alert } = useAlert();

  return useMutation(storeStatusJobFn, {
    onMutate: () => {
      dispatch(setProcessing());
    },
    onSuccess: () => {
      invalidateDetail(queryClient);
    },
    onError: (error: AxiosError) =>
      handleStatusJobMutationError(error, {
        alert,
        setError,
        fallbackTitle: 'GAGAL MENYIMPAN DATA STATUS JOB'
      }),
    onSettled: () => {
      dispatch(setProcessed());
    }
  });
};

export const useUpdateStatusJob = () => {
  const { setError } = useFormError();
  const queryClient = useQueryClient();
  const dispatch = useDispatch();
  const { alert } = useAlert();

  return useMutation(updateStatusJobFn, {
    onMutate: () => {
      dispatch(setProcessing());
    },
    onSuccess: () => {
      invalidateDetail(queryClient);
    },
    onError: (error: AxiosError) =>
      handleStatusJobMutationError(error, {
        alert,
        setError,
        fallbackTitle: 'GAGAL MENGUBAH DATA STATUS JOB'
      }),
    onSettled: () => {
      dispatch(setProcessed());
    }
  });
};

export const useDeleteStatusJob = () => {
  const { setError } = useFormError();
  const queryClient = useQueryClient();
  const { alert } = useAlert();

  return useMutation(deleteStatusJobFn, {
    onSuccess: () => {
      invalidateDetail(queryClient);
    },
    onError: (error: AxiosError) =>
      handleStatusJobMutationError(error, {
        alert,
        setError,
        fallbackTitle: 'GAGAL MENGHAPUS DATA STATUS JOB'
      })
  });
};
