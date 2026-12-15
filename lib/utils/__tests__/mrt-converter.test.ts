/**
 * Converter-nya file JavaScript yang disalin apa adanya (lihat mrt-converter.js).
 * Tes ini bukan tes lengkap tiap tahapnya, tapi penjaga bahwa salinannya memang
 * bisa dipakai dari sisi TypeScript dan hasilnya masih sesuai kontrak yang
 * dipegang CustomPrintText: border ASCII, penanda @B/@K hilang dari cetakan,
 * lebar kolom tidak bergeser, dan kode ESC/P hanya muncul kalau diminta.
 */
import {
  buildPageLengthPreamble,
  convertReportText,
  cpiToZoomX,
  interleaveCpiPages
} from '@/lib/utils/mrt-converter';

const ESC = '\x1b';

describe('convertReportText', () => {
  it('menormalkan border Unicode Stimulsoft jadi ASCII', () => {
    const out = convertReportText('┌────┬────┐\n│ A  │ B  │\n└────┴────┘');

    expect(out).not.toMatch(/[─-╿]/);
    expect(out.split('\n')[1]).toContain('|');
  });

  it("styleMarkers 'strip' membuang @B tanpa menggeser kolom di kanannya", () => {
    // Penanda memakan 2 kolom di hasil export, jadi lebar yang dipakainya harus
    // dikembalikan ke jarak antar-field — bukan sekadar dihapus.
    const polos = convertReportText('|AB      |  123|', {
      styleMarkers: 'strip'
    });
    const bertanda = convertReportText('|@BAB    |  123|', {
      styleMarkers: 'strip'
    });

    expect(bertanda).not.toContain('@B');
    expect(bertanda).toBe(polos);
  });

  it("styleMarkers 'convert' memasang pasangan ESC E / ESC F di sekitar isinya", () => {
    const out = convertReportText('|@BAB    |  123|', {
      styleMarkers: 'convert'
    });

    expect(out).toBe(`|${ESC}EAB${ESC}F      |  123|`);
  });

  it('baris cadangan @K menjaga tinggi blok dan tidak ikut tercetak', () => {
    const out = convertReportText('TERBILANG: dua ribu\n@K\n\nTotal');

    expect(out).not.toContain('@K');
    // Isi 1 baris + 1 @K = blok tetap 2 baris, jadi 'Total' di baris ke-3.
    expect(out.split('\n')).toEqual(['TERBILANG: dua ribu', '  ', 'Total']);
  });

  it('tanpa linesPerPage tidak ada satu pun kode kontrol ESC/P', () => {
    expect(convertReportText('A\nB')).not.toContain(ESC);
  });

  it('dengan linesPerPage dibungkus preamble page length + reset', () => {
    const out = convertReportText('A\nB', { linesPerPage: 33 });

    expect(out.startsWith(buildPageLengthPreamble(33))).toBe(true);
    expect(out.endsWith(`${ESC}@`)).toBe(true);
  });
});

describe('cpiToZoomX', () => {
  it('17 CPI jadi condensed pica 17.14 (0.097 x CPI)', () => {
    expect(cpiToZoomX(17)).toBeCloseTo(1.6626, 4);
  });

  it('12 CPI elite', () => {
    expect(cpiToZoomX(12)).toBeCloseTo(1.164, 4);
  });
});

describe('interleaveCpiPages', () => {
  it('escapeCodes false menghasilkan teks bersih tanpa kode kontrol', () => {
    const out = interleaveCpiPages([{ cpi: 17, text: 'HAL 1' }], {
      escapeCodes: false,
      linesPerPage: 33
    });

    expect(out).toBe('HAL 1');
  });

  it('escapeCodes true menempel pitch per halaman + page length di depan', () => {
    const out = interleaveCpiPages([{ cpi: 17, text: 'HAL 1' }], {
      escapeCodes: true,
      linesPerPage: 33
    });

    expect(out.startsWith(buildPageLengthPreamble(33))).toBe(true);
    // ESC P + SI = pica + condensed (17 CPI).
    expect(out).toContain(`${ESC}P\x0f`);
  });
});
