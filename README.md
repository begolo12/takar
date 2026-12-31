# KPI Sales Calculator — Kalkulator KPI & Insentif Sales

KPI Sales Calculator adalah kalkulator KPI dan insentif sales berbahasa Indonesia untuk manajer penjualan B2B. Alurnya tiga langkah dalam satu halaman kerja:

1. **Master Data** — atur periode, batas maksimum skor, target bonus, lalu susun indikator KPI (nama, satuan, bobot, target) sekali saja untuk semua sales.
2. **Isi Sales** — tambah daftar sales per orang, lalu isi realisasi tiap indikator; skor dan estimasi insentif dihitung langsung saat mengetik.
3. **KPI & Insentif** — lihat ringkasan tim dan hasil per sales (skor akhir, status tier, estimasi insentif, rincian capaian), salin ringkasan, atau cetak/simpan lembar evaluasi sebagai PDF A4 satu halaman.

Aplikasi ini adalah pengembangan dari template HTML "Kalkulator & Pembuat KPI Sales" menjadi SPA React yang persisten (localStorage + cloud Neon Postgres Singapura) dan dapat diakses.

## Publikasi

- **Aplikasi live:** <https://kpi-sales-calculator.vercel.app> (domain proyek Vercel `kpi-sales-calculator`, otomatis mengikuti deployment production berikutnya; alias lama <https://takar-mu.vercel.app> tetap aktif agar tautan lama tidak putus)
- **Repositori:** <https://github.com/begolo12/takar>
- **Hosting:** Vercel (Vite static build + Vercel Functions di `api/`) dengan database Neon Postgres project `takar` region Singapura `aws-ap-southeast-1` (connection pooling). Variabel `DATABASE_URL` disimpan sebagai Secret di Production/Preview Vercel dan tidak pernah di-commit.
- **Deploy ulang:** push ke branch `main` (terhubung ke Vercel) atau jalankan `vercel --prod` dari direktori proyek. Setelah clone baru, jalankan `vercel link`, `vercel env pull`, dan `npm run db:init`.
- **Batas keamanan:** belum ada autentikasi; pemegang tautan `?s=<id>` dapat membaca dan mengubah lembar tersebut. Gunakan hanya untuk data non-rahasia.

## Fitur

- **Stepper tiga langkah di header:** Master Data → Isi Sales → KPI & Insentif, dengan jumlah indikator/sales di tiap tab; langkah bisa diklik langsung.
- **Master Data (langkah 1):** periode, batas maksimum skor 100-200% (default 120%, kosong/0 kembali ke 120%), target bonus penuh (default Rp 5.000.000, format Rupiah otomatis), dan tabel indikator editable (nama, satuan, bobot, target). Total bobot divalidasi tepat 100% dengan peringatan selisih. Skema insentif tiga tier dan daftar aturan penilaian selalu terlihat di samping; field yang melanggar aturan ditandai langsung dan tombol "Lanjut isi sales" terkunci sampai master valid.
- **Isi Sales per orang (langkah 2):** daftar sales di panel kiri (skor & estimasi insentif ringkas + titik status), detail sales terpilih di kanan - nama editable, skor & estimasi live, tabel realisasi per indikator dengan capaian, progress bar, dan skor tertimbang. Bobot, target, dan satuan dikunci dari master. Nama sales wajib & unik; realisasi kosong ditandai "Belum diisi" dan tidak dianggap nol (angka `0` eksplisit tetap valid). Hasil berstatus draft sampai nama dan seluruh realisasi lengkap; tombol "Lihat KPI & insentif" terkunci sampai master dan seluruh sales valid. Tambah, hapus, dan urungkan sales; nama default sales/indikator baru dijamin unik.
- **KPI & Insentif per orang (langkah 3):** strip ringkasan tim (total sales, rata-rata skor, total estimasi insentif, status bobot master), daftar sales, panel hasil gelap horizontal per sales (skor akhir, status tier, estimasi insentif, status validitas bobot, tombol **Salin ringkasan**), dan tabel rincian KPI read-only. Jika aturan master atau data sales belum lengkap, hasil berstatus **Draft — belum final**: skor ditandai sementara, estimasi insentif ditampilkan "—", tombol salin/ringkasan/cetak dinonaktifkan, dan total tim ditandai "Belum final".
- **Dialog ringkasan evaluasi:** narasi siap-bagikan untuk sales terpilih (skor, status, bonus, validitas bobot), fakta kontribusi skor terbesar & capaian terendah, salin ringkasan, **salin tautan lembar cloud** (`?s=<id>`), dan cetak/PDF.
- **Tambah, hapus, urungkan, reset:** indikator/sales baru langsung fokus; hapus indikator ikut memangkas realisasi semua sales; hapus memunculkan toast "Urungkan" selama 7 detik yang memulihkan seluruh workspace; reset ke template standar (master + 2 sales contoh) selalu lewat dialog konfirmasi dan kembali ke langkah Master Data.
- **Persistensi lokal + cloud Neon:** setiap perubahan langsung tersimpan di `localStorage` (`kpi-sales-calculator.workspace.v2`; data lama `takar.workspace.v2` dan `takar.sheet.v1` dibaca otomatis dan dimigrasikan menjadi workspace v2) lalu disinkronkan (debounce 700 ms) ke Neon Postgres project `takar` region Singapura (`aws-ap-southeast-1`) lewat Vercel Function `/api/sheet`. Lembar mendapat ID acak di URL (`?s=…`) pada perubahan pertama sehingga tautan bisa dibagikan/dibuka di perangkat lain. Bila cloud tidak tersedia, aplikasi tetap jalan lokal dan indikator header menampilkan "Tersimpan di perangkat".
- **Indikator status sinkron:** "Tersimpan di cloud" (Neon), "Menyinkronkan…", "Memuat dari cloud…", atau "Tersimpan di perangkat" saat offline/fallback.
- **Cetak / PDF A4 satu halaman:** komponen `PrintSheet` khusus (disembunyikan di layar, hanya tampil saat `@media print`): kop KPI Sales Calculator + periode + nama sales, empat kartu ringkasan (skor, insentif, bobot, batas maks), tabel KPI, skema tier tiga kolom, dan catatan. Tanpa sales, lembar mencetak ringkasan master + daftar indikator.
- **Aturan validasi & finalisasi (aturan sales):**
  - **Master:** periode evaluasi wajib diisi; target bonus penuh harus > Rp 0; minimal 1 indikator; nama dan satuan indikator wajib diisi; nama indikator unik (tanpa beda kapital/spasi); bobot tiap indikator > 0 dengan total tepat 100%; target tiap indikator > 0.
  - **Sales:** minimal 1 sales; nama sales wajib diisi dan unik (tanpa beda kapital/spasi); setiap indikator wajib punya realisasi berupa angka ≥ 0; kosong bukan nol, sedangkan `0` eksplisit sah dan dihitung terisi.
  - **Finalisasi:** hasil KPI, insentif, total tim, salin ringkasan, dan cetak/PDF hanya berstatus final jika seluruh aturan master dan sales terpenuhi. Selain itu berstatus draft: `PrintSheet` mencetak label "DRAFT — BELUM FINAL" beserta daftar aturan yang belum terpenuhi (termasuk saat Ctrl+P), narasi ringkasan diawali "DRAFT:", dan aksi final dinonaktifkan. Rumus KPI/insentif inti tidak berubah; validasi hanya menjadi lapisan gerbang dan penanda draft.
- **Responsif & aksesibel:** layout kompak — dua kolom (master + panel samping) di ≥1024 px, daftar sales menjadi strip horizontal di <1024 px, tabel berubah menjadi kartu berlabel di <720 px. Target WCAG 2.2 AA (axe-core 0 pelanggaran), focus ring terlihat, skip link, heading `h1` → `h2`, dan dukungan `prefers-reduced-motion`.

## Tiket cepat

```bash
npm install
npm run dev        # server pengembangan Vite (UI saja; API /api butuh vercel dev)
npm run build      # typecheck (tsc -b) + build produksi ke dist/
npm run preview    # sajikan hasil build
npm test           # 33 unit test logika KPI v2, aturan validasi, migrasi, cloud helper, ringkasan (node --test)
npm run lint       # oxlint src
npm run typecheck  # tsc -b (termasuk API)
npm run db:init    # buat tabel takar_sheets di Neon (butuh DATABASE_URL)
vercel dev         # jalankan Vite + /api/* secara lokal (butuh vercel link)
```

Butuh Node.js 22+ (dites dengan Node 24) dan npm. Untuk pengembangan penuh (UI + API cloud), siapkan `.env.local` berisi `DATABASE_URL` (pooled connection string Neon) atau jalankan `vercel env pull`, lalu `npm run db:init` dan `vercel dev`. Font di-self-host melalui `@fontsource-variable`.

## Model data

```ts
type Workspace = {
  version: 2
  master: {
    period: string
    capMax: string
    baseBonus: string
    kpis: Array<{ id: string; name: string; unit: string; weight: string; target: string }>
  }
  sales: Array<{ id: string; name: string; actuals: Record<string, string> }>
}
```

- Bobot, target, dan satuan hanya ada di `master.kpis`; realisasi (`actuals`) disimpan per sales dengan kunci `kpiId`.
- Komputasi: `computeKpis(master, items)` menghitung baris + skor akhir (menandai `actualMissing`/`actualInvalid`, `missingKpiIds`, `invalidKpiIds`, `dataComplete`); `computePerson(master, sales)` dan `computeWorkspace(workspace)` menghasilkan hasil per sales, total sales, rata-rata skor, dan total estimasi insentif; `masterWeightValid(kpis)` memvalidasi total bobot.
- Aturan: `validateMaster(master)`, `validateSales(master, sales)`, dan `validateWorkspace(workspace)` mengembalikan status valid, daftar isu per aturan, dan status draft/final per sales; `parseNumericField` membedakan kosong/tidak valid/negatif dari nol; `createUniqueSalesName`/`createUniqueKpiName` membuat nama default yang tidak bentrok.
- Migrasi: payload v1 (`takar.sheet.v1` atau field `sheet` dari API lama) diubah menjadi workspace v2 dengan satu sales bernama `meta.salesName` dan realisasi dari tiap baris KPI. Data localStorage lama `takar.workspace.v2` juga dibaca sebagai fallback.
- Batas: maksimum 100 indikator (master) dan 50 sales per workspace.

## Database Neon (Singapura) & API

- **Project Neon:** `takar` · region `aws-ap-southeast-1` (Singapura) · Postgres 18 · database `neondb`.
- **Skema** (`db/schema.sql`): tabel `takar_sheets (id text primary key, payload jsonb not null, created_at timestamptz default now(), updated_at timestamptz default now())` + indeks `updated_at`. Kolom `payload` menyimpan workspace v2 (tanpa perubahan skema).
- **API Vercel Functions:**
  - `GET /api/sheet?id=<id>` → `200 { id, workspace, updatedAt }` · `404 not_found` · `400 invalid_id` · `503 database_not_configured`. Payload v1 lama yang masih tersimpan di database dimigrasikan otomatis ke workspace v2 saat dibaca.
  - `PUT /api/sheet` body `{ id, workspace }` (juga menerima field `sheet` lama) → validasi ketat (`isValidWorkspace` / migrasi v1, maks 100 KPI, 50 sales, payload ≤128 KB), upsert, `200 { id, updatedAt }`.
  - `GET /api/health` → `{ ok: true, db: true, region: "aws-ap-southeast-1" }`.
- Driver: `@neondatabase/serverless` (HTTP, cocok untuk Vercel Functions). ID lembar: `^[a-z0-9]{8,32}$` (dibuat acak 13 karakter `s` + 12 base36). Tidak ada autentikasi: siapa pun yang memegang tautan `?s=<id>` dapat melihat/mengubah lembar tersebut.
- Variabel lingkungan: `DATABASE_URL` (wajib di Vercel Production/Preview; lihat `.env.example`).

## Rumus & skema

Untuk setiap indikator (bobot/target dari master, realisasi dari sales):

- `capaianMentah = target > 0 ? (realisasi / target) × 100 : 0`
- `capaianTerbatas = min(capaianMentah, batasMaks)` (batas maks efektif 100–200%)
- `skorBaris = (capaianTerbatas / 100) × bobot`
- `skorAkhirKPI = Σ skorBaris`

Total bobot valid bila tepat 100% (toleransi floating-point kecil). Status dan estimasi insentif:

| Tier | Rentang skor | Perilaku insentif |
| --- | --- | --- |
| Optimal | ≥ 100% | `targetBonus × skor / 100` |
| Memenuhi Sebagian | 85% – <100% | `targetBonus × skor / 100` |
| Di Bawah Target | < 85% | Rp 0 |

Data contoh default (Q1 2027, batas 120%, bonus Rp 5.000.000, 6 indikator):

- **Andi Pratama** — skor **93,9%** (93,87), Memenuhi Sebagian, estimasi **Rp 4.693.333**.
- **Sari Dewi** — skor **107,6%** (107,63), Optimal, estimasi **Rp 5.381.667**.
- Ringkasan tim — rata-rata **100,8%**, total estimasi **Rp 10.075.000**.

Detail lengkap ada di [PRODUCT.md](PRODUCT.md).

## Struktur proyek

```text
src/
  App.tsx                     Orkestrasi workspace v2, langkah, sinkronisasi cloud, undo/reset, dialog, print
  index.css                   Token palet sage, layout kompak, stepper, tabel/kartu responsif, lembar cetak A4
  main.tsx                    Entry React
  components/
    kpi/
      BrandMark.tsx           Tally mark SVG
      MasterStep.tsx          Langkah 1: pengaturan evaluasi + tabel KPI master
      SalesStep.tsx           Langkah 2: panel daftar sales + detail realisasi sales terpilih
      KpiStep.tsx             Langkah 3: strip ringkasan tim + panel hasil + rincian per sales
      PeopleList.tsx          Panel daftar sales (skor, insentif, status) + tombol tambah
      SchemeNote.tsx          Kartu skema insentif tiga tier (dipakai di langkah 1)
      ResultPanel.tsx         Panel hasil gelap per sales + salin ringkasan
      SummaryDialog.tsx       Dialog ringkasan evaluasi (Radix Dialog) + salin tautan
      PrintSheet.tsx          Lembar cetak A4 khusus (hasil sales atau master)
    ui/                       Komponen shadcn/ui (button, input, table, dialog, alert-dialog, tooltip, ...)
  lib/
    kpi.ts                    Model v2, default, migrasi v1→v2, komputasi, validasi, formatter, parse localStorage
    kpi.test.ts               21 unit test (node:test) termasuk aturan validasi master/sales
    cloud.ts                  Helper sinkronisasi cloud: ID, fetch/save /api/sheet, validasi
    cloud.test.ts             6 unit test helper cloud (node:test)
    summary.ts                Pembentuk narasi & fakta ringkasan + util salin papan klip
    summary.test.ts           6 unit test ringkasan (node:test) termasuk status draft
api/
  sheet.ts                    Vercel Function GET/PUT workspace di Neon Postgres
  health.ts                   Vercel Function health check database
db/
  schema.sql                  Skema tabel takar_sheets
scripts/
  init-db.mjs                 Migrasi idempoten: buat tabel di Neon (DATABASE_URL)
```

## Cetak / PDF

Tombol **Cetak / PDF** (header atau dialog ringkasan) memanggil `window.print()`. Saat `@media print`, `.app-shell` disembunyikan dan `PrintSheet` ditampilkan; `@page size: A4 portrait` dengan margin 12–13 mm. Lembar memuat kop KPI Sales Calculator (periode + nama sales), empat kartu ringkasan, tabel indikator dengan capaian & skor, total, skema insentif tiga kolom, dan catatan pembulatan. Verifikasi terakhir: 1 halaman untuk lembar sales terpilih maupun lembar master tanpa sales.

## Aksesibilitas & verifikasi

- **Unit test:** 33/33 lulus (`npm test`) - rumus KPI v2 & data contoh (Andi 93,87% / Rp 4.693.333, Sari 107,63% / Rp 5.381.667, rata-rata 100,75%), cap batas maks, tier & pembulatan, bobot tidak valid, target 0/negatif, parse angka desimal koma, aturan master/sales (field wajib, nama unik, bobot/target > 0, realisasi kosong ≠ nol, angka tidak valid, nol eksplisit), migrasi v1→v2, validasi workspace (batas 101 KPI / 51 sales, id ganda, realisasi yatim), helper cloud (fetch workspace v2, migrasi payload v1 API, tolak payload invalid tanpa jaringan), dan narasi/fakta ringkasan (termasuk draft).
- **E2E browser (Puppeteer, Chrome) lokal, mock API `/api/sheet`:** 7/7 skenario lulus — default master + validasi bobot + sinkronisasi cloud PUT/URL `?s=`, tambah/hapus/urungkan indikator (realisasi sales ikut kembali), isi sales per orang (pilih, edit realisasi, tambah, rename, hapus, urungkan), KPI per orang + ringkasan + salin ringkasan/tautan, persistensi localStorage + migrasi data v1 lama, muat `?s=` dari cloud + autosave + reload, state kosong + dialog reset.
- **E2E aturan sales (Puppeteer, mock API):** 3/3 skenario lulus - (1) master: periode kosong, nama indikator ganda, target 0, bobot 0, satuan kosong, bonus 0 memunculkan error inline + banner, mengunci tombol lanjut & cetak/ringkasan, dan `PrintSheet` menandai DRAFT; (2) sales: nama kosong/ganda ditolak, realisasi kosong `aria-invalid` + "Belum diisi", angka `0` eksplisit valid, estimasi berubah dari "Belum final" ke Rp setelah lengkap; (3) langkah KPI: hasil draft berstatus "Belum final" dengan insentif "—" dan tombol salin/ringkasan/cetak nonaktif, total tim "Belum final" sampai semua sales valid, hasil per orang final bila orang tersebut valid.
- **Verifikasi live aturan sales (commit `7c1a8a3`, deploy production Ready):** `https://kpi-sales-calculator.vercel.app` dan `https://takar-mu.vercel.app` sama-sama 200 dengan bundle baru `index-D8nFX0NN.js`; `/api/health` → `{"ok":true,"db":true,"region":"aws-ap-southeast-1"}`. E2E live dengan API dimock (tanpa menulis Neon): alur normal 7/7 lulus + E2E aturan sales 3/3 lulus (master invalid terkunci + error inline, realisasi kosong ≠ nol & draft, KPI draft tanpa insentif final, tim final setelah semua valid). Domain `kpi-sales-calculator.vercel.app` ditambahkan sebagai domain proyek Vercel agar otomatis mengikuti deployment production.
- **Deploy live Vercel + Neon:** API live `GET /api/health` → `{ ok: true, db: true, region: "aws-ap-southeast-1" }`; `PUT /api/sheet` payload `workspace` v2 → 200; `GET /api/sheet?id=` mengembalikan workspace yang sama; `PUT` payload `sheet` v1 lama → 200 dan `GET` memigrasikannya ke workspace v2 (satu sales); workspace invalid → 400 `invalid_workspace`; id tidak ada → 404. E2E browser live: muat default langkah Master (6 indikator, "Tersimpan di perangkat"), edit periode → autosave cloud + URL `?s=` + "Tersimpan di cloud", langkah Isi Sales menampilkan Andi 93,9% / Rp 4.693.333, tambah sales + realisasi, langkah KPI menampilkan hasil sales baru, dialog ringkasan punya "Salin tautan", buka `?s=` di konteks browser baru (localStorage kosong) memuat periode + 3 sales dan mengisi `kpi-sales-calculator.workspace.v2`, edit realisasi Andi di konteks kedua (480 → skor 95,47) tersimpan cloud dan terbaca setelah reload konteks pertama.
- **Verifikasi ulang setelah rename & perbaikan dialog (commit `b1565c0`, deploy production Ready):** live `<title>`, meta description, H1, dan footer berbunyi "KPI Sales Calculator" tanpa sisa "Takar" di teks terlihat; E2E live 7/7 lulus dengan API dimock (tanpa menulis ke Neon), dialog ringkasan live utuh di 1440 & 390, axe-core lokal 0 pelanggaran (9 skenario), PDF A4 1 halaman, screenshot 1440/1024/768/390 tanpa overflow halaman. Data uji Neon dibersihkan setelah verifikasi (0 baris).
- **axe-core (WCAG 2.0/2.1/2.2 A/AA):** 0 pelanggaran pada 16 skenario - 9 skenario alur normal (desktop 1440 & mobile 390 untuk ketiga langkah, dialog reset, dialog ringkasan desktop & mobile) + 7 skenario aturan/draft (master invalid desktop/mobile, sales belum lengkap desktop/mobile, KPI draft desktop/mobile, master kosong).
- **Tampilan:** screenshot diperiksa pada 1440×900, 1024×768, 768×1024, 390×844 untuk ketiga langkah alur normal dan state aturan (master invalid, sales belum lengkap, KPI draft) tanpa overflow halaman; `look.mjs` 1440/390 tanpa temuan. PDF A4 valid (sales & master) dan draft tetap 1 halaman dengan label DRAFT + daftar isu.
- **Build & lint:** `npm run build` dan `npm run typecheck` lulus; `npm run lint` hanya menyisakan 1 peringatan upstream shadcn di `src/components/ui/button.tsx` (`react/only-export-components`).

## Asumsi & batasan

- Nama aplikasi yang tampil di UI adalah **KPI Sales Calculator** (bukan Takar/Takar Mu); identitas infrastruktur lama (repo GitHub, project Vercel/Neon `takar`, tabel `takar_sheets`, domain `takar-mu.vercel.app`) dipertahankan agar tautan live dan data yang sudah ada tetap berjalan.
- Data lembar disimpan di browser perangkat pengguna dan di Neon Postgres (Singapura) melalui `/api/sheet`; tidak ada akun/autentikasi sehingga keamanan bergantung pada ID tautan acak yang sulit ditebak (jangan simpan data rahasia di lembar ini).
- Perhitungan mengikuti template asli, termasuk pembulatan Rupiah ke terdekat dan pembatasan capaian pada batas maks.
- Bukan pengganti sistem HR/payroll: estimasi insentif bersifat simulasi untuk rapat, bukan pembayaran final.
- Font: Fraunces Variable & Geist Variable (SIL Open Font License) via `@fontsource-variable`.

Lihat [DESIGN.md](DESIGN.md) untuk keputusan visual dan [PRODUCT.md](PRODUCT.md) untuk kebenaran produk.
