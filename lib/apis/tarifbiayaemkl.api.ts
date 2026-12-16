import { GetParams } from '../types/all.type';
import { IAllTarifbiayaemkl } from '../types/tarifbiayaemkl.type';
import { buildQueryParams } from '../utils';
import { api2 } from '../utils/AxiosInstance';
import { TarifbiayaemklInput } from '../validations/tarifbiayaemkl.validation';

interface UpdateTarifbiayaemklParams {
  id: string;
  fields: TarifbiayaemklInput;
}

export const getTarifbiayaemklFn = async (
  filters: GetParams = {},
  signal?: AbortSignal
): Promise<IAllTarifbiayaemkl> => {
  try {
    const queryParams = buildQueryParams(filters);

    const response = await api2.get('/tarifbiayaemkl', {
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

export const storeTarifbiayaemklFn = async (fields: TarifbiayaemklInput) => {
  const response = await api2.post(`/tarifbiayaemkl`, fields);
  return response.data;
};

export const deleteTarifbiayaemklFn = async (id: string) => {
  const response = await api2.delete(`/tarifbiayaemkl/${id}`);
  return response.data;
};

export const updateTarifbiayaemklFn = async ({
  id,
  fields
}: UpdateTarifbiayaemklParams) => {
  const response = await api2.put(`/tarifbiayaemkl/update/${id}`, fields);
  return response.data;
};
