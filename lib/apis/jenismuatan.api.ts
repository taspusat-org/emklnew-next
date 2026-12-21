import { GetParams } from '../types/all.type';
import { IAllJenisMuatan } from '../types/jenismuatan.type';
import { buildQueryParams } from '../utils';
import { api2 } from '../utils/AxiosInstance';
import { JenisMuatanInput } from '../validations/jenismuatan.validation';

interface UpdateJenisMuatanParams {
  id: string;
  fields: JenisMuatanInput;
}

export const getJenisMuatanFn = async (
  filters: GetParams = {},
  signal?: AbortSignal
): Promise<IAllJenisMuatan> => {
  try {
    const queryParams = buildQueryParams(filters);

    const response = await api2.get('/jenismuatan', {
      params: queryParams,
      signal
    });

    return response.data;
  } catch (error) {
    if (signal?.aborted) {
      throw new Error('Request was cancelled');
    }
    // AxiosInstance sudah mencatat network error & menampilkan offline overlay;
    // console.error di sini memunculkan overlay merah Next.js untuk error itu.
    throw error;
  }
};

export const storeJenisMuatanFn = async (fields: JenisMuatanInput) => {
  const response = await api2.post(`/jenismuatan`, fields);
  return response.data;
};

export const deleteJenisMuatanFn = async (id: string) => {
  const response = await api2.delete(`/jenismuatan/${id}`);
  return response.data;
};

export const updateJenisMuatanFn = async ({
  id,
  fields
}: UpdateJenisMuatanParams) => {
  const response = await api2.put(`/jenismuatan/update/${id}`, fields);
  return response.data;
};
