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
  deletePengeluaranEmklGantungHeaderFn,
  getPengeluaranEmklGantungDetailFn,
  getPengeluaranEmklGantungHeaderFn,
  storePengeluaranEmklGantungHeaderFn,
  updatePengeluaranEmklGantungHeaderFn
} from '../apis/pengeluaranemklgantungheader.api';

const invalidatePengeluaranEmklGantungHeader = (queryClient: QueryClient) => {
  void queryClient.invalidateQueries('pengeluaranemklgantungheader');
  void queryClient.invalidateQueries('pengeluaranemklgantungdetail');
  void queryClient.invalidateQueries('pengeluaranemklheaderpengembalian');
  void queryClient.invalidateQueries('pengeluaranemklheaderlist');
};

export const useGetPengeluaranEmklGantungHeader = (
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
    ['pengeluaranemklgantungheader', filters],
    async () => await getPengeluaranEmklGantungHeaderFn(filters, signal),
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

export const useGetPengeluaranEmklGantungDetail = (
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
      pengeluaranemklgantung_nobukti?: string;
    };
  } = {},
  signal?: AbortSignal
) => {
  // Key 'pengeluaranemklgantungdetail', BUKAN 'pengeluaranemklgantung'. Prefix lama dipakai
  // bersama modul penomoran pengeluaranemklgantung sehingga cache keduanya saling
  // menimpa walau isinya tidak terkait.
  return useQuery(
    ['pengeluaranemklgantungdetail', filters],
    async () => await getPengeluaranEmklGantungDetailFn(filters),
    {
      // HARUS `&&`. Dengan `||`, `!signal?.aborted` bernilai true saat signal
      // undefined sehingga query tetap jalan walau nobukti kosong.
      enabled: !!filters?.filters?.nobukti && !signal?.aborted
    }
  );
};

export const useCreatePengeluaranEmklGantungHeader = () => {
  const { setError } = useFormError();
  const queryClient = useQueryClient();
  const dispatch = useDispatch();
  const { alert } = useAlert();

  return useMutation(storePengeluaranEmklGantungHeaderFn, {
    onMutate: () => {
      dispatch(setProcessing());
    },
    onSuccess: () => {
      invalidatePengeluaranEmklGantungHeader(queryClient);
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

export const useUpdatePengeluaranEmklGantungHeader = () => {
  const { setError } = useFormError();
  const queryClient = useQueryClient();
  const dispatch = useDispatch();
  const { alert } = useAlert();

  return useMutation(updatePengeluaranEmklGantungHeaderFn, {
    onMutate: () => {
      dispatch(setProcessing());
    },
    onSuccess: () => {
      invalidatePengeluaranEmklGantungHeader(queryClient);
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

export const useDeletePengeluaranEmklGantungHeader = () => {
  const queryClient = useQueryClient();
  const { alert } = useAlert();

  return useMutation(deletePengeluaranEmklGantungHeaderFn, {
    onSuccess: () => {
      invalidatePengeluaranEmklGantungHeader(queryClient);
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
