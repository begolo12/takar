# Takar — Kalkulator KPI & Insentif Sales

Takar adalah kalkulator KPI dan insentif sales berbahasa Indonesia untuk manajer penjualan B2B. Satu halaman kerja untuk mengisi konteks evaluasi, menyunting indikator KPI, melihat skor akhir dan estimasi bonus secara langsung, lalu mencetak atau menyimpan lembar evaluasi sebagai PDF A4.

Aplikasi ini adalah pengembangan dari template HTML "Kalkulator & Pembuat KPI Sales" menjadi SPA React yang persisten (localStorage + cloud Neon Postgres Singapura) dan dapat diakses.

## Fitur

- **Konteks evaluasi:** nama sales/tim, periode, batas maksimum skor per indikator (100–200%, default 120%), dan target bonus penuh (default Rp 5.000.000). Input Rupiah dan desimal koma dinormalisasi otomatis.
- **Ledger KPI editable:** 6 indikator contoh (bobot, target, realisasi, satuan). Setiap baris menghitung capaian mentah, batas maksimum, skor tertimbang, dan progress bar. Total bobot divalidasi tepat 100% dengan peringatan selisih.
- **Panel hasil langsung:** skor akhir KPI, status tier (Optimal / Memenuhi Sebagian / Di Bawah Target), estimasi insentif dalam Rupiah, status validitas bobot, serta tombol **Salin ringkasan**.
- **Skema insentif & penggaris tier:** visual posisi skor pada skala 0–120% (menyesuaikan batas maksimum) di atas tiga kartu tier, dengan CTA membuka ringkasan.
- **Rail navigasi (desktop ≥1024 px):** lompat ke bagian Hasil, Indikator, atau Skema; tambah indikator; cetak; dilengkapi indikator progres baca yang mengikuti scroll.
- **Dialog ringkasan evaluasi:** narasi siap-bagikan (skor, status, bonus, validitas bobot), fakta kontribusi terbesar & capaian terendah, salin ke papan klip, **salin tautan lembar cloud**, dan cetak/PDF.
- **Tambah, hapus, urungkan, reset:** baris baru langsung fokus; hapus memunculkan toast "Urungkan" selama 7 detik; reset ke template standar selalu lewat dialog konfirmasi.
- **Persistensi lokal + cloud Neon:** setiap perubahan langsung tersimpan di `localStorage` (`takar.sheet.v1`) lalu disinkronkan (debounce 700 ms) ke Neon Postgres project `takar` region Singapura (`aws-ap-southeast-1`) lewat Vercel Function `/api/sheet`. Lembar mendapat ID acak di URL (`?s=…`) sehingga tautan bisa dibagikan/dibuka di perangkat lain; `Salin tautan` tersedia di dialog ringkasan. Bila cloud tidak tersedia, aplikasi tetap jalan lokal dan indikator header menampilkan "Tersimpan di perangkat".
- **Indikator status sinkron:** "Tersimpan di cloud" (Neon), "Menyinkronkan…", "Memuat dari cloud…", atau "Tersimpan di perangkat" saat offline/fallback.
- **Cetak / PDF A4 satu halaman:** tata letak cetak khusus (tanpa rail/tombol, tabel penuh, panel hasil putih, skema tier tiga kolom).
- **Responsif & aksesibel:** tabel berubah menjadi kartu ledger di bawah 1360 px, kartu ringkas di ponsel; target WCAG 2.2 AA (axe-core 0 pelanggaran), focus ring terlihat, label kolom memakai `aria-labelledby`, heading `h1` → `h2`, skip link, dan dukungan `prefers-reduced-motion`.

## Tiket cepat

```bash
npm install
npm run dev        # server pengembangan Vite (UI saja; API /api butuh vercel dev)
npm run build      # typecheck (tsc -b) + build produksi ke dist/
npm run preview    # sajikan hasil build
npm test           # 14 unit test logika KPI + cloud helper (node --test)
npm run lint       # oxlint src
npm run typecheck  # tsc -b
npm run db:init    # buat tabel takar_sheets di Neon (butuh DATABASE_URL)
vercel dev         # jalankan Vite + /api/* secara lokal (butuh vercel link)
```

Butuh Node.js 22+ (dites dengan Node 24) dan npm. Untuk pengembangan penuh (UI + API cloud), siapkan `.env.local` berisi `DATABASE_URL` (pooled connection string Neon) atau jalankan `vercel env pull`, lalu `npm run db:init` dan `vercel dev`. Font di-self-host melalui `@fontsource-variable`.

## Database Neon (Singapura) & API

- **Project Neon:** `takar` · region `aws-ap-southeast-1` (Singapura) · Postgres 18 · database `neondb`.
- **Skema** (`db/schema.sql`): tabel `takar_sheets (id text primary key, payload jsonb not null, created_at timestamptz default now(), updated_at timestamptz default now())` + indeks `updated_at`.
- **API Vercel Functions:**
  - `GET /api/sheet?id=<id>` → `200 { id, sheet, updatedAt }` · `404 not_found` · `400 invalid_id` · `503 database_not_configured`.
  - `PUT /api/sheet` body `{ id, sheet }` → validasi ketat (`isValidSheet`, maks 100 KPI, payload ≤64 KB), upsert, `200 { id, updatedAt }`.
  - `GET /api/health` → `{ ok: true, db: true, region: "aws-ap-southeast-1" }`.
- Driver: `@neondatabase/serverless` (HTTP, cocok untuk Vercel Functions). ID lembar: `^[a-z0-9]{8,32}# Takar — Kalkulator KPI & Insentif Sales

Takar adalah kalkulator KPI dan insentif sales berbahasa Indonesia untuk manajer penjualan B2B. Satu halaman kerja untuk mengisi konteks evaluasi, menyunting indikator KPI, melihat skor akhir dan estimasi bonus secara langsung, lalu mencetak atau menyimpan lembar evaluasi sebagai PDF A4.

Aplikasi ini adalah pengembangan dari template HTML "Kalkulator & Pembuat KPI Sales" menjadi SPA React yang persisten (localStorage + cloud Neon Postgres Singapura) dan dapat diakses.

## Fitur

- **Konteks evaluasi:** nama sales/tim, periode, batas maksimum skor per indikator (100–200%, default 120%), dan target bonus penuh (default Rp 5.000.000). Input Rupiah dan desimal koma dinormalisasi otomatis.
- **Ledger KPI editable:** 6 indikator contoh (bobot, target, realisasi, satuan). Setiap baris menghitung capaian mentah, batas maksimum, skor tertimbang, dan progress bar. Total bobot divalidasi tepat 100% dengan peringatan selisih.
- **Panel hasil langsung:** skor akhir KPI, status tier (Optimal / Memenuhi Sebagian / Di Bawah Target), estimasi insentif dalam Rupiah, status validitas bobot, serta tombol **Salin ringkasan**.
- **Skema insentif & penggaris tier:** visual posisi skor pada skala 0–120% (menyesuaikan batas maksimum) di atas tiga kartu tier, dengan CTA membuka ringkasan.
- **Rail navigasi (desktop ≥1024 px):** lompat ke bagian Hasil, Indikator, atau Skema; tambah indikator; cetak; dilengkapi indikator progres baca yang mengikuti scroll.
- **Dialog ringkasan evaluasi:** narasi siap-bagikan (skor, status, bonus, validitas bobot), fakta kontribusi terbesar & capaian terendah, salin ke papan klip, **salin tautan lembar cloud**, dan cetak/PDF.
- **Tambah, hapus, urungkan, reset:** baris baru langsung fokus; hapus memunculkan toast "Urungkan" selama 7 detik; reset ke template standar selalu lewat dialog konfirmasi.
- **Persistensi lokal + cloud Neon:** setiap perubahan langsung tersimpan di `localStorage` (`takar.sheet.v1`) lalu disinkronkan (debounce 700 ms) ke Neon Postgres project `takar` region Singapura (`aws-ap-southeast-1`) lewat Vercel Function `/api/sheet`. Lembar mendapat ID acak di URL (`?s=…`) sehingga tautan bisa dibagikan/dibuka di perangkat lain; `Salin tautan` tersedia di dialog ringkasan. Bila cloud tidak tersedia, aplikasi tetap jalan lokal dan indikator header menampilkan "Tersimpan di perangkat".
- **Indikator status sinkron:** "Tersimpan di cloud" (Neon), "Menyinkronkan…", "Memuat dari cloud…", atau "Tersimpan di perangkat" saat offline/fallback.
- **Cetak / PDF A4 satu halaman:** tata letak cetak khusus (tanpa rail/tombol, tabel penuh, panel hasil putih, skema tier tiga kolom).
- **Responsif & aksesibel:** tabel berubah menjadi kartu ledger di bawah 1360 px, kartu ringkas di ponsel; target WCAG 2.2 AA (axe-core 0 pelanggaran), focus ring terlihat, label kolom memakai `aria-labelledby`, heading `h1` → `h2`, skip link, dan dukungan `prefers-reduced-motion`.

## Tiket cepat

 (dibuat acak 13 karakter `s` + 12 base36). Tidak ada autentikasi: siapa pun yang memegang tautan `?s=<id>` dapat melihat/mengubah lembar tersebut (prototipe berbagi via tautan).
- Variabel lingkungan: `DATABASE_URL` (wajib di Vercel Production/Preview; lihat `.env.example`).

## Rumus & skema

Untuk setiap indikator:

- `capaianMentah = target > 0 ? (realisasi / target) × 100 : 0`
- `capaianTerbatas = min(capaianMentah, batasMaks)` (batas maks efektif 100–200%)
- `skorAkhir = (capaianTerbatas / 100) × bobot`
- `skorAkhirKPI = Σ skorAkhir`

Total bobot valid bila tepat 100%. Status dan estimasi insentif:

| Tier | Rentang skor | Perilaku insentif |
| --- | --- | --- |
| Optimal | ≥ 100% | `targetBonus × skor / 100` |
| Memenuhi Sebagian | 85% – <100% | `targetBonus × skor / 100` |
| Di Bawah Target | < 85% | Rp 0 |

Nilai default (Tim Sales B2B, Q1 2027, batas 120%, bonus Rp 5.000.000) menghasilkan skor **93,9%** (93,87) dan estimasi insentif **Rp 4.693.333**. Detail lengkap ada di [PRODUCT.md](PRODUCT.md).

## Struktur proyek

```text
src/
  App.tsx                     Orkestrasi state, header/h1, main, footer, dialog reset & ringkasan
  index.css                   Token palet sage ledger, layout rail + workbench, tabel, cetak A4
  main.tsx                    Entry React
  components/
    takar/
      BrandMark.tsx           Tally mark SVG
      MetaStrip.tsx           Empat field konteks evaluasi
      PortalRail.tsx          Rail navigasi kiri + aksi cepat
      KpiTable.tsx            Tabel ledger editable (desktop) / kartu (mobile)
      ResultPanel.tsx         Panel hasil gelap + salin ringkasan + progress scroll
      SummaryDialog.tsx       Dialog ringkasan evaluasi (Radix Dialog)
    ui/                       Komponen shadcn/ui (button, input, table, dialog, alert-dialog, tooltip, ...)
  lib/
    kpi.ts                    Tipe, default, rumus computeSheet, formatter, sanitasi, parse localStorage, isValidSheet
    kpi.test.ts               11 unit test (node:test)
    cloud.ts                  Helper sinkronisasi cloud: ID, fetch/save /api/sheet, validasi
    cloud.test.ts             3 unit test helper cloud (node:test)
    summary.ts                Pembentuk narasi & fakta ringkasan + util salin papan klip
api/
  sheet.ts                    Vercel Function GET/PUT lembar KPI di Neon Postgres
  health.ts                   Vercel Function health check database
db/
  schema.sql                  Skema tabel takar_sheets
scripts/
  init-db.mjs                 Migrasi idempoten: buat tabel di Neon (DATABASE_URL)
```

## Cetak / PDF

Tombol **Cetak / PDF** (header, rail, panel hasil, atau dialog ringkasan) memanggil `window.print()`. CSS `@media print` menyembunyikan navigasi/tombol, menampilkan kop cetak (Takar · periode · tim), dan menyusun ulang panel hasil, tabel KPI, serta skema tier ke satu halaman A4 (`@page size: A4 portrait`). Verifikasi terakhir: 1 halaman.

## Aksesibilitas & verifikasi

- **Unit test:** 14/14 lulus (`npm test`).
- **E2E browser (Puppeteer, Chrome):** 19 skenario lulus — nilai awal, edit realisasi, batas maks, bobot tidak valid, tambah/hapus/urungkan, dialog reset, target 0, format Rupiah/desimal, persistensi & pemulihan localStorage, state kosong, dialog ringkasan + salin papan klip, salin dari panel hasil, rail navigasi, dan cloud sync (mock API: muat ?s=, autosave PUT, indikator cloud, salin tautan).
- **axe-core (WCAG 2.0/2.1/2.2 A/AA):** 0 pelanggaran pada desktop 1440, ponsel 390, dialog reset, dialog ringkasan, dan dialog ringkasan versi ponsel.
- **Tampilan:** screenshot diperiksa pada 1440×900, 1024×768, 768×1024, 390×844 tanpa overflow horizontal; perilaku `prefers-reduced-motion` dihormati.
- **Build & lint:** `npm run build` lulus; `npm run lint` hanya menyisakan 1 peringatan upstream shadcn di `src/components/ui/button.tsx` (`react/only-export-components`).

## Asumsi & batasan

- Nama "Takar" adalah working title untuk prototipe; tidak ada logo/merek perusahaan yang diberikan.
- Data lembar disimpan di browser perangkat pengguna dan di Neon Postgres (Singapura) melalui `/api/sheet`; tidak ada akun/autentikasi sehingga keamanan bergantung pada ID tautan acak yang sulit ditebak (jangan simpan data rahasia di lembar ini).
- Perhitungan mengikuti template asli, termasuk pembulatan Rupiah ke terdekat dan pembatasan capaian pada batas maks.
- Bukan pengganti sistem HR/payroll: estimasi insentif bersifat simulasi untuk rapat, bukan pembayaran final.
- Font: Fraunces Variable & Geist Variable (SIL Open Font License) via `@fontsource-variable`.

Lihat [DESIGN.md](DESIGN.md) untuk keputusan visual dan [PRODUCT.md](PRODUCT.md) untuk kebenaran produk.
