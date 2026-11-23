import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import fs from 'fs';
import path from 'path';
import { authOptions } from '@/lib/utils/options';

/**
 * Simpan template .mrt hasil designer ke `public/reports/`.
 *
 * Dipakai halaman /reports/designer: designer Stimulsoft di browser cuma bisa
 * menyimpan ke file unduhan, padahal template harus mendarat di folder yang
 * dibaca report (`/reports/<Nama>.mrt`) supaya langsung ikut dipakai cetak.
 *
 * Route di bawah /api TIDAK dilewati proxy.ts (matcher-nya mengecualikan
 * `api`), jadi sesinya diperiksa di sini — endpoint ini menulis file ke server,
 * tidak boleh terbuka tanpa login.
 */

const REPORTS_DIR = () => path.join(process.cwd(), 'public', 'reports');

// Template .mrt terbesar di repo ini ~65 KB; 5 MB sudah sangat longgar dan
// menutup kiriman raksasa yang cuma menghabiskan disk.
const MAX_BYTES = 5 * 1024 * 1024;

export async function POST(req: Request) {
  const session = await getServerSession(authOptions);
  if (!session) {
    return NextResponse.json({ message: 'Unauthorized' }, { status: 401 });
  }

  try {
    const body: { name?: string; content?: string } = await req.json();
    const { name, content } = body;

    if (!name || typeof content !== 'string') {
      return NextResponse.json(
        { message: 'Field "name" dan "content" wajib diisi.' },
        { status: 400 }
      );
    }

    // Tolak path traversal: nama file saja, dan harus .mrt.
    const safeName = path.basename(name);
    if (safeName !== name || !safeName.toLowerCase().endsWith('.mrt')) {
      return NextResponse.json(
        { message: `Nama template tidak valid: "${name}".` },
        { status: 400 }
      );
    }

    if (Buffer.byteLength(content, 'utf-8') > MAX_BYTES) {
      return NextResponse.json(
        { message: 'Isi template melebihi batas 5 MB.' },
        { status: 413 }
      );
    }

    const dir = REPORTS_DIR();
    if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });

    const target = path.join(dir, safeName);
    // Template lama disimpan sekali sebagai .bak sebelum ditimpa: mendesain
    // text-mode itu coba-coba, dan kehilangan versi sebelumnya mahal.
    if (fs.existsSync(target)) {
      fs.copyFileSync(target, `${target}.bak`);
    }
    fs.writeFileSync(target, content, 'utf-8');

    return NextResponse.json(
      { message: 'Template tersimpan', name: safeName },
      { status: 200 }
    );
  } catch (error) {
    console.error('Error saving report template:', error);
    return NextResponse.json(
      { message: 'Gagal menyimpan template' },
      { status: 500 }
    );
  }
}
