import { GetParams } from '../types/all.type';
import { IAllKapal, IKapal } from '../types/kapal.type';
import { buildQueryParams } from '../utils';
import { api, api2 } from '../utils/AxiosInstance';
import { KapalInput } from '../validations/kapal.validation';
import { MenuInput } from '../validations/menu.validation';

interface UpdateMenuParams {
  id: string;
  fields: KapalInput;
}

export const getKapalFn = async (
  filters: GetParams = {},
  signal?: AbortSignal
): Promise<IAllKapal> => {
  try {
    const queryParams = buildQueryParams(filters);
    const response = await api2.get('/kapal', {
      params: queryParams,
      signal
    });
    return response.data;
  } catch (error) {
    if (signal?.aborted) {
      throw new Error('Request was cancelled');
    }
    console.error('Error fetching Kapal:', error);
    throw new Error('Failed to fetch Kapal');
  }
};
export const deleteKapalFn = async (id: string): Promise<unknown> => {
  const response = await api2.delete(`/kapal/${id}`);
  return response.data;
};

export const updateKapalFn = async ({ id, fields }: UpdateMenuParams) => {
  const response = await api2.put(`/kapal/update/${id}`, fields);
  return response.data;
};

export const storeKapalFn = async (fields: KapalInput) => {
  const response = await api2.post('/kapal', fields);
  return response.data;
};
export const exportKapalFn = async (filters: any): Promise<any> => {
  try {
    const queryParams = buildQueryParams(filters);
    const response = await api2.get('/kapal/export', {
      params: queryParams,
      responseType: 'blob'
    });

    return response.data;
  } catch (error) {
    console.error('Error exporting data:', error);
    throw new Error('Failed to export data');
  }
};
