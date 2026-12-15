import { PenerimaanemklheaderHeaderInput } from '../validations/penerimaanemklheader.validation';
import { GetParams } from '../types/all.type';
import {
  IAllPenerimaanEmklDetail,
  IAllPenerimaanEmklHeader
} from '../types/penerimaanemklheader.type';
import { api2 } from '../utils/AxiosInstance';
import { buildQueryParams } from '../utils';

interface UpdateParams {
  id: string;
  fields: PenerimaanemklheaderHeaderInput;
}

interface validationFields {
  aksi: string;
  value: number | string;
}

export const getPenerimaanEmklHeaderFn = async (
  filters: GetParams = {},
  signal?: AbortSignal
): Promise<IAllPenerimaanEmklHeader> => {
  try {
    const queryParams = buildQueryParams(filters);

    const response = await api2.get('/penerimaanemklheader', {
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

export const getPenerimaanEmklDetailFn = async (
  filters: GetParams = {}
): Promise<IAllPenerimaanEmklDetail> => {
  const queryParams = buildQueryParams(filters);

  const response = await api2.get('/penerimaanemkldetail', {
    params: queryParams
  });

  return response.data;
};

export const getPenerimaanEmklHeaderByIdFn = async (
  id: string
): Promise<IAllPenerimaanEmklHeader> => {
  try {
    const response = await api2.get(`/penerimaanemklheader/${id}`);

    return response.data;
  } catch (error) {
    console.error('Error fetching Penerimaan Emkl Header By Id data :', error);
    throw new Error('Failed to fetch Penerimaan Emkl Header by id data');
  }
};

export const storePenerimaanEmklHeaderFn = async (
  fields: PenerimaanemklheaderHeaderInput
) => {
  const response = await api2.post(`/penerimaanemklheader`, fields);

  return response.data;
};

export const updatePenerimaanEmklHeaderFn = async ({
  id,
  fields
}: UpdateParams) => {
  const response = await api2.put(`/penerimaanemklheader/${id}`, fields);
  return response.data;
};

export const deletePenerimaanEmklHeaderFn = async (id: string) => {
  try {
    // Endpoint modul SENDIRI. Versi lama memanggil /penerimaanheader/:id —
    // modul penerimaan kas/bank — sehingga tombol HAPUS tidak pernah
    // menghapus baris penerimaan emkl.
    const response = await api2.delete(`/penerimaanemklheader/${id}`);

    return response;
  } catch (error) {
    console.error('Error deleting penerimaan emkl header in api fe:', error);
    throw error;
  }
};

export const checkValidationPenerimaanEmklFn = async (
  fields: validationFields
) => {
  const response = await api2.post(
    `/penerimaanemklheader/check-validation`,
    fields
  );

  return response;
};

export const exportPenerimaanEmklHeaderFn = async (
  id: string,
  filters: any
): Promise<Blob> => {
  try {
    const queryParams = buildQueryParams(filters);

    const response = await api2.get(`/penerimaanemklheader/export/${id}`, {
      params: queryParams,
      responseType: 'blob' // backend return file (Excel)
    });

    return response.data; // ini sudah Blob
  } catch (error) {
    console.error('Error exporting data penerimaan emkl header:', error);
    throw new Error('Failed to export data penerimaan emkl header');
  }
};
