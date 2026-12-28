import { buildQueryParams } from '../utils';
import { GetParams } from '../types/all.type';
import { api2 } from '../utils/AxiosInstance';
import { IAllShipperProspek } from '../types/shipperprospek.type';
import { ShipperProspekInput } from '../validations/shipperprospek.validation';

interface UpdateShipperProspekParams {
  id: string;
  fields: ShipperProspekInput;
}

interface validationFields {
  aksi: string;
  value: number | string;
}

export const getShipperProspekFn = async (
  filters: GetParams = {},
  signal?: AbortSignal
): Promise<IAllShipperProspek> => {
  try {
    const queryParams = buildQueryParams(filters);

    const response = await api2.get('/shipperprospek', {
      params: queryParams,
      signal
    });

    return response.data;
  } catch (error) {
    if (signal?.aborted) {
      // Lempar ulang error ASLI, jangan dibungkus Error baru: membungkusnya
      // menghapus kode ERR_CANCELED sehingga pemanggil tidak bisa lagi
      // membedakan pembatalan yang disengaja (cancelPreviousRequest saat
      // filter/sort berganti) dari kegagalan sungguhan. Pola ini mengikuti
      // penerimaan.api.ts.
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

// Dipakai sebagai sumber LookUp shipper prospek (endpoint 'shipperprospek',
// isLookUp=true). JANGAN dihapus.
export const getAllShipperProspekFn = async (
  filters: GetParams = {}
): Promise<IAllShipperProspek> => {
  try {
    const queryParams = buildQueryParams(filters);
    const response = await api2.get('shipperprospek', { params: queryParams });

    return response.data;
  } catch (error) {
    console.error('Error fetching Shipper Prospek data:', error);
    throw new Error('Failed to fetch Shipper Prospek data');
  }
};

export const storeShipperProspekFn = async (fields: ShipperProspekInput) => {
  const response = await api2.post(`/shipperprospek`, fields);

  return response.data;
};

export const updateShipperProspekFn = async ({
  id,
  fields
}: UpdateShipperProspekParams) => {
  const response = await api2.put(`/shipperprospek/${id}`, fields);

  return response.data;
};

export const deleteShipperProspekFn = async (id: string) => {
  try {
    const response = await api2.delete(`shipperprospek/${id}`);

    return response;
  } catch (error) {
    console.error('Error deleting shipper prospek:', error);
    throw error;
  }
};

export const checkValidationShipperProspekFn = async (
  fields: validationFields
) => {
  const response = await api2.post(`/shipperprospek/check-validation`, fields);

  return response;
};
