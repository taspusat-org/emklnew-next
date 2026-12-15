import {
  parsePreviewLine,
  pecahHalamanTeks,
  textMrtNameFor
} from '@/lib/utils/report-text-mode';

const ESC = '\x1b';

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

describe('pecahHalamanTeks', () => {
  it('form feed memisahkan halaman', () => {
    expect(pecahHalamanTeks('A\nB\fC')).toEqual([['A', 'B'], ['C']]);
  });

  it('baris kosong di ujung halaman dibuang, di awal & tengah dipertahankan', () => {
    expect(pecahHalamanTeks('\nA\n\nB\n\n\n')).toEqual([['', 'A', '', 'B']]);
  });

  it('ekor ESC @ sesudah form feed terakhir bukan halaman', () => {
    expect(pecahHalamanTeks('A\f\x1b@')).toEqual([['A']]);
  });

  it('CR dari baris CRLF ikut dibuang', () => {
    expect(pecahHalamanTeks('A\r\nB')).toEqual([['A', 'B']]);
  });
});

describe('parsePreviewLine', () => {
  it('baris polos: satu potongan tanpa gaya, lebar = jumlah karakter', () => {
    const { segments, width } = parsePreviewLine('ABC 123');

    expect(width).toBe(7);
    expect(segments).toEqual([
      {
        text: 'ABC 123',
        bold: false,
        italic: false,
        underline: false,
        odd: false
      }
    ]);
  });

  it('ESC E / ESC F menebalkan hanya isi di antaranya', () => {
    const { segments, width } = parsePreviewLine(`a${ESC}EB${ESC}Fc`);

    expect(segments.map((s) => [s.text, s.bold])).toEqual([
      ['a', false],
      ['B', true],
      ['c', false]
    ]);
    // Kode ESC tidak memakan kolom cetak.
    expect(width).toBe(3);
  });

  it('ESC - 1 / ESC - 0 menyalakan dan mematikan garis bawah', () => {
    const { segments } = parsePreviewLine(`x${ESC}-\x01y${ESC}-\x00z`);

    expect(segments.map((s) => [s.text, s.underline])).toEqual([
      ['x', false],
      ['y', true],
      ['z', false]
    ]);
  });

  it('karakter kontrol dibuang dan tidak dihitung sebagai kolom', () => {
    expect(parsePreviewLine('A\x07B').width).toBe(2);
  });

  it('karakter di atas 0xFF jadi "?" — sama seperti saat byte dirakit', () => {
    const { segments, width } = parsePreviewLine('A─B');

    expect(segments.map((s) => s.text).join('')).toBe('A?B');
    expect(width).toBe(3);
  });

  it('preamble ESC @ / ESC 2 / ESC C n tidak menyisakan jejak di kertas', () => {
    // ESC C + chr(33) = page length 33 baris; byte parameternya ('!') tidak
    // boleh ikut tergambar di awal halaman.
    const { segments, width } = parsePreviewLine(
      `${ESC}@${ESC}2${ESC}C\x21ABC`
    );

    expect(segments.map((s) => s.text).join('')).toBe('ABC');
    expect(width).toBe(3);
  });

  it('karakter non-ASCII ditandai odd supaya kelihatan di layar', () => {
    const { segments } = parsePreviewLine('Aé');

    expect(segments.find((s) => s.text === 'é')?.odd).toBe(true);
    expect(segments.find((s) => s.text === 'A')?.odd).toBe(false);
  });
});
