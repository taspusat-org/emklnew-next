import { GetParams } from '../types/all.type';
import { IAllSandarKapal } from '../types/sandarkapal.type';
import { buildQueryParams } from '../utils';
import { api2 } from '../utils/AxiosInstance';
import { SandarKapalInput } from '../validations/sandarkapal.validation';

interface UpdateSandarKapalParams {
  id: string;
  fields: SandarKapalInput;
}

export const getSandarKapalFn = async (
  filters: GetParams = {},
  signal?: AbortSignal
): Promise<IAllSandarKapal> => {
  try {
    const queryParams = buildQueryParams(filters);

    const response = await api2.get('/sandarkapal', {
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

export const deleteSandarKapalFn = async (id: string) => {
  const response = await api2.delete(`/sandarkapal/${id}`);
  return response.data;
};

export const updateSandarKapalFn = async ({
  id,
  fields
}: UpdateSandarKapalParams) => {
  const response = await api2.put(`/sandarkapal/update/${id}`, fields);
  return response.data;
};

export const storeSandarKapalFn = async (fields: SandarKapalInput) => {
  const response = await api2.post(`/sandarkapal`, fields);
  return response.data;
};

// Print & Export memakai generateSandarKapalReportFn / generateSandarKapalExportFn
// (lib/apis/report.api.ts) lewat useReportPdfContext.
