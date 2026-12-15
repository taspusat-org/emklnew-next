import { PengeluaranemklgantungheaderHeaderInput } from '../validations/pengeluaranemklgantungheader.validation';
import { GetParams } from '../types/all.type';
import {
  IAllPengeluaranEmklGantungDetail,
  IAllPengeluaranEmklGantungHeader
} from '../types/pengeluaranemklgantungheader.type';
import { api2 } from '../utils/AxiosInstance';
import { buildQueryParams } from '../utils';

interface UpdateParams {
  id: string;
  fields: PengeluaranemklgantungheaderHeaderInput;
}

interface validationFields {
  aksi: string;
  value: number | string;
}

export const getPengeluaranEmklGantungHeaderFn = async (
  filters: GetParams = {},
  signal?: AbortSignal
): Promise<IAllPengeluaranEmklGantungHeader> => {
  try {
    const queryParams = buildQueryParams(filters);

    const response = await api2.get('/pengeluaranemklgantungheader', {
      params: queryParams,
      signal
    });

    return response.data;
  } catch (error) {
    if (signal?.aborted) {
      // Lempar ulang error ASLI, jangan dibungkus Error baru: membungkusnya
      // menghapus kode ERR_CANCELED sehingga pemanggil tidak bisa lagi
      // membedakan pembatalan yang disengaja (cancelPreviousRequest saat
      // filter/sort/search berganti) dari kegagalan sungguhan. Pola ini
      // mengikuti penerimaan.api.ts.
      throw error;
    }
    // Jangan pakai console.error di sini. AxiosInstance sudah menangani &
    // mencatat network error (sebagai console.warn) + menampilkan offline
    // overlay. Lempar ulang error aslinya supaya react-query tetap punya
    // konteks status/response.
    throw error;
  }
};

export const getPengeluaranEmklGantungDetailFn = async (
  filters: GetParams = {}
): Promise<IAllPengeluaranEmklGantungDetail> => {
  const queryParams = buildQueryParams(filters);

  const response = await api2.get('/pengeluaranemklgantungdetail', {
    params: queryParams
  });

  return response.data;
};

export const getPengeluaranEmklGantungHeaderByIdFn = async (
  id: string
): Promise<IAllPengeluaranEmklGantungHeader> => {
  try {
    const response = await api2.get(`/pengeluaranemklgantungheader/${id}`);

    return response.data;
  } catch (error) {
    console.error(
      'Error fetching Pengeluaran Emkl Gantung Header By Id data :',
      error
    );
    throw new Error(
      'Failed to fetch Pengeluaran Emkl Gantung Header by id data'
    );
  }
};

export const storePengeluaranEmklGantungHeaderFn = async (
  fields: PengeluaranemklgantungheaderHeaderInput
) => {
  const response = await api2.post(`/pengeluaranemklgantungheader`, fields);

  return response.data;
};

export const updatePengeluaranEmklGantungHeaderFn = async ({
  id,
  fields
}: UpdateParams) => {
  const response = await api2.put(
    `/pengeluaranemklgantungheader/${id}`,
    fields
  );
  return response.data;
};

export const deletePengeluaranEmklGantungHeaderFn = async (id: string) => {
  try {
    // Endpoint modul SENDIRI. Versi lama memanggil /penerimaanheader/:id —
    // modul penerimaan kas/bank — sehingga tombol HAPUS tidak pernah
    // menghapus baris pengeluaran emkl gantung.
    const response = await api2.delete(`/pengeluaranemklgantungheader/${id}`);

    return response;
  } catch (error) {
    console.error(
      'Error deleting pengeluaran emkl gantung header in api fe:',
      error
    );
    throw error;
  }
};

export const checkValidationPengeluaranEmklGantungFn = async (
  fields: validationFields
) => {
  const response = await api2.post(
    `/pengeluaranemklgantungheader/check-validation`,
    fields
  );

  return response;
};

export const exportPengeluaranEmklGantungHeaderFn = async (
  id: string,
  filters: any
): Promise<Blob> => {
  try {
    const queryParams = buildQueryParams(filters);

    const response = await api2.get(
      `/pengeluaranemklgantungheader/export/${id}`,
      {
        params: queryParams,
        responseType: 'blob' // backend return file (Excel)
      }
    );

    return response.data; // ini sudah Blob
  } catch (error) {
    console.error(
      'Error exporting data pengeluaran emkl gantung header:',
      error
    );
    throw new Error('Failed to export data pengeluaran emkl gantung header');
  }
};
