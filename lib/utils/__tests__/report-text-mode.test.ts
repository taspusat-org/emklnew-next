import { textMrtNameFor } from '@/lib/utils/report-text-mode';

/**
 * Konvensi ini dipakai DUA kali: di sini untuk membangun URL designer, dan di
 * backend (report-job.service.ts) untuk memutuskan ada/tidaknya text mode.
 * Keduanya harus menghasilkan nama yang sama persis.
 */
describe('textMrtNameFor', () => {
  it('template tanpa akhiran GRAFIS cukup ditambahi TEXT', () => {
    expect(textMrtNameFor('LaporanKasGantung.mrt')).toBe(
      'LaporanKasGantungTEXT.mrt'
    );
  });

  it('akhiran GRAFIS ditukar jadi TEXT', () => {
    expect(textMrtNameFor('LaporanHutangGRAFIS.mrt')).toBe(
      'LaporanHutangTEXT.mrt'
    );
  });

  it('nama yang sudah berakhiran TEXT dibiarkan', () => {
    expect(textMrtNameFor('LaporanHutangTEXT.mrt')).toBe(
      'LaporanHutangTEXT.mrt'
    );
  });
});
