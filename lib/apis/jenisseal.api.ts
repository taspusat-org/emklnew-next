import { GetParams } from '../types/all.type';
import { IAllJenisseal, IJenisseal } from '../types/jenisseal.type';
import { buildQueryParams } from '../utils';
import { api, api2 } from '../utils/AxiosInstance';
import { JenissealInput } from '../validations/jenisseal.validation';
import { MenuInput } from '../validations/menu.validation';

interface UpdateMenuParams {
  id: string;
  fields: JenissealInput;
}

interface validationFields {
  aksi: string;
  value: number | string;
}

export const getJenissealFn = async (
  filters: GetParams = {},
  signal?: AbortSignal
): Promise<IAllJenisseal> => {
  try {
    const queryParams = buildQueryParams(filters);

    const response = await api2.get('/jenisseal', {
      params: queryParams,
      signal
    });

    return response.data;
  } catch (error) {
    if (signal?.aborted) {
      throw new Error('Request was cancelled');
    }
    console.error('Error fetching Jenis seal:', error);
    throw error;
  }
};
export const deleteJenissealFn = async (id: string): Promise<unknown> => {
  const response = await api2.delete(`/jenisseal/${id}`);
  return response.data;
};

export const updateJenissealFn = async ({ id, fields }: UpdateMenuParams) => {
  const response = await api2.put(`/jenisseal/update/${id}`, fields);
  return response.data;
};

export const storeJenissealFn = async (fields: JenissealInput) => {
  const response = await api2.post('/jenisseal', fields);
  return response.data;
};
export const exportJenissealFn = async (filters: any): Promise<any> => {
  try {
    const queryParams = buildQueryParams(filters);
    const response = await api2.get('/jenisseal/export', {
      params: queryParams,
      responseType: 'blob'
    });

    return response.data;
  } catch (error) {
    console.error('Error exporting data:', error);
    throw new Error('Failed to export data');
  }
};
