import { buildQueryParams } from '../utils';
import { GetParams } from '../types/all.type';
import { api2 } from '../utils/AxiosInstance';
import { IAllJenisProsesFee } from '../types/jenisprosesfee.type';
import { JenisProsesFeeInput } from '../validations/jenisprosesfee.validation';

interface UpdateJenisProsesFeeParams {
  id: string;
  fields: JenisProsesFeeInput;
}

interface validationFields {
  aksi: string;
  value: number | string;
}

export const getJenisProsesFeeFn = async (
  filters: GetParams = {},
  signal?: AbortSignal
): Promise<IAllJenisProsesFee> => {
  try {
    const queryParams = buildQueryParams(filters);

    const response = await api2.get('/jenisprosesfee', {
      params: queryParams,
      signal
    });

    return response.data;
  } catch (error) {
    if (signal?.aborted) {
      // Lempar ulang error ASLI, jangan dibungkus Error baru: membungkusnya
      // menghapus kode ERR_CANCELED sehingga pemanggil tidak bisa lagi
      // membedakan pembatalan yang disengaja (cancelPreviousRequest saat
      // filter/sort berganti) dari kegagalan sungguhan. Pola ini mengikuti
      // penerimaan.api.ts.
      throw error;
    }
    // Jangan pakai console.error di sini. AxiosInstance sudah menangani &
    // mencatat network error (sebagai console.warn) + menampilkan offline
    // overlay. Memanggil console.error akan memunculkan overlay merah
    // "Console Error" Next.js untuk error yang sebenarnya sudah ditangani
    // (mis. saat backend port 5004 belum siap / sedang restart). Lempar ulang
    // error aslinya supaya react-query tetap punya konteks status/response.
    throw error;
  }
};

// Dipakai sebagai sumber LookUp jenis proses fee (endpoint 'jenisprosesfee',
// isLookUp=true). JANGAN dihapus.
export const getAllJenisProsesFeeFn = async (
  filters: GetParams = {}
): Promise<IAllJenisProsesFee> => {
  try {
    const queryParams = buildQueryParams(filters);
    const response = await api2.get('jenisprosesfee', { params: queryParams });

    return response.data;
  } catch (error) {
    console.error('Error fetching Jenis Proses Fee data:', error);
    throw new Error('Failed to fetch Jenis Proses Fee data');
  }
};

export const storeJenisProsesFeeFn = async (fields: JenisProsesFeeInput) => {
  const response = await api2.post(`/jenisprosesfee`, fields);

  return response.data;
};

export const updateJenisProsesFeeFn = async ({
  id,
  fields
}: UpdateJenisProsesFeeParams) => {
  const response = await api2.put(`/jenisprosesfee/${id}`, fields);

  return response.data;
};

export const deleteJenisProsesFeeFn = async (id: string) => {
  try {
    const response = await api2.delete(`jenisprosesfee/${id}`);

    return response;
  } catch (error) {
    console.error('Error deleting jenis proses fee:', error);
    throw error;
  }
};

export const checkValidationJenisProsesFeeFn = async (
  fields: validationFields
) => {
  const response = await api2.post(`/jenisprosesfee/check-validation`, fields);

  return response;
};

export const exportJenisProsesFeeFn = async (filters: any): Promise<any> => {
  try {
    const queryParams = buildQueryParams(filters);
    const response = await api2.get('/jenisprosesfee/export', {
      params: queryParams,
      responseType: 'blob' // Pastikan respon dalam bentuk Blob
    });

    return response.data; // Return the Blob file from response
  } catch (error) {
    console.error('Error exporting data jenis proses fee:', error);
    throw new Error('Failed to export data jenis proses fee');
  }
};

export const exportJenisProsesFeeBySelectFn = async (
  ids: { id: string }[]
): Promise<any> => {
  try {
    const response = await api2.post('/jenisprosesfee/export-byselect', ids, {
      responseType: 'blob'
    });

    return response.data;
  } catch (error) {
    console.error('Error exporting data jenis proses fee:', error);
    throw new Error('Failed to export data jenis proses fee');
  }
};
