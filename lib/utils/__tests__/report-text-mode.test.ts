import { hasMrtTemplate, textMrtNameFor } from '@/lib/utils/report-text-mode';

describe('textMrtNameFor', () => {
  it('menukar akhiran GRAFIS jadi TEXT', () => {
    expect(textMrtNameFor('LaporanHutangGRAFIS.mrt')).toBe(
      'LaporanHutangTEXT.mrt'
    );
  });

  it('menambah TEXT pada template tanpa akhiran GRAFIS', () => {
    expect(textMrtNameFor('LaporanDivisi.mrt')).toBe('LaporanDivisiTEXT.mrt');
  });

  it('membiarkan nama yang sudah berakhiran TEXT', () => {
    expect(textMrtNameFor('LaporanHutangTEXT.mrt')).toBe(
      'LaporanHutangTEXT.mrt'
    );
  });
});

describe('hasMrtTemplate', () => {
  const fetchMock = jest.fn();

  beforeEach(() => {
    fetchMock.mockReset();
    global.fetch = fetchMock as unknown as typeof fetch;
  });

  it('true kalau template-nya dijawab 200, dan dicek lewat HEAD', async () => {
    fetchMock.mockResolvedValue({ ok: true });

    await expect(hasMrtTemplate('AdaTEXT.mrt')).resolves.toBe(true);
    expect(fetchMock).toHaveBeenCalledWith('/reports/AdaTEXT.mrt', {
      method: 'HEAD'
    });
  });

  it('false kalau template-nya tidak ada (404)', async () => {
    fetchMock.mockResolvedValue({ ok: false });

    await expect(hasMrtTemplate('TidakAdaTEXT.mrt')).resolves.toBe(false);
  });

  it('false — bukan throw — kalau fetch-nya gagal', async () => {
    fetchMock.mockRejectedValue(new TypeError('Failed to fetch'));

    await expect(hasMrtTemplate('GagalTEXT.mrt')).resolves.toBe(false);
  });

  it('jawaban "ada" di-cache: pengecekan kedua tidak fetch lagi', async () => {
    fetchMock.mockResolvedValue({ ok: true });

    await hasMrtTemplate('CacheTEXT.mrt');
    await hasMrtTemplate('CacheTEXT.mrt');

    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it('jawaban "tidak ada" TIDAK di-cache: template baru langsung terdeteksi', async () => {
    // Template text-mode dibuat di designer saat tab grid masih terbuka; kalau
    // jawaban negatifnya ikut disimpan, tombol TEXT MODE baru muncul sesudah
    // halaman di-reload.
    fetchMock.mockResolvedValueOnce({ ok: false });
    await expect(hasMrtTemplate('BaruTEXT.mrt')).resolves.toBe(false);

    fetchMock.mockResolvedValueOnce({ ok: true });
    await expect(hasMrtTemplate('BaruTEXT.mrt')).resolves.toBe(true);

    expect(fetchMock).toHaveBeenCalledTimes(2);
  });
});
