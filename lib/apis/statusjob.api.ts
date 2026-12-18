import { buildQueryParams } from '../utils';
import { GetParams } from '../types/all.type';
import { api2 } from '../utils/AxiosInstance';
import {
  IAllStatusJob,
  IAllStatusJobMasukGudang
} from '../types/statusJob.type';
import { statusJobHeaderInput } from '../validations/statusjob.validation';

/** Satu kelompok status job; tanggal DD-MM-YYYY. */
export interface StatusJobGroupKey {
  tglstatus: string;
  jenisorder_id: string;
  statusjob: string;
}

interface UpdateStatusJobParams {
  tglstatus: string;
  fields: statusJobHeaderInput;
}

interface validationFields extends StatusJobGroupKey {
  aksi: 'EDIT' | 'DELETE';
}

export const getAllStatusJobFn = async (
  filters: GetParams = {},
  signal?: AbortSignal
): Promise<IAllStatusJob> => {
  try {
    const queryParams = buildQueryParams(filters);
    const response = await api2.get('/statusjob', {
      params: queryParams,
      signal
    });

    return response.data;
  } catch (error) {
    // Jika error karena abort, jangan log sebagai error
    if (signal?.aborted) {
      throw new Error('Request was cancelled');
    }
    throw new Error('Failed to fetch Status Job data');
  }
};

/** Job-job pada satu tanggal (DD-MM-YYYY), disaring jenis order & jenis status. */
export const getStatusJobMasukGudangByTglStatusFn = async (
  tglstatus: string,
  filters: GetParams = {},
  signal?: AbortSignal
): Promise<IAllStatusJobMasukGudang> => {
  try {
    const queryParams = buildQueryParams(filters);
    const response = await api2.get(`/statusjob/detail/${tglstatus}`, {
      params: queryParams,
      signal
    });

    return response.data;
  } catch (error) {
    if (signal?.aborted) {
      throw new Error('Request was cancelled');
    }
    throw new Error('Failed to fetch Status Job data');
  }
};

export const storeStatusJobFn = async (fields: statusJobHeaderInput) => {
  const response = await api2.post('/statusjob', fields);

  return response.data;
};

export const updateStatusJobFn = async ({
  tglstatus,
  fields
}: UpdateStatusJobParams) => {
  const response = await api2.put(`/statusjob/${tglstatus}`, fields);

  return response.data;
};

export const deleteStatusJobFn = async ({
  tglstatus,
  jenisorder_id,
  statusjob
}: StatusJobGroupKey) => {
  const response = await api2.delete(`/statusjob/${tglstatus}`, {
    data: { jenisorder_id, statusjob }
  });

  return response.data;
};

/** EDIT mengambil kunci edit (5 menit); DELETE ditolak bila dikunci user lain. */
export const checkValidationStatusJobFn = async (fields: validationFields) => {
  const response = await api2.post('/statusjob/check-validation', fields);

  return response;
};
