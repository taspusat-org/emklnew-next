import { GetParams } from '@/lib/types/all.type';
import {
  IAkuntansiFilter,
  IAllAkuntansi,
  ICreateAkuntansiResponse,
  IUpdateAkuntansiResponse
} from '@/lib/types/akuntansi.type';
import { buildQueryParams } from '@/lib/utils';
import { api2 } from '@/lib/utils/AxiosInstance';
import { AkuntansiInput } from '@/lib/validations/akuntansi.validation';

/** State grid yang ikut dikirim supaya backend bisa menghitung posisi baris. */
export interface AkuntansiGridState {
  page?: number;
  limit?: number;
  search?: string;
  filters?: Partial<IAkuntansiFilter>;
  sortBy?: string;
  sortDirection?: 'asc' | 'desc';
}

export type AkuntansiPayload = AkuntansiInput & AkuntansiGridState;

interface UpdateAkuntansiParams {
  id: string;
  fields: AkuntansiPayload;
}

export const getAkuntansiFn = async (
  filters: GetParams = {},
  signal?: AbortSignal
): Promise<IAllAkuntansi> => {
  try {
    const response = await api2.get('/akuntansi', {
      params: buildQueryParams(filters),
      signal
    });
    return response.data;
  } catch {
    if (signal?.aborted) {
      throw new Error('Request was cancelled');
    }
    throw new Error('Failed to fetch akuntansi');
  }
};

export const deleteAkuntansiFn = async (id: string): Promise<unknown> => {
  const response = await api2.delete(`/akuntansi/${id}`);
  return response.data;
};

export const updateAkuntansiFn = async ({
  id,
  fields
}: UpdateAkuntansiParams): Promise<IUpdateAkuntansiResponse> => {
  const response = await api2.put(`/akuntansi/update/${id}`, fields);
  return response.data;
};

export const storeAkuntansiFn = async (
  fields: AkuntansiPayload
): Promise<ICreateAkuntansiResponse> => {
  const response = await api2.post('/akuntansi', fields);
  return response.data;
};

/** Export kecil (blob) untuk tombol export di halaman viewer laporan. */
export const exportAkuntansiFn = async (filters: GetParams): Promise<Blob> => {
  try {
    const response = await api2.get('/akuntansi/export', {
      params: buildQueryParams(filters),
      responseType: 'blob'
    });
    return response.data;
  } catch {
    throw new Error('Failed to export data');
  }
};
