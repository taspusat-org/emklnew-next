import { GetParams } from '../types/all.type';
import { IAllKaryawan, IKaryawan } from '../types/karyawan.type';
import { buildQueryParams } from '../utils';
import { api, api2 } from '../utils/AxiosInstance';
import { KaryawanInput } from '../validations/karyawan.validation';

interface UpdateMenuParams {
  id: string;
  fields: KaryawanInput;
}

export const getKaryawanFn = async (
  filters: GetParams = {},
  signal?: AbortSignal
): Promise<IAllKaryawan> => {
  try {
    const queryParams = buildQueryParams(filters);

    const response = await api2.get('/karyawan', {
      params: queryParams,
      signal
    });
    return response.data;
  } catch (error) {
    if (signal?.aborted) {
      throw new Error('Request was cancelled');
    }
    console.error('Error fetching Karyawan:', error);
    throw new Error('Failed to fetch Karyawan');
  }
};
export const deleteKaryawanFn = async (id: string): Promise<unknown> => {
  const response = await api2.delete(`/karyawan/${id}`);
  return response.data;
};

export const updateKaryawanFn = async ({ id, fields }: UpdateMenuParams) => {
  const response = await api2.put(`/karyawan/update/${id}`, fields);
  return response.data;
};

export const storeKaryawanFn = async (fields: KaryawanInput) => {
  const response = await api2.post('/karyawan', fields);
  return response.data;
};
export const exportKaryawanFn = async (filters: any): Promise<any> => {
  try {
    const queryParams = buildQueryParams(filters);
    const response = await api2.get('/karyawan/export', {
      params: queryParams,
      responseType: 'blob' // Pastikan respon dalam bentuk Blob
    });

    return response.data; // Return the Blob file from response
  } catch (error) {
    console.error('Error exporting data:', error);
    throw new Error('Failed to export data');
  }
};
