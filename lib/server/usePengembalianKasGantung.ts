import axios, { AxiosError } from 'axios';
import { useMutation, useQuery, useQueryClient } from 'react-query';
import { useDispatch } from 'react-redux';
import {
  deletePengembalianKasGantung,
  getPengembalianKasGantungDetailFn,
  getPengembalianKasGantungHeaderFn,
  storePengembalianKasGantungFn,
  updatePengembalianKasGantungFn
} from '../apis/pengembaliankasgantung.api';
import { useFormError } from '../hooks/formErrorContext';
import { useAlert } from '../store/client/useAlert';
import {
  setProcessed,
  setProcessing
} from '../store/loadingSlice/loadingSlice';

type Issue = { path?: (string | number)[]; message: string };
type ErrorBody = { statusCode?: number; message?: string | Issue[] };

/**
 * Error simpan/hapus -> layar.
 * - 400 berisi daftar issue: issue field header (tglbukti, bank_id, ...) ke
 *   error field-nya; issue rincian (`details.<i>.<field>`, mis. nominal
 *   melebihi sisa kas gantung) dikumpulkan menjadi SATU alert, karena tabel
 *   rincian di form tidak punya tempat pesan per sel.
 * - Selain itu (409 sedang dikunci, 404, 500, 400 berupa teks) -> alert.
 */
export const handlePengembalianKasGantungError = (
  error: AxiosError,
  {
    alert,
    setError,
    fallbackTitle
  }: {
    alert: ReturnType<typeof useAlert>['alert'];
    setError?: ReturnType<typeof useFormError>['setError'];
    fallbackTitle: string;
  }
) => {
  if (axios.isCancel(error) || error.code === 'ERR_CANCELED') return;
  if (!error.response) return;

  const body = error.response.data as ErrorBody | undefined;

  if (body?.statusCode === 400 && Array.isArray(body.message)) {
    // Pesan rincian dari backend (sisa tidak cukup, kas gantung tidak
    // ditemukan) sudah memuat nomor bukti kas gantungnya, jadi tidak diberi
    // nomor baris: index `details` adalah urutan baris yang DICENTANG, bukan
    // nomor baris di grid kas gantung form.
    const detailMessages = new Set<string>();
    body.message.forEach((issue) => {
      const path = issue.path ?? [];
      if (path[0] === 'details') {
        detailMessages.add(issue.message);
      } else if (path.length && setError) {
        setError(path.join('.'), issue.message);
      } else if (!path.length) {
        detailMessages.add(issue.message);
      }
    });
    if (detailMessages.size) {
      alert({
        title: Array.from(detailMessages).join(' | '),
        variant: 'danger',
        submitText: 'OK'
      });
    }
    return;
  }

  const message = body?.message;
  alert({
    title:
      typeof message === 'string' && message.trim() ? message : fallbackTitle,
    variant: 'danger',
    submitText: 'OK'
  });
};

export const useGetPengembalianKasGantung = (
  filters: {
    filters?: {
      nobukti?: string;
      tglbukti?: string;
      keterangan?: string | null;
      relasi_text?: string | null;
      bank_text?: string | null;
      penerimaan_nobukti?: string | null;
      tglDari?: string | null;
      tglSampai?: string | null;
    };
    page?: number;
    sortBy?: string;
    sortDirection?: string;
    limit?: number;
    search?: string; // Kata kunci pencarian
  } = {},
  signal?: AbortSignal
) => {
  return useQuery(
    ['pengembaliankasgantung', filters],
    async () => await getPengembalianKasGantungHeaderFn(filters, signal),
    {
      enabled: !signal?.aborted && (filters.page ?? 1) >= 1,
      staleTime: 0,
      cacheTime: 0
    }
  );
};

export const useGetPengembalianKasGantungDetail = (
  filters: {
    page?: number;
    limit?: number;
    search?: string;
    sortBy?: string;
    sortDirection?: string;
    filters?: {
      nobukti?: string;
      kasgantung_nobukti?: string;
      keterangan?: string | null;
      nominal?: string;
      modifiedby?: string;
      created_at?: string;
      updated_at?: string;
    };
  } = {},
  signal?: AbortSignal
) => {
  return useQuery(
    ['pengembaliankasgantungdetail', filters],
    async () => await getPengembalianKasGantungDetailFn(filters, signal),
    {
      enabled:
        !!filters.filters?.nobukti &&
        !signal?.aborted &&
        (filters.page ?? 1) >= 1,
      staleTime: 0,
      cacheTime: 0
    }
  );
};

export const useCreatePengembalianKasGantung = () => {
  const dispatch = useDispatch();
  const { alert } = useAlert();
  const { setError } = useFormError();

  // Sengaja TIDAK invalidateQueries('pengembaliankasgantung') di sini. onSuccess
  // di GridPengembalianKasGantung merakit baris dari `pagedData` respons lalu
  // setCurrentPage(pageNumber). invalidateQueries malah me-refetch
  // `currentPage` yang mungkin masih basi; karena useGetPengembalianKasGantung
  // memakai staleTime/cacheTime 0, refetch itu selalu jalan, tiba paling
  // akhir, dan menimpa baris + fokus hasil onSuccess.
  return useMutation(storePengembalianKasGantungFn, {
    onMutate: () => {
      dispatch(setProcessing());
    },
    onError: (error: AxiosError) =>
      handlePengembalianKasGantungError(error, {
        alert,
        setError,
        fallbackTitle: 'GAGAL MENYIMPAN DATA PENGEMBALIAN KAS GANTUNG'
      }),
    onSettled: () => {
      dispatch(setProcessed());
    }
  });
};

export const useUpdatePengembalianKasGantung = () => {
  const queryClient = useQueryClient();
  const { alert } = useAlert();
  const { setError } = useFormError();

  // Sama seperti useCreatePengembalianKasGantung: JANGAN invalidateQueries
  // header. onSuccess di grid yang mengatur data + posisi baris.
  return useMutation(updatePengembalianKasGantungFn, {
    // Detail WAJIB di-invalidate: key-nya tidak berubah saat edit (nobukti tetap
    // sama) sehingga tanpa ini grid detail terus menampilkan baris lama walau
    // simpan sukses. Penerimaan & jurnal umum ikut karena keduanya ditulis
    // ulang oleh service pengembalian kas gantung.
    onSuccess: () => {
      void queryClient.invalidateQueries('pengembaliankasgantungdetail');
      void queryClient.invalidateQueries('penerimaandetail');
      void queryClient.invalidateQueries('jurnalumumdetail');
    },
    onError: (error: AxiosError) =>
      handlePengembalianKasGantungError(error, {
        alert,
        setError,
        fallbackTitle: 'GAGAL MENGUBAH DATA PENGEMBALIAN KAS GANTUNG'
      })
  });
};

export const useDeletePengembalianKasGantung = () => {
  const queryClient = useQueryClient();
  const { alert } = useAlert();

  // Bukti penerimaan pasangannya (beserta jurnalnya) ikut terhapus.
  return useMutation(deletePengembalianKasGantung, {
    onSuccess: () => {
      void queryClient.invalidateQueries('pengembaliankasgantung');
      void queryClient.invalidateQueries('pengembaliankasgantungdetail');
      void queryClient.invalidateQueries('penerimaandetail');
      void queryClient.invalidateQueries('jurnalumumdetail');
    },
    onError: (error: AxiosError) =>
      handlePengembalianKasGantungError(error, {
        alert,
        fallbackTitle: 'GAGAL MENGHAPUS DATA PENGEMBALIAN KAS GANTUNG'
      })
  });
};
