import { render } from '@testing-library/react';
import TextModePaper from '@/components/custom-ui/TextModePaper';

const halaman = [['PT.TRANSPORINDO', 'KAS GANTUNG']];

describe('TextModePaper', () => {
  it('polos: kertas + isinya saja — tanpa nomor baris & penggaris kolom', () => {
    const { container } = render(
      <TextModePaper pages={halaman} linesPerPage={5} />
    );

    expect(container.querySelectorAll('.tmp-no')).toHaveLength(0);
    expect(container.querySelectorAll('.tmp-ruler')).toHaveLength(0);
    expect(container.textContent).toContain('PT.TRANSPORINDO');
  });

  it('polos: tinggi kertas tetap setinggi form, bukan sepanjang isinya', () => {
    const { container } = render(
      <TextModePaper pages={halaman} linesPerPage={5} />
    );

    expect(container.querySelectorAll('.tmp-row')).toHaveLength(5);
  });

  it('designer: nomor baris dan penggaris kolom ikut digambar', () => {
    const { container } = render(
      <TextModePaper pages={halaman} linesPerPage={5} penanda />
    );

    // 5 baris form + 2 baris penggaris (puluhan & satuan).
    expect(container.querySelectorAll('.tmp-ruler')).toHaveLength(2);
    expect(container.querySelectorAll('.tmp-no')).toHaveLength(7);
  });
});
