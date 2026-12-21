import { GetParams } from '../types/all.type';
import {
  IAllPengembalianKasGantung,
  IAllPengembalianKasGantungDetail,
  IPengembalianKasGantungDetail,
  PengembalianKasGantungHeader
} from '../types/pengembaliankasgantung.type';
import { buildQueryParams } from '../utils';
import { api2 } from '../utils/AxiosInstance';
import { PengembalianKasGantungHeaderInput } from '../validations/pengembaliankasgantung.validation';
import {
  BuktiJobPayload,
  ExportBuktiJobPayload,
  ReportJobResponse
} from './report.api';

interface UpdateParams {
  id: string;
  fields: PengembalianKasGantungHeaderInput;
}
interface validationFields {
  aksi: 'EDIT' | 'DELETE';
  value: number | string;
}
export interface CheckValidationResult {
  status: 'success' | 'failed';
  message: string;
}

export const getPengembalianKasGantungHeaderFn = async (
  filters: GetParams = {},
  signal?: AbortSignal
): Promise<IAllPengembalianKasGantung> => {
  try {
    const queryParams = buildQueryParams(filters);

    const response = await api2.get('/pengembaliankasgantungheader', {
      params: queryParams,
      signal
    });

    return response.data;
  } catch (error) {
    if (signal?.aborted) {
      throw new Error('Request was cancelled');
    }
    // Error asli (AxiosError) diteruskan: pesan & status dari backend tetap
    // terbaca pemanggil, tidak ditukar `Error('Failed')`.
    throw error;
  }
};

/** Satu bukti: header + seluruh rinciannya. */
export const getPengembalianKasGantungHeaderByIdFn = async (
  id: string
): Promise<{
  data: PengembalianKasGantungHeader;
  details: IPengembalianKasGantungDetail[];
}> => {
  const response = await api2.get(`/pengembaliankasgantungheader/${id}`);
  return response.data;
};

export const getPengembalianKasGantungDetailFn = async (
  filters: GetParams = {},
  signal?: AbortSignal
): Promise<IAllPengembalianKasGantungDetail> => {
  const queryParams = buildQueryParams(filters);

  const response = await api2.get('/pengembaliankasgantungdetail', {
    params: queryParams,
    signal
  });

  return response.data;
};

export const storePengembalianKasGantungFn = async (
  fields: PengembalianKasGantungHeaderInput
) => {
  const response = await api2.post(`/pengembaliankasgantungheader`, fields);

  return response.data;
};

export const updatePengembalianKasGantungFn = async ({
  id,
  fields
}: UpdateParams) => {
  const response = await api2.put(
    `/pengembaliankasgantungheader/${id}`,
    fields
  );
  return response.data;
};

export const deletePengembalianKasGantung = async (id: string) => {
  const response = await api2.delete(`/pengembaliankasgantungheader/${id}`);
  return response.data;
};

/**
 * EDIT mengambil kunci edit (5 menit); DELETE ditolak bila bukti sedang diedit
 * pengguna lain. Grid memanggilnya sebelum membuka form.
 */
export const checkValidationPengembalianKasGantungFn = async (
  fields: validationFields
): Promise<CheckValidationResult> => {
  const response = await api2.post(
    `/pengembaliankasgantungheader/check-validation`,
    fields
  );
  return response.data;
};

/** Cetak bukti Pengembalian Kas Gantung di background — lihat report.api.ts. */
export const generatePengembalianKasGantungReportFn = async (
  payload: BuktiJobPayload
): Promise<ReportJobResponse> => {
  const response = await api2.post(
    '/pengembaliankasgantungheader/report',
    payload
  );
  return response.data;
};

/** Export Excel satu bukti pengembalian kas gantung + rinciannya (background job). */
export const generatePengembalianKasGantungExportFn = async (
  payload: ExportBuktiJobPayload
): Promise<ReportJobResponse> => {
  const response = await api2.post(
    '/pengembaliankasgantungheader/export',
    payload
  );
  return response.data;
};
