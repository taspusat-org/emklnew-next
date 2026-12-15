import { GetParams } from '../types/all.type';
import { IAllDaftarBank } from '../types/daftarbank.type';
import { buildQueryParams } from '../utils';
import { api2 } from '../utils/AxiosInstance';
import { DaftarBankInput } from '../validations/daftarbank.validation';

interface UpdateDaftarBankParams {
  id: string;
  fields: DaftarBankInput;
}

export const getDaftarBankFn = async (
  filters: GetParams = {},
  signal?: AbortSignal
): Promise<IAllDaftarBank> => {
  try {
    const queryParams = buildQueryParams(filters);

    const response = await api2.get('/daftarbank', {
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

export const storeDaftarBankFn = async (fields: DaftarBankInput) => {
  const response = await api2.post(`/daftarbank`, fields);
  return response.data;
};

export const deleteDaftarBankFn = async (id: string) => {
  const response = await api2.delete(`/daftarbank/${id}`);
  return response.data;
};

export const updateDaftarBankFn = async ({
  id,
  fields
}: UpdateDaftarBankParams) => {
  const response = await api2.put(`/daftarbank/update/${id}`, fields);
  return response.data;
};
