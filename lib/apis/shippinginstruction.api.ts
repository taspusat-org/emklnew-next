import { buildQueryParams } from '../utils';
import { GetParams } from '../types/all.type';
import { api2 } from '../utils/AxiosInstance';
import {
  IAllShippingInstruction,
  IAllShippingInstructionDetail,
  IAllShippingInstructionDetailRincian
} from '../types/shippingIntruction.type';
import { shippingInstructionHeaderInput } from '../validations/shippinginstruction.validation';

interface UpdateShippingInstructionParams {
  id: string;
  fields: shippingInstructionHeaderInput;
}

interface validationFields {
  aksi: string;
  value: number | string;
}

export const getAllShippingInstructionHeaderFn = async (
  filters: GetParams = {},
  signal?: AbortSignal
): Promise<IAllShippingInstruction> => {
  try {
    const queryParams = buildQueryParams(filters);
    const response = await api2.get('shippinginstruction', {
      params: queryParams,
      signal
    });

    return response.data;
  } catch (error) {
    if (signal?.aborted) {
      // Lempar ulang error ASLI, jangan dibungkus Error baru: membungkusnya
      // menghapus kode ERR_CANCELED sehingga pemanggil tidak bisa lagi
      // membedakan pembatalan yang disengaja (cancelPreviousRequest saat
      // filter/sort/search berganti) dari kegagalan sungguhan. Pola ini
      // mengikuti penerimaan.api.ts.
      throw error;
    }
    // Jangan pakai console.error di sini. AxiosInstance sudah menangani &
    // mencatat network error (sebagai console.warn) + menampilkan offline
    // overlay. Memanggil console.error akan memunculkan overlay merah
    // "Console Error" Next.js untuk error yang sebenarnya sudah ditangani
    // (mis. saat backend port 5004 belum siap / sedang restart). Lempar ulang
    // error aslinya supaya react-query tetap punya konteks status/response.
    throw error;
  }
};

export const getShippingInstructionDetailFn = async (
  id: string,
  filters: GetParams = {}
): Promise<IAllShippingInstructionDetail> => {
  const queryParams = buildQueryParams(filters);
  const response = await api2.get(`/shippinginstructiondetail/${id}`, {
    params: queryParams
  });

  return response.data;
};

export const getShippingInstructionDetailRincianFn = async (
  id: string,
  filters: GetParams = {}
): Promise<IAllShippingInstructionDetailRincian> => {
  const queryParams = buildQueryParams(filters);
  const response = await api2.get(`/shippinginstructiondetailrincian/${id}`, {
    params: queryParams
  });

  return response.data;
};

export const getShippingInstructionByIdFn = async (id: string) => {
  try {
    const response = await api2.get(`/shippinginstruction/${id}`);

    return response.data;
  } catch (error) {
    console.error('Error fetching Shipping Instruction By Id data :', error);
    throw new Error('Failed to fetch Shipping Instruction by id data');
  }
};

export const storeShippingInstructionFn = async (
  fields: shippingInstructionHeaderInput
) => {
  const response = await api2.post(`/shippinginstruction`, fields);
  return response.data;
};

export const updateShippingInstructionFn = async ({
  id,
  fields
}: UpdateShippingInstructionParams) => {
  const response = await api2.put(`/shippinginstruction/${id}`, fields);
  return response.data;
};

export const deleteShippingInstructionFn = async (id: string) => {
  try {
    const response = await api2.delete(`shippinginstruction/${id}`);

    return response;
  } catch (error) {
    console.error('Error deleting shipping instruction in api fe:', error);
    throw error;
  }
};

export const checkValidationShippingInstructionFn = async (
  fields: validationFields
) => {
  const response = await api2.post(
    `/shippinginstruction/check-validation`,
    fields
  );

  return response;
};

export const exportShippingInstructionFn = async (id: string): Promise<any> => {
  try {
    const response = await api2.get(`/shippinginstruction/export/${id}`, {
      responseType: 'blob' // Pastikan respon dalam bentuk Blob
    });

    return response.data; // Return the Blob file from response
  } catch (error) {
    console.error('Error exporting data shipping instruction:', error);
    throw new Error('Failed to export data shipping instruction');
  }
};
