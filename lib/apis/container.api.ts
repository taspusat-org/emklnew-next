import { GetParams } from '../types/all.type';
import { IAllContainer } from '../types/container.type';
import { buildQueryParams } from '../utils';
import { api2 } from '../utils/AxiosInstance';
import { ContainerInput } from '../validations/container.validation';

interface UpdateContainerParams {
  id: string;
  fields: ContainerInput;
}

export const getContainerFn = async (
  filters: GetParams = {},
  signal?: AbortSignal
): Promise<IAllContainer> => {
  try {
    const queryParams = buildQueryParams(filters);

    const response = await api2.get('/container', {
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

export const deleteContainerFn = async (id: string) => {
  const response = await api2.delete(`/container/${id}`);
  return response.data;
};

export const updateContainerFn = async ({
  id,
  fields
}: UpdateContainerParams) => {
  const response = await api2.put(`/container/update/${id}`, fields);
  return response.data;
};

export const storeContainerFn = async (fields: ContainerInput) => {
  const response = await api2.post(`/container`, fields);
  return response.data;
};

/** Export sinkron lama (GET /container/export); masih dipakai viewer STTB. */
export const exportContainerFn = async (filters: GetParams): Promise<Blob> => {
  try {
    const queryParams = buildQueryParams(filters);
    const response = await api2.get('/container/export', {
      params: queryParams,
      responseType: 'blob'
    });

    return response.data;
  } catch (error) {
    console.error('Error exporting data:', error);
    throw new Error('Failed to export data');
  }
};
