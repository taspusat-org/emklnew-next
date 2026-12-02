import { GetParams } from '../types/all.type';
import { IAllKodePajak } from '../types/kodepajak.type';
import { buildQueryParams } from '../utils';
import { api2 } from '../utils/AxiosInstance';
import { KodePajakInput } from '../validations/kodepajak.validation';

interface UpdateKodePajakParams {
  id: string;
  fields: KodePajakInput;
}

export const getKodePajakFn = async (
  filters: GetParams = {},
  signal?: AbortSignal
): Promise<IAllKodePajak> => {
  try {
    const queryParams = buildQueryParams(filters);

    const response = await api2.get('/kodepajak', {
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

export const storeKodePajakFn = async (fields: KodePajakInput) => {
  const response = await api2.post(`/kodepajak`, fields);
  return response.data;
};

export const deleteKodePajakFn = async (id: string) => {
  const response = await api2.delete(`/kodepajak/${id}`);
  return response.data;
};

export const updateKodePajakFn = async ({
  id,
  fields
}: UpdateKodePajakParams) => {
  const response = await api2.put(`/kodepajak/update/${id}`, fields);
  return response.data;
};
