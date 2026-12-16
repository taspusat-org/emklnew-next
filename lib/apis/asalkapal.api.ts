import { GetParams } from '@/lib/types/all.type';
import {
  IAllAsalKapal,
  IAsalKapalFilter,
  ICreateAsalKapalResponse,
  IUpdateAsalKapalResponse
} from '@/lib/types/asalkapal.type';
import { buildQueryParams } from '@/lib/utils';
import { api2 } from '@/lib/utils/AxiosInstance';
import { AsalKapalInput } from '@/lib/validations/asalkapal.validation';

/** State grid yang ikut dikirim supaya backend bisa menghitung posisi baris. */
export interface AsalKapalGridState {
  page?: number;
  limit?: number;
  search?: string;
  filters?: Partial<IAsalKapalFilter>;
  sortBy?: string;
  sortDirection?: 'asc' | 'desc';
}

export type AsalKapalPayload = AsalKapalInput & AsalKapalGridState;

interface UpdateAsalKapalParams {
  id: string;
  fields: AsalKapalPayload;
}

export const getAsalKapalFn = async (
  filters: GetParams = {},
  signal?: AbortSignal
): Promise<IAllAsalKapal> => {
  try {
    const response = await api2.get('/asalkapal', {
      params: buildQueryParams(filters),
      signal
    });
    return response.data;
  } catch {
    if (signal?.aborted) {
      throw new Error('Request was cancelled');
    }
    throw new Error('Failed to fetch asal kapal');
  }
};

export const deleteAsalKapalFn = async (id: string): Promise<unknown> => {
  const response = await api2.delete(`/asalkapal/${id}`);
  return response.data;
};

export const updateAsalKapalFn = async ({
  id,
  fields
}: UpdateAsalKapalParams): Promise<IUpdateAsalKapalResponse> => {
  const response = await api2.put(`/asalkapal/update/${id}`, fields);
  return response.data;
};

export const storeAsalKapalFn = async (
  fields: AsalKapalPayload
): Promise<ICreateAsalKapalResponse> => {
  const response = await api2.post('/asalkapal', fields);
  return response.data;
};

/** Export kecil (blob) untuk tombol export di halaman viewer laporan. */
export const exportAsalKapalFn = async (filters: GetParams): Promise<Blob> => {
  try {
    const response = await api2.get('/asalkapal/export', {
      params: buildQueryParams(filters),
      responseType: 'blob'
    });
    return response.data;
  } catch {
    throw new Error('Failed to export data');
  }
};
