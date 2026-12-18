import * as mod from '@/lib/validations/statusjob.validation';
import { runModuleSchemaContract } from '@/lib/test-utils/schemaContract';

runModuleSchemaContract('statusjob', mod);

const { statusJobHeaderSchema, statusJobDetailSchema } = mod;

const detail = {
  id: '',
  job: '0191f0a0-0000-7000-8000-000000000001',
  job_nama: 'JOB-001',
  keterangan: 'MASUK GUDANG PAGI'
};

const header = {
  tglstatus: '17-12-2026',
  jenisorder_id: '0191f0a0-0000-7000-8000-0000000000aa',
  statusjob: '0191f0a0-0000-7000-8000-0000000000bb',
  details: [detail]
};

describe('statusjob validation — aturan khusus', () => {
  it('menerima header lengkap dengan id teks (uuid)', () => {
    expect(statusJobHeaderSchema.safeParse(header).success).toBe(true);
  });

  it('baris baru boleh membawa id kosong atau null', () => {
    expect(statusJobDetailSchema.safeParse({ ...detail, id: '' }).success).toBe(
      true
    );
    expect(
      statusJobDetailSchema.safeParse({ ...detail, id: null }).success
    ).toBe(true);
  });

  it('menolak id angka (era MSSQL) pada job', () => {
    expect(
      statusJobDetailSchema.safeParse({ ...detail, job: 12 }).success
    ).toBe(false);
  });

  it.each(['tglstatus', 'jenisorder_id', 'statusjob'] as const)(
    'menolak %s kosong atau hanya spasi',
    (field) => {
      expect(
        statusJobHeaderSchema.safeParse({ ...header, [field]: '' }).success
      ).toBe(false);
      expect(
        statusJobHeaderSchema.safeParse({ ...header, [field]: '   ' }).success
      ).toBe(false);
    }
  );

  it('keterangan detail wajib: kosong dan spasi saja ditolak', () => {
    expect(
      statusJobDetailSchema.safeParse({ ...detail, keterangan: '' }).success
    ).toBe(false);
    const spaces = statusJobDetailSchema.safeParse({
      ...detail,
      keterangan: '    '
    });
    expect(spaces.success).toBe(false);
    if (!spaces.success) {
      expect(spaces.error.issues[0].path).toEqual(['keterangan']);
    }
  });

  it('job detail wajib diisi', () => {
    expect(
      statusJobDetailSchema.safeParse({ ...detail, job: '' }).success
    ).toBe(false);
    expect(
      statusJobDetailSchema.safeParse({ ...detail, job: '  ' }).success
    ).toBe(false);
  });

  it('detail minimal 1 baris', () => {
    const result = statusJobHeaderSchema.safeParse({ ...header, details: [] });
    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.error.issues[0].message).toBe('DETAIL MINIMAL 1 BARIS');
    }
  });

  it('galat baris detail menunjuk path details.<index>.<field>', () => {
    const result = statusJobHeaderSchema.safeParse({
      ...header,
      details: [detail, { ...detail, keterangan: '' }]
    });
    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.error.issues[0].path).toEqual(['details', 1, 'keterangan']);
    }
  });

  it('field tampilan (tglorder, nocontainer, ...) boleh kosong atau null', () => {
    const result = statusJobDetailSchema.safeParse({
      ...detail,
      tglorder: null,
      nocontainer: null,
      noseal: '',
      shipper_id: '',
      lokasistuffing: null
    });
    expect(result.success).toBe(true);
  });
});
