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
import {
  setProcessed,
  setProcessing
} from '../store/loadingSlice/loadingSlice';
import {
  deleteShippingInstructionFn,
  getAllShippingInstructionHeaderFn,
  getShippingInstructionDetailFn,
  getShippingInstructionDetailRincianFn,
  storeShippingInstructionFn,
  updateShippingInstructionFn
} from '../apis/shippinginstruction.api';
import { IErrorResponse } from '../types/shippingIntruction.type';

const invalidateShippingInstruction = (queryClient: QueryClient) => {
  void queryClient.invalidateQueries('shippinginstruction');
  void queryClient.invalidateQueries('shippinginstructiondetail');
  void queryClient.invalidateQueries('shippinginstructiondetailrincian');
};

export const useGetAllShippingInstructionHeader = (
  filters: {
    page?: number;
    limit?: number;
    customOffset?: number;
    search?: string;
    sortBy?: string;
    sortDirection?: string;
    filters?: {
      voyberangkat?: string;
      pelayaran_text?: string;
      kapal_text?: string;
      closing?: string;
      tglberangkat?: string;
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
  // Indikator yang relevan tetap ada di footer grid ({isLoading ?
  // <LoadRowsRenderer /> : null}).
  return useQuery(
    ['shippinginstruction', filters],
    async () => await getAllShippingInstructionHeaderFn(filters, signal),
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

export const useGetShippingInstructionDetail = (
  id?: string,
  filters: {
    page?: number;
    limit?: number;
    search?: string;
    sortBy?: string;
    sortDirection?: string;
    filters?: {
      nobukti?: string;
      tglbukti?: string;
      detail_nobukti?: string;
      asalpelabuhan?: string;
      keterangan?: string;
      consignee?: string;
      shipper?: string;
      comodity?: string;
      notifyparty?: string;
      statuspisahbl_text?: string;
      emkllain_text?: string;
      containerpelayaran_text?: string;
      tujuankapal_text?: string;
      daftarbl_text?: string;
    };
  } = {},
  signal?: AbortSignal
) => {
  // Key 'shippinginstructiondetail', BUKAN 'shippinginstruction'. Dulu detail
  // memakai prefix yang sama dengan useGetAllShippingInstructionHeader dan
  // useGetShippingInstructionDetailRincian, sehingga cache ketiganya saling
  // menimpa/membatalkan walau isinya tidak terkait.
  return useQuery(
    ['shippinginstructiondetail', id, filters],
    async () => await getShippingInstructionDetailFn(id!, filters),
    {
      // HARUS `&&`. Dengan `||`, `!signal?.aborted` bernilai true saat signal
      // undefined sehingga query tetap jalan walau id kosong — request jadi
      // `/shippinginstructiondetail/0` dan backend 500 karena
      // shippinginstruction_id bertipe varchar (UUID) dibanding integer.
      //
      // page < 1 juga tidak boleh jalan: grid memakai trik setCurrentPage(0)
      // untuk memaksa refetch window walau halaman tujuan sama dengan halaman
      // sekarang.
      enabled: !!id && !signal?.aborted && (filters.page ?? 1) >= 1,
      // staleTime/cacheTime 0: window pagination dikelola sendiri oleh grid
      // (pageDataCache + streamBuffer), sama seperti useGetBiayaExtraMuatanDetail.
      staleTime: 0,
      cacheTime: 0
    }
  );
};

export const useGetShippingInstructionDetailRincian = (
  id?: string,
  filters: {
    page?: number;
    limit?: number;
    search?: string;
    sortBy?: string;
    sortDirection?: string;
    filters?: {
      nobukti?: string;
      detail_nobukti?: string;
      orderanmuatan_nobukti?: string;
      comodity?: string;
      keterangan?: string;
    };
  } = {},
  signal?: AbortSignal
) => {
  // Key & guard sama alasannya dengan useGetShippingInstructionDetail: prefix
  // sendiri supaya tidak bertabrakan, dan `&&` supaya tidak pernah request
  // `/shippinginstructiondetailrincian/0` saat belum ada detail terpilih.
  return useQuery(
    ['shippinginstructiondetailrincian', id, filters],
    async () => await getShippingInstructionDetailRincianFn(id!, filters),
    {
      enabled: !!id && !signal?.aborted && (filters.page ?? 1) >= 1,
      staleTime: 0,
      cacheTime: 0
    }
  );
};

export const useCreateShippingInstruction = () => {
  const { setError } = useFormError(); // Mengambil setError dari context
  const queryClient = useQueryClient();
  const dispatch = useDispatch();
  const { alert } = useAlert();

  return useMutation(storeShippingInstructionFn, {
    // before the mutation fn runs
    onMutate: () => {
      dispatch(setProcessing());
    },
    onSuccess: () => {
      // on success, invalidate + clear loading
      invalidateShippingInstruction(queryClient);
      dispatch(setProcessed());
    },
    onError: (error: AxiosError) => {
      // on error, clear loading
      const err = (error.response?.data as IErrorResponse) ?? {};

      if (err !== undefined) {
        const errorFields = Array.isArray(err.message) ? err.message : [];
        if (err.statusCode === 400) {
          // Iterasi error message dan set error di form
          errorFields?.forEach((err: { path: string[]; message: string }) => {
            const path = err.path[0]; // Ambil path error pertama (misalnya 'nama', 'akuntansi_id')
            setError(path, err.message); // Update error di context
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

export const useUpdateShippingInstruction = () => {
  const { setError } = useFormError(); // Mengambil setError dari context
  const queryClient = useQueryClient();
  const dispatch = useDispatch();
  const { alert } = useAlert();

  return useMutation(updateShippingInstructionFn, {
    onMutate: () => {
      dispatch(setProcessing());
    },
    onSuccess: () => {
      invalidateShippingInstruction(queryClient);
      dispatch(setProcessed());
    },
    onError: (error: AxiosError) => {
      const errorResponse = error.response?.data as IErrorResponse;

      if (errorResponse !== undefined) {
        const errorFields = Array.isArray(errorResponse.message)
          ? errorResponse.message
          : [];

        if (errorResponse.statusCode === 400 && Array.isArray(errorFields)) {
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

export const useDeleteShippingInstruction = () => {
  const queryClient = useQueryClient();
  const { alert } = useAlert();

  return useMutation(deleteShippingInstructionFn, {
    onSuccess: () => {
      invalidateShippingInstruction(queryClient);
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
