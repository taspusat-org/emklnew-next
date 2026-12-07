import { buildQueryParams } from '../utils';
import { GetParams } from '../types/all.type';
import { api2 } from '../utils/AxiosInstance';
import { panjarHeaderInput } from '../validations/panjarheader.validation';
import {
  IAllPanjarHeader,
  IAllPanjarMuatanDetail
} from '../types/panjarheader.type';

interface UpdatePanjarHeaderParams {
  id: string;
  fields: panjarHeaderInput;
}

interface validationFields {
  aksi: 'EDIT' | 'DELETE';
  value: number | string;
}

export const getAllPanjarHeaderFn = async (
  filters: GetParams = {},
  signal?: AbortSignal
): Promise<IAllPanjarHeader> => {
  try {
    const queryParams = buildQueryParams(filters);
    const response = await api2.get('/panjarheader', {
      params: queryParams,
      signal
    });

    return response.data;
  } catch (error) {
    // Jika error karena abort, jangan log sebagai error
    if (signal?.aborted) {
      throw new Error('Request was cancelled');
    }
    console.error('Error fetching Panjar Header data:', error);
    throw new Error('Failed to fetch Panjar Header data');
  }
};

/**
 * Detail satu panjar: GET /panjarmuatandetail?panjar_id=<id header>. Tanpa
 * limit = semua rincian (dipakai form edit).
 */
export const getPanjarMuatanDetailFn = async (
  id: string,
  filters: GetParams = {},
  signal?: AbortSignal
): Promise<IAllPanjarMuatanDetail> => {
  const queryParams = buildQueryParams(filters);
  const response = await api2.get('/panjarmuatandetail', {
    params: { ...queryParams, panjar_id: id },
    signal
  });

  return response.data;
};

export const storePanjarHeaderFn = async (fields: panjarHeaderInput) => {
  const response = await api2.post(`/panjarheader`, fields);
  return response.data;
};

export const updatePanjarHeaderFn = async ({
  id,
  fields
}: UpdatePanjarHeaderParams) => {
  const response = await api2.put(`/panjarheader/${id}`, fields);
  return response.data;
};

export const deletePanjarHeaderFn = async (id: string) => {
  const response = await api2.delete(`/panjarheader/${id}`);
  return response.data;
};

/** EDIT mengambil kunci edit (5 menit); DELETE ditolak bila dikunci user lain. */
export const checkValidationPanjarHeaderFn = async (
  fields: validationFields
) => {
  const response = await api2.post(`/panjarheader/check-validation`, fields);

  return response;
};
