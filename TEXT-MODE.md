# TEXT MODE (cetak dot-matrix) — panduan lintas repo

Baca file ini **sebelum menyentuh apa pun yang berhubungan dengan text mode**,
pratinjau cetak, template `*TEXT.mrt`, Print Agent, atau `mrt-converter`.
Fitur ini melintasi dua repo:

| Repo                      | Perannya                                                                                              |
| ------------------------- | ----------------------------------------------------------------------------------------------------- |
| `emklnew-nest` (backend)  | Menyimpan SEMUA template `.mrt` dan merakit byte ESC/P-nya. Lihat `TEXT-MODE.md` di repo itu.         |
| `emklnew-next` (frontend) | Menampilkan tab Grafis/Text di viewer, mengirim ke Print Agent, dan menyediakan designer + pratinjau. |

## Apa itu text mode

Mencetak ke printer **dot-matrix** dengan mengirim karakter + kode ESC/P
langsung, bukan raster grafis. Hasilnya cepat dan presisi di form pra-cetak
(continuous form 8,5 x 5,5 inci), yang tidak bisa dicapai dengan mencetak PDF.

Browser tidak bisa mengirim RAW ke printer, jadi perantaranya **Print Agent** —
`rawprint.exe --serve` di `127.0.0.1:17777` pada PC operator (program Go
`text-mode-go`, di luar kedua repo ini).

## Aturan yang tidak bisa dinegosiasikan

1. **Template `.mrt` hanya ada di backend** (`emklnew-nest/reports/`). Frontend
   tidak lagi menyimpan `.mrt` untuk modul yang memakai job report.
2. **Nama template TEXT lewat konvensi, tidak pernah didaftarkan.**
   `LaporanKasGantung.mrt` → `LaporanKasGantungTEXT.mrt`. Implementasinya ada
   dua dan harus menghasilkan nama yang sama: `textMrtNameFor` di
   `lib/utils/report-text-mode.ts` (frontend) dan di
   `src/common/report/report-job.service.ts` (backend).
3. **Modul tidak menyebut text mode sama sekali.** Grid memanggil
   `generateReport` seperti biasa; begitu file `<nama>TEXT.mrt` ada di backend,
   tab Text Mode muncul sendiri. Ini inti "tinggal pakai"-nya — jangan
   kembalikan ke pendaftaran manual per modul.
4. **Satu karakter = satu byte.** Byte cetak tidak boleh di-encode UTF-8:
   satu karakter di atas 0x7F menggeser seluruh kolom sesudahnya dan membuat
   cetakan meleset dari form. Karakter di atas 0xFF diganti `?`.
5. **`mrt-converter.js` punya DUA salinan yang harus byte-identik**
   (`emklnew-next/lib/utils/mrt-converter.js` dan
   `emklnew-nest/src/common/report/mrt-converter.js`). Kalau salah satu diubah,
   salin ulang seluruh file dan naikkan `MRT_CONVERTER_VERSION` di keduanya.
   Verifikasi: `diff` kedua file harus kosong.

## Alur lengkap

```
Grid: generateReport({ mrtName: 'LaporanKasGantung.mrt', id, judullaporan })
        -> POST /kasgantungheader/report            -> { jobId }

Backend ReportJobService:
  1. loadReportData(id)                              -> { data, detail }
  2. kalau LaporanKasGantungTEXT.mrt ADA:
       render sekali + export Text + mrt-converter   -> .txt ESC/P
       (LaporanKasGantung.mrt BELUM dirender)
     kalau tidak ada:
       render LaporanKasGantung.mrt                  -> PDF grafis
  3. socket /report event report:progress status done:
       { downloadUrl, textUrl?, paperWidthMm?, paperHeightMm?,
         linesPerPage?, cpi? }

Frontend useReportPdf: unduh .txt (atau PDF kalau textUrl tidak ada)
  -> ReportPdfViewer: tab Grafis | Text (hanya kalau textUrl ada, default Text)
  Grafis -> unduh downloadUrl saat tabnya pertama dibuka; di situlah backend
            merender PDF-nya -> @react-pdf-viewer + HeaderPdfViewer
  Text   -> ReportTextViewer: kertas grid karakter digambar dari .txt itu
            juga, jadi yang dilihat = yang dicetak. Print -> Print Agent.
```

Text mode TIDAK punya PDF sendiri. Dulu ada (`textPdfUrl`): backend merender
template TEXT dua kali, sekali jadi PDF untuk dilihat dan sekali jadi .txt
untuk dicetak — dua berkas yang bisa berbeda isi, dan satu render Stimulsoft
terbuang. Sekarang yang tampil di tab Text adalah .txt-nya sendiri, digambar
sebagai grid karakter oleh `TextModePaper`.

## Penanda di dalam template `.mrt`

Export Text Stimulsoft menghasilkan teks polos — atribut font tidak ikut. Jadi
niat desain dititipkan sebagai teks biasa di isi komponen Text:

| Penanda        | Arti                                                                |
| -------------- | ------------------------------------------------------------------- |
| `@B` `@I` `@U` | tebal / miring / garis bawah, mis. `@B{data.nobukti}`               |
| `@K`           | baris cadangan: `{data.terbilang}\n@K` = komponen SELALU 2 baris    |
| `@T`           | titik sisip tambalan halaman (lihat komentar di `mrt-converter.js`) |

Converter membuang penandanya lalu MENGEMBALIKAN lebar yang tadi dipakainya ke
jarak antar-field, supaya teks mendarat di kolom yang sama persis seperti kalau
penanda tidak pernah ditulis. Jangan ganti ini dengan sekadar menghapus
penanda — kolomnya akan bergeser.

## Designer template (khusus mode dev)

**Tidak ada kode apa pun yang perlu ditambah di modul.** Tombol **Designer**
ada di toolbar viewer untuk SEMUA modul yang memakai job report background,
dan hanya muncul saat `next dev` — di production cabangnya hilang dari bundle
(`process.env.NODE_ENV` di-inline saat build), bukan disembunyikan CSS.

Alurnya:

1. Cetak laporan apa pun seperti biasa.
2. Di viewer, klik **Designer** → `/reports/designer?job=<jobId>`.
3. Designer terbuka dengan template **dan data yang persis dirender job itu**
   (bukan hasil fetch ulang yang bisa berbeda). Kalau versi TEXT-nya belum
   ada, dibuka dari template grafisnya sebagai titik awal.
4. **Ctrl+S** → tersimpan sebagai `<nama>TEXT.mrt` di backend. Template grafis
   tidak pernah tertimpa, dan tidak ada `.mrt` yang perlu di-rename.

   **Membuka designer tidak mengubah apa pun.** Stimulsoft punya timer autosave
   yang menembak `onSaveReport` sendiri tiap beberapa menit; itu diarahkan ke
   DRAFT di folder sementara backend (`tmp/designer-drafts/`), bukan ke
   template yang dipakai mencetak. Hanya simpanan yang user minta sendiri
   (Ctrl+S / tombol Save) yang naik jadi template, dan saat itu draft-nya
   dibuang. Kalau designer dibuka lagi dan draft-nya masih ada, draft itu yang
   dimuat — dengan catatan di status bar bahwa yang dipakai mencetak masih
   template lama.

5. Cetak ulang → tab Text Mode muncul.

Detail yang menopangnya:

- Backend menyimpan template + dataset job **hanya di luar production**
  (`DESIGNER_ENABLED` di `report-job.service.ts`), dan ikut terhapus bersama
  TTL job store. Diambil lewat `GET /report/job/:jobId/data` (AuthGuard,
  ditolak di production).
- Menyimpan lewat `POST /report/template/:name`, juga ditolak di production.
- Pratinjau **mengikuti designer sendiri**, tanpa tombol segarkan: flag
  `StiReport.isModified` dipantau tiap 400 ms, render dijadwalkan 600 ms
  setelah perubahan terakhir.
- Pratinjau dirender di BROWSER (karena itu converter perlu dua salinan) tapi
  memakai `textModeDefaults` yang dikirim backend, supaya angkanya sama dengan
  yang dipakai mencetak.

Jalur manual masih ada untuk membuka template tanpa data:
`/reports/designer?mrt=<Nama>TEXT.mrt&base=<Nama>.mrt`.

## Setelan cetak

`TEXT_MODE_DEFAULTS` — 33 baris/form, 12 CPI, `tableBodyRows: [6, 3]`.
Yang **mengikat saat mencetak** adalah milik backend
(`src/common/report/report-pdf.service.ts`); yang di frontend
(`lib/utils/report-text-mode.ts`) hanya cadangan untuk menggambar kertas kalau
backend belum mengirim `linesPerPage` / `cpi` bersama hasil job-nya.
Kalau satu modul butuh beda, kirim lewat `textModeOptions` pada
`ReportJobService.start()` — jangan hardcode di modul.

## File yang terlibat (frontend)

| File                                        | Isi                                                                                                            |
| ------------------------------------------- | -------------------------------------------------------------------------------------------------------------- |
| `lib/utils/mrt-converter.js` (+`.d.ts`)     | Mesin konversi. Salinan dari backend.                                                                          |
| `lib/apis/printAgent.ts`                    | Client Print Agent + toggle `PRINT_TEXT_MODE`.                                                                 |
| `lib/utils/report-text-mode.ts`             | `TEXT_MODE_DEFAULTS`, konvensi nama `*TEXT.mrt`, pemisah halaman `pecahHalamanTeks`. Tanpa dependensi.         |
| `components/custom-ui/CustomPrintText.tsx`  | Dialog pilih printer + `buildReportTextPages` (pratinjau designer).                                            |
| `components/custom-ui/TextModePaper.tsx`    | Kertas grid karakter. `penanda=false` di viewer (polos), `penanda` di designer (nomor baris, arsir sisa form). |
| `components/custom-ui/TextModePreview.tsx`  | Pratinjau designer: TextModePaper + info bar, penggaris, zoom, peringatan kelebihan baris.                     |
| `components/custom-ui/ReportTextViewer.tsx` | Viewer tab Text: toolbar sendiri + TextModePaper polos.                                                        |
| `components/custom-ui/ReportModeTabs.tsx`   | Tab Grafis/Text, dipakai dua toolbar itu.                                                                      |
| `hooks/useReportTextMode.ts`                | Keadaan tab Grafis/Text di viewer.                                                                             |
| `app/reports/designer/page.tsx`             | Designer + pratinjau berdampingan, dibuka dengan `?job=`.                                                      |

## Jebakan yang sudah pernah menggigit

- `globals.css` memasang `text-transform: uppercase` dan `font-size: 14px` ke
  **semua** elemen. Di dalam pratinjau keduanya WAJIB dimatikan (lihat
  `.tmp-paper`), kalau tidak yang tampil bukan yang tercetak.
- `StiDesignerOptions` membaca ukuran dari bentuk yang **sudah diratakan**
  (`options.height` / `options.width`), bukan `options.appearance.height`.
  Lewat `appearance.*` saja nilainya diabaikan diam-diam dan designer memakai
  bawaannya 800px — itulah asal area hitam di bawah designer. Sama persis
  dengan `showSaveDialog`. Kalau ada opsi lain yang "tidak ngefek", pasang di
  dua bentuk itu.
- `npm run lint` di frontend **rusak** (`Cannot redefine plugin
"@typescript-eslint"`), dan `npx tsc --noEmit` polos tidak memeriksa apa pun.
  Pakai `tsconfig.cek.json` sementara: `extends` tsconfig + `"types": []` +
  `"incremental": false`. Hasilnya ratusan error pre-existing — filter ke file
  yang disentuh saja.
- `/reports/*` dan `/dashboard/*` ada di balik login, jadi tampilannya tidak
  bisa diverifikasi tanpa akun.
