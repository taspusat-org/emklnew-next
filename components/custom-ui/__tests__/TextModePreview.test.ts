import { parsePreviewLine } from '@/components/custom-ui/TextModePreview';

const ESC = '\x1b';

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

  it('karakter non-ASCII ditandai odd supaya kelihatan di layar', () => {
    const { segments } = parsePreviewLine('Aé');

    expect(segments.find((s) => s.text === 'é')?.odd).toBe(true);
    expect(segments.find((s) => s.text === 'A')?.odd).toBe(false);
  });
});
