import { GetParams } from '@/lib/types/all.type';
import {
  IAllRelasi,
  ICreateRelasiResponse,
  IRelasiFilter,
  IUpdateRelasiResponse
} from '@/lib/types/relasi.type';
import { buildQueryParams } from '@/lib/utils';
import { api2 } from '@/lib/utils/AxiosInstance';
import { RelasiInput } from '@/lib/validations/relasi.validation';

/** State grid yang ikut dikirim supaya backend bisa menghitung posisi baris. */
export interface RelasiGridState {
  page?: number;
  limit?: number;
  search?: string;
  filters?: Partial<IRelasiFilter>;
  sortBy?: string;
  sortDirection?: 'asc' | 'desc';
}

export type RelasiPayload = RelasiInput & RelasiGridState;

interface UpdateRelasiParams {
  id: string;
  fields: RelasiPayload;
}

// Dipakai juga oleh lookup relasi di modul lain (cek type === 'local').
export const getRelasiFn = async (
  filters: GetParams = {},
  signal?: AbortSignal
): Promise<IAllRelasi> => {
  try {
    const response = await api2.get('/relasi', {
      params: buildQueryParams(filters),
      signal
    });
    return response.data;
  } catch {
    if (signal?.aborted) {
      throw new Error('Request was cancelled');
    }
    throw new Error('Failed to fetch relasi');
  }
};

export const deleteRelasiFn = async (id: string): Promise<unknown> => {
  const response = await api2.delete(`/relasi/${id}`);
  return response.data;
};

export const updateRelasiFn = async ({
  id,
  fields
}: UpdateRelasiParams): Promise<IUpdateRelasiResponse> => {
  const response = await api2.put(`/relasi/update/${id}`, fields);
  return response.data;
};

export const storeRelasiFn = async (
  fields: RelasiPayload
): Promise<ICreateRelasiResponse> => {
  const response = await api2.post('/relasi', fields);
  return response.data;
};

/** Export kecil (blob) untuk tombol export di halaman viewer laporan. */
export const exportRelasiFn = async (filters: GetParams): Promise<Blob> => {
  try {
    const response = await api2.get('/relasi/export', {
      params: buildQueryParams(filters),
      responseType: 'blob'
    });
    return response.data;
  } catch {
    throw new Error('Failed to export data');
  }
};
