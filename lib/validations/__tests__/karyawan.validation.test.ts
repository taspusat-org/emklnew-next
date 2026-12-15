import {
  KaryawanSchema,
  KaryawanInput
} from '@/lib/validations/karyawan.validation';

describe('Karyawan Schema Validation', () => {
  const validData: KaryawanInput = {
    jabatan_id: '1',
    kodeabsen: 'CONTOH KODEABSEN',
    karyawan_id: '1',
    nama: 'CONTOH NAMA',
    keterangan: 'CONTOH KETERANGAN',
    statusaktif: '1',
    absen_id: '1'
  };

  describe('Valid Data', () => {
    test('should validate complete valid data', () => {
      const result = KaryawanSchema.safeParse(validData);
      expect(result.success).toBe(true);
    });

    test('should validate data with all optional fields filled', () => {
      const result = KaryawanSchema.safeParse({
        ...validData,
        id: 'uuid-id',
        jabatan_id_text: 'TEKS JABATAN',
        karyawan_id_text: 'TEKS KARYAWAN',
        statusaktif_text: 'TEKS STATUSAKTIF'
      });
      expect(result.success).toBe(true);
    });

    test('should allow null for optional fields', () => {
      const result = KaryawanSchema.safeParse({
        ...validData,
        id: null,
        jabatan_id_text: null,
        karyawan_id_text: null,
        statusaktif_text: null
      });
      expect(result.success).toBe(true);
    });
  });

  describe('Type Validation', () => {
    test('should fail when kodeabsen is not a string', () => {
      const result = KaryawanSchema.safeParse({ ...validData, kodeabsen: 123 });
      expect(result.success).toBe(false);
    });

    test('should fail when relation id is a number instead of string', () => {
      const result = KaryawanSchema.safeParse({
        ...validData,
        jabatan_id: 1
      });
      expect(result.success).toBe(false);
    });
  });

  describe('Edge Cases', () => {
    test('should accept minimum valid values', () => {
      const result = KaryawanSchema.safeParse({
        ...validData,
        kodeabsen: 'A',
        nama: 'A',
        keterangan: 'A'
      });
      expect(result.success).toBe(true);
    });

    test('should accept special characters in string fields', () => {
      const result = KaryawanSchema.safeParse({
        ...validData,
        kodeabsen: 'A-B & Co. @#$%',
        nama: 'A-B & Co. @#$%',
        keterangan: 'A-B & Co. @#$%'
      });
      expect(result.success).toBe(true);
    });
  });
});
