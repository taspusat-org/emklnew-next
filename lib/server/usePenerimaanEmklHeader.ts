import axios, { AxiosError } from 'axios';
import { useDispatch } from 'react-redux';
import { useAlert } from '../store/client/useAlert';
import { IErrorResponse } from '../types/user.type';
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
  deletePenerimaanEmklHeaderFn,
  getPenerimaanEmklDetailFn,
  getPenerimaanEmklHeaderFn,
  storePenerimaanEmklHeaderFn,
  updatePenerimaanEmklHeaderFn
} from '../apis/penerimaanemklheader.api';

const invalidatePenerimaanEmklHeader = (queryClient: QueryClient) => {
  void queryClient.invalidateQueries('penerimaanemklheader');
  void queryClient.invalidateQueries('penerimaanemkldetail');
  void queryClient.invalidateQueries('pengeluaranemklheaderpengembalian');
  void queryClient.invalidateQueries('pengeluaranemklheaderlist');
};

export const useGetPenerimaanEmklHeader = (
  filters: {
    page?: number;
    limit?: number;
    customOffset?: number;
    search?: string;
    sortBy?: string;
    sortDirection?: string;
    filters?: {
      nobukti?: string;
      tglbukti?: string;
      tgljatuhtempo?: string;
      keterangan?: string | null;
      bank_nama?: string;
      karyawan_nama?: string;
      nowarkat?: string;
      penerimaan_nobukti?: string;
      pengeluaran_nobukti?: string;
      hutang_nobukti?: string;
      statusformat_nama?: string;
      modifiedby?: string;
      created_at?: string;
      updated_at?: string;
      tglDari?: string | null;
      tglSampai?: string | null;
    };
  } = {},
  signal?: AbortSignal
) => {
  // TANPA dispatch(setProcessing()). Overlay loading global itu dipakai untuk
  // MUTASI (simpan/edit/hapus), bukan untuk memuat grid — sama seperti
  // useGetAllBlHeader. Grid ini berjendela: satu kali buka saja sudah
  // menembak bulk fetch + beberapa prefetch, dan tiap pergeseran window
  // menembak lagi. Menyalakan overlay global di query-nya membuat layar
  // berkedip "loading" terus-menerus padahal grid sudah menampilkan data.
  return useQuery(
    ['penerimaanemklheader', filters],
    async () => await getPenerimaanEmklHeaderFn(filters, signal),
    {
      enabled: !signal?.aborted && (filters.page ?? 1) >= 1,
      staleTime: 0,
      cacheTime: 0,
      // Pembatalan request BUKAN error: cancelPreviousRequest membatalkan
      // request tiap kali filter/sort/search/halaman berganti, jadi itu
      // kondisi normal. Tanpa penjaga ini react-query melaporkannya dan
      // Next.js memunculkan overlay merah "Request was cancelled". Pola dari
      // usePenerimaan.ts.
      onError: (error: unknown) => {
        const err = error as AxiosError;
        if (axios.isCancel(err) || err?.code === 'ERR_CANCELED') return;
      }
    }
  );
};

export const useGetPenerimaanEmklDetail = (
  filters: {
    page?: number;
    limit?: number;
    search?: string;
    sortBy?: string;
    sortDirection?: string;
    filters?: {
      nobukti?: string;
      keterangan?: string | null;
      nominal?: string;
      pengeluaranemkl_nobukti?: string;
    };
  } = {},
  signal?: AbortSignal
) => {
  // Key 'penerimaanemkldetail', BUKAN 'penerimaanemkl'. Prefix lama dipakai
  // bersama modul penomoran penerimaanemkl sehingga cache keduanya saling
  // menimpa walau isinya tidak terkait.
  return useQuery(
    ['penerimaanemkldetail', filters],
    async () => await getPenerimaanEmklDetailFn(filters),
    {
      // HARUS `&&`. Dengan `||`, `!signal?.aborted` bernilai true saat signal
      // undefined sehingga query tetap jalan walau nobukti kosong.
      enabled: !!filters?.filters?.nobukti && !signal?.aborted
    }
  );
};

export const useCreatePenerimaanEmklHeader = () => {
  const { setError } = useFormError();
  const queryClient = useQueryClient();
  const dispatch = useDispatch();
  const { alert } = useAlert();

  return useMutation(storePenerimaanEmklHeaderFn, {
    onMutate: () => {
      dispatch(setProcessing());
    },
    onSuccess: () => {
      invalidatePenerimaanEmklHeader(queryClient);
      dispatch(setProcessed());
    },
    onError: (error: AxiosError) => {
      const err = (error.response?.data as IErrorResponse) ?? {};

      if (err !== undefined) {
        const errorFields = Array.isArray(err.message) ? err.message : [];
        // 400 dengan message berupa STRING (BadRequestException dari service,
        // bukan daftar issue zod) tidak punya field tujuan: setError akan
        // menaruhnya entah di mana dan layar tetap diam. Lempar ke alert.
        if (err.statusCode === 400 && errorFields.length > 0) {
          errorFields?.forEach((err: { path: string[]; message: string }) => {
            const path = err.path[0];
            setError(path, err.message);
          });
        } else {
          alert({
            title: err.message ?? 'Gagal',
            variant: 'danger',
            submitText: 'OK'
          });
        }
      }
      dispatch(setProcessed());
    },
    onSettled: () => {
      dispatch(setProcessed());
    }
  });
};

export const useUpdatePenerimaanEmklHeader = () => {
  const { setError } = useFormError();
  const queryClient = useQueryClient();
  const dispatch = useDispatch();
  const { alert } = useAlert();

  return useMutation(updatePenerimaanEmklHeaderFn, {
    onMutate: () => {
      dispatch(setProcessing());
    },
    onSuccess: () => {
      invalidatePenerimaanEmklHeader(queryClient);
      dispatch(setProcessed());
    },
    onError: (error: AxiosError) => {
      const errorResponse = error.response?.data as IErrorResponse;

      if (errorResponse !== undefined) {
        const errorFields = Array.isArray(errorResponse.message)
          ? errorResponse.message
          : [];

        if (errorResponse.statusCode === 400 && errorFields.length > 0) {
          errorFields?.forEach((err: { path: string[]; message: string }) => {
            const path = err.path[0];
            setError(path, err.message);
          });
        } else {
          alert({
            title: errorResponse.message ?? 'Gagal',
            variant: 'danger',
            submitText: 'OK'
          });
        }
      }
    },
    onSettled: () => {
      dispatch(setProcessed());
    }
  });
};

export const useDeletePenerimaanEmklHeader = () => {
  const queryClient = useQueryClient();
  const { alert } = useAlert();

  return useMutation(deletePenerimaanEmklHeaderFn, {
    onSuccess: () => {
      invalidatePenerimaanEmklHeader(queryClient);
    },
    onError: (error: AxiosError) => {
      const errorResponse = error.response?.data as IErrorResponse;
      if (errorResponse !== undefined) {
        alert({
          title: errorResponse.message ?? 'Gagal',
          variant: 'danger',
          submitText: 'OK'
        });
      }
    }
  });
};
