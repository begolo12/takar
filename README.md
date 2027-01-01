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
- **Master Data (langkah 1) — mesin v4:** periode, batas maksimum capaian 100–200% (default 120%), target bonus penuh (default Rp 5.000.000), **kebijakan benefit & punishment** (ambang benefit 85%, multiplier maks. 120%, poin di atas target bernilai 50%, cap gate wajib 50% — semua dapat diubah), dan **bobot peran rekap** (default Manager 40% > SPV 35% > Staff 25%, total 100% — hanya memengaruhi skor rekap tim/manager, bukan insentif individu). Indikator diedit sebagai kartu per KPI: nama, satuan, **tipe** (persen/jumlah/nominal/desimal), **arah** (lebih besar/kecil lebih baik), bobot, target, **gate** (tanpa/wajib/kritis), dan batas gate. Minimal 3 indikator, bobot per KPI maksimal 60%, total tepat 100%.
- **Isi Sales per orang (langkah 2):** daftar sales di panel kiri **dikelompokkan per Manager** dengan subdaftar SPV lalu Staff di bawahnya (chip peran Manager/SPV/Staff), detail sales terpilih di kanan — nama, **kode sales unik**, **peran + atasan langsung** (SPV wajib di bawah Manager, Staff wajib di bawah SPV), **faktor target prorata** (1 = penuh), skor & estimasi live, dan tabel realisasi. Target yang dipakai adalah target efektif master × faktor sales. Nama/kode wajib & unik; realisasi kosong ditandai “Belum diisi” dan tidak dianggap nol; persen > 100% dan hitungan desimal ditolak menurut tipe KPI. Chip gate tampil pada tiap indikator; hasil berstatus draft sampai seluruh data valid.
- **KPI & Insentif per orang (langkah 3):** strip tim memakai **agregat valid-only** dengan **rata-rata tertimbang peran** (rata-rata tiap level dibobot Manager > SPV > Staff; total insentif tetap jumlah final apa adanya), kartu **Rekap per Manager** (skor tertimbang subtree, rata-rata per level, jumlah bawahan, total insentif, hitungan gated), panel hasil gelap menampilkan skor final, multiplier final sesudah cap/gate, daftar alasan benefit & punishment, kekurangan poin menuju ambang/optimal, serta tombol **Salin ringkasan**. Status meliputi Optimal, Memenuhi Sebagian, Di Bawah Target, dan **Dibatasi Gate** (gate kritis gagal → insentif Rp 0; gate wajib gagal → multiplier dibatasi).
- **Dialog ringkasan evaluasi:** narasi siap-bagikan untuk sales terpilih (skor, status, insentif, validitas bobot, kode/faktor target, punishment gate, kekurangan poin), fakta kontribusi skor terbesar, capaian terendah, gate gagal, dan bagian yang ditahan; salin ringkasan, **salin tautan lembar cloud** (`?s=<id>`), dan cetak/PDF.
- **Tambah, hapus, urungkan, reset:** indikator/sales baru langsung fokus; hapus indikator ikut memangkas realisasi semua sales; hapus memunculkan toast "Urungkan" selama 7 detik yang memulihkan seluruh workspace; reset ke template standar (master + 3 sales contoh hierarki Manager → SPV → Staff) selalu lewat dialog konfirmasi dan kembali ke langkah Master Data.
- **Persistensi lokal + cloud Neon:** setiap perubahan langsung tersimpan di `localStorage` (`kpi-sales-calculator.workspace.v4`; data lama `kpi-sales-calculator.workspace.v3`/`.v2`, `takar.workspace.v2`, dan `takar.sheet.v1` dibaca otomatis dan dimigrasikan menjadi workspace v4 dengan tipe/arah/gate terinferensi, kode sales unik, faktor 1, kebijakan payout default, bobot peran default 40/35/25, dan peran migrasi `staff` — sales hasil migrasi perlu diatur atasan langsungnya agar hierarki valid) lalu disinkronkan (debounce 700 ms) ke Neon Postgres project `takar` region Singapura (`aws-ap-southeast-1`) lewat Vercel Function `/api/sheet`. API juga memigrasikan payload v1/v2/v3 lama server-side dan mengembalikan ringkasan validasi bisnis (`validation`) tanpa mengubah skema tabel.
- **Indikator status sinkron:** "Tersimpan di cloud" (Neon), "Menyinkronkan…", "Memuat dari cloud…", atau "Tersimpan di perangkat" saat offline/fallback.
- **Cetak / PDF A4 satu halaman:** komponen `PrintSheet` khusus (disembunyikan di layar, hanya tampil saat `@media print`): kop KPI Sales Calculator + periode + nama sales, empat kartu ringkasan (skor, insentif, bobot, multiplier final), tabel KPI dengan gate, target efektif, capaian mentah → efektif, bagian **Benefit & punishment terverifikasi**, dan skema benefit/punishment. Tanpa sales, lembar mencetak ringkasan master + daftar indikator beserta tipe/arah/gate.
- **Aturan validasi & finalisasi (aturan sales v4):**
  - **Master:** periode terisi; bonus > Rp 0; kebijakan payout dalam rentang sah; **bobot peran total 100% dengan urutan Manager > SPV > Staff** (masing-masing > 0); minimal 3 indikator; nama/satuan terisi; nama unik; tipe/arah/gate dipilih; batas gate 1–100% bila gate aktif; bobot > 0 dan ≤ 60% dengan total tepat 100%; target sah menurut tipe (persen 1–100%, jumlah bulat > 0).
  - **Sales:** minimal 1 sales; nama dan kode wajib & unik; **peran wajib Manager/SPV/Staff dengan rantai atasan Manager → SPV → Staff** (Manager tanpa atasan; SPV hanya boleh di bawah Manager; Staff hanya boleh di bawah SPV — Staff tidak boleh langsung di bawah Manager); faktor target 0,01–2; seluruh realisasi terisi dan sah menurut tipe (persen 0–100%, jumlah bulat ≥ 0). Kosong bukan nol; `0` eksplisit sah.
  - **Benefit & punishment:** skor final memakai diminishing return di atas target. Gate wajib gagal membatasi multiplier ke cap gate wajib; gate kritis gagal menahan insentif penuh dan berstatus **Dibatasi Gate**. Multiplier dibatasi cap payout. Seluruh alasan diteruskan ke panel hasil, narasi, dan cetak.
  - **Finalisasi:** data final bila seluruh aturan master dan sales orang tersebut valid (gate gagal adalah outcome punishment yang tetap final, bukan draft). Bila data belum valid: skor sementara, insentif “—”, salin/ringkasan/cetak final dinonaktifkan, `PrintSheet` mencetak “DRAFT — BELUM FINAL”, dan narasi diawali “DRAFT:”. Agregat tim utama hanya menghitung sales final.
- **Responsif & aksesibel:** layout kompak — dua kolom (master + panel samping) di ≥1024 px, daftar sales menjadi strip horizontal di <1024 px, tabel berubah menjadi kartu berlabel di <720 px. Target WCAG 2.2 AA (axe-core 0 pelanggaran), focus ring terlihat, skip link, heading `h1` → `h2`, dan dukungan `prefers-reduced-motion`.

## Tiket cepat

```bash
npm install
npm run dev        # server pengembangan Vite (UI saja; API /api butuh vercel dev)
npm run build      # typecheck (tsc -b) + build produksi ke dist/
npm run preview    # sajikan hasil build
npm test           # 45 unit test logika KPI v4, benefit/punishment, hierarki & bobot peran, migrasi, cloud helper, ringkasan (node --test)
npm run lint       # oxlint src
npm run typecheck  # tsc -b (termasuk API)
npm run db:init    # buat tabel takar_sheets di Neon (butuh DATABASE_URL)
vercel dev         # jalankan Vite + /api/* secara lokal (butuh vercel link)
```

Butuh Node.js 22+ (dites dengan Node 24) dan npm. Untuk pengembangan penuh (UI + API cloud), siapkan `.env.local` berisi `DATABASE_URL` (pooled connection string Neon) atau jalankan `vercel env pull`, lalu `npm run db:init` dan `vercel dev`. Font di-self-host melalui `@fontsource-variable`.

## Model data

```ts
type Workspace = {
  version: 4
  master: {
    period: string
    capMax: string // batas capaian per indikator, efektif dijepit 100–200%
    baseBonus: string
    payout: {
      bonusThresholdPct: string // default 85
      maxMultiplierPct: string // default 120
      overTargetFactorPct: string // default 50 (diminishing return)
      requiredGateCapPct: string // default 50
    }
    roleWeights: { manager: string; spv: string; staff: string } // default 40/35/25
    kpis: Array<{
      id: string; name: string; unit: string
      kind: 'percent' | 'count' | 'money' | 'decimal'
      direction: 'higher' | 'lower'
      gate: 'none' | 'required' | 'critical'
      gateMinPct: string; weight: string; target: string
    }>
  }
  sales: Array<{
    id: string; name: string; code: string
    role: 'manager' | 'spv' | 'staff'; parentId: string // '' untuk manager
    targetFactor: string; actuals: Record<string, string>
  }>
}
```

- Bobot, target, tipe, arah, dan gate hanya ada di `master.kpis`; realisasi (`actuals`) disimpan per sales dengan kunci `kpiId`. Target efektif per sales = target master × `targetFactor` sales. Hierarki disimpan sebagai `role` + `parentId` (atasan langsung) per sales; `master.roleWeights` mengatur bobot level untuk rekap (bukan insentif individu).
- Komputasi: `computeKpis(master, items)` menghitung capaian terarah, capaian terbatas, capaian efektif sesudah diminishing return, skor tertimbang, status gate, multiplier sesudah ambang/cap payout/cap gate, `benefitReasons`, `punishmentReasons`, serta kekurangan poin. `computePerson` dan `computeWorkspace` menghasilkan hasil per sales; agregat utama hanya dari sales final (`validSalesCount`/`averageScore`/`totalBonus`), sedangkan nilai provisional tetap tersedia terpisah.
- Aturan: `validateMaster`, `validateSales`, `validateWorkspace` mengembalikan isu per field/orang; `parseNumericField` membedakan kosong/tidak valid/negatif dari nol dan menerima pemisah ribuan; `createUniqueSalesName`/`createUniqueSalesCode`/`createUniqueKpiName` membuat identitas default yang tidak bentrok.
- Migrasi: payload v3, v2, dan v1 dimigrasikan ke v4 (tipe/gate terinferensi dari nama, satuan, dan id KPI bawaan; kode sales dibuat unik; faktor 1; kebijakan payout & bobot peran default; sales migrasi menjadi `staff` tanpa atasan sehingga hierarkinya perlu dilengkapi). Batas struktur: maksimum 100 indikator dan 50 sales; aturan final menuntut minimal 3 indikator dan bobot per KPI ≤ 60%.

## Database Neon (Singapura) & API

- **Project Neon:** `takar` · region `aws-ap-southeast-1` (Singapura) · Postgres 18 · database `neondb`.
- **Skema** (`db/schema.sql`): tabel `takar_sheets (id text primary key, payload jsonb not null, created_at timestamptz default now(), updated_at timestamptz default now())` + indeks `updated_at`. Kolom `payload` menyimpan workspace v4 (tanpa perubahan skema).
- **API Vercel Functions:**
  - `GET /api/sheet?id=<id>` → `200 { id, workspace, updatedAt, validation }` · `404 not_found` · `400 invalid_id` · `503 database_not_configured`. Payload v1/v2/v3 lama yang masih tersimpan dimigrasikan otomatis ke workspace v4 saat dibaca; `validation` adalah ringkasan validasi bisnis server-side.
  - `PUT /api/sheet` body `{ id, workspace }` (juga menerima field `sheet` lama) → validasi struktural ketat v4 atau migrasi v3/v2/v1, maks. 100 KPI, 50 sales, payload ≤128 KB; respons memuat ringkasan `validation` server-side. Draft yang belum valid secara bisnis tetap dapat disimpan.
  - `GET /api/health` → `{ ok: true, db: true, region: "aws-ap-southeast-1" }`.
- Driver: `@neondatabase/serverless` (HTTP, cocok untuk Vercel Functions). ID lembar: `^[a-z0-9]{8,32}$` (dibuat acak 13 karakter `s` + 12 base36). Tidak ada autentikasi: siapa pun yang memegang tautan `?s=<id>` dapat melihat/mengubah lembar tersebut.
- Variabel lingkungan: `DATABASE_URL` (wajib di Vercel Production/Preview; lihat `.env.example`).

## Rumus & skema

Untuk setiap indikator (target efektif = target master × faktor target sales):

- **Lebih besar lebih baik:** `capaianMentah = (realisasi / targetEfektif) × 100`.
- **Lebih kecil lebih baik:** `capaianMentah = realisasi > 0 ? (targetEfektif / realisasi) × 100 : batasMaks` (realisasi 0 pada target > 0 dianggap melampaui cap).
- `capaianTerbatas = min(capaianMentah, batasMaks)` (batas maks efektif 100–200%, default 120%).
- **Diminishing return:** `capaianEfektif = capaianTerbatas ≤ 100 ? capaianTerbatas : 100 + (capaianTerbatas − 100) × faktorLebihTarget / 100` (default faktor 50%).
- `skorBaris = (capaianEfektif / 100) × bobot`; `skorAkhir = Σ skorBaris`. Skor linear mentah (tanpa diminishing) tetap tersedia sebagai `linearScore` untuk audit.

Benefit & punishment:

- `multiplierSkor = skorAkhir ≥ ambangBenefit ? skorAkhir / 100 : 0` (default ambang 85%).
- `multiplierAwal = min(multiplierSkor, multiplierMaks)` (default maks 120%).
- **Punishment gate kritis gagal** → multiplier final 0, status **Dibatasi Gate**.
- **Punishment gate wajib gagal** → multiplier final dibatasi cap gate wajib (default 50%) dan status tidak bisa Optimal.
- `insentifFinal = round(bonusDasar × multiplierFinal)`; bagian yang ditahan cap/gate dilaporkan sebagai `withheldAmount`.

| Status | Kondisi | Perilaku insentif |
| --- | --- | --- |
| Optimal | skor ≥ 100%, tanpa gate wajib/kritis gagal | proporsional dibatasi multiplier maks. |
| Memenuhi Sebagian | skor ≥ ambang benefit, atau gate wajib gagal | proporsional; dibatasi cap gate wajib bila gagal |
| Di Bawah Target | skor < ambang benefit | Rp 0 |
| Dibatasi Gate | gate kritis gagal | Rp 0 ditahan penuh |

Data contoh default v4 (Q1 2027, batas 120%, bonus Rp 5.000.000, 6 indikator; hierarki Maya Manager → Andi SPV → Sari Staff; semua gate contoh lulus):

- **Maya Anggraini** (Manager) — skor final **101,3%** (101,26), Optimal, insentif **Rp 5.062.917**.
- **Andi Pratama** (SPV) — skor final **93,3%** (93,29; linear 93,87), Memenuhi Sebagian, insentif **Rp 4.664.583**.
- **Sari Dewi** (Staff) — skor final **103,8%** (103,82; linear 107,63), Optimal, insentif **Rp 5.190.833**.
- Ringkasan tim final — rata-rata polos **99,5%**, rata-rata tertimbang peran **99,1%**, total insentif final **Rp 14.918.333**; Rekap per Manager Maya menampilkan skor tertimbang 99,1% yang sama.

Detail lengkap ada di [PRODUCT.md](PRODUCT.md).

## Struktur proyek

```text
src/
  App.tsx                     Orkestrasi workspace v4, langkah, sinkronisasi cloud, undo/reset, dialog, print
  index.css                   Token palet sage, layout kompak, stepper, tabel/kartu responsif, lembar cetak A4
  main.tsx                    Entry React
  components/
    kpi/
      BrandMark.tsx           Tally mark SVG
      MasterStep.tsx          Langkah 1: pengaturan + kebijakan payout + bobot peran + kartu editor KPI (tipe/arah/gate)
      SalesStep.tsx           Langkah 2: panel daftar sales berkelompok + profil (nama/kode/peran/atasan/faktor) + realisasi
      KpiStep.tsx             Langkah 3: strip tim valid-only tertimbang peran + rekap per manager + panel benefit/punishment + rincian
      PeopleList.tsx          Panel daftar sales berkelompok per manager (chip peran, skor, insentif, status gate) + tombol tambah
      SchemeNote.tsx          Kartu skema benefit & punishment (dipakai di langkah 1)
      ResultPanel.tsx         Panel hasil gelap per sales + salin ringkasan
      SummaryDialog.tsx       Dialog ringkasan evaluasi (Radix Dialog) + salin tautan
      PrintSheet.tsx          Lembar cetak A4 khusus (hasil sales atau master)
    ui/                       Komponen shadcn/ui (button, input, table, dialog, alert-dialog, tooltip, ...)
  lib/
    kpi.ts                    Model v4, default hierarki, migrasi v1/v2/v3→v4, komputasi benefit/punishment, bobot peran & rollup manager, validasi, formatter
    kpi.test.ts               33 unit test (node:test) termasuk gate, prorata, tipe/arah, hierarki, bobot peran, rollup manager, agregat valid-only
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

Tombol **Cetak / PDF** (header atau dialog ringkasan) memanggil `window.print()`. Saat `@media print`, `.app-shell` disembunyikan dan `PrintSheet` ditampilkan; `@page size: A4 portrait` dengan margin 12–13 mm. Lembar memuat kop KPI Sales Calculator (periode + nama sales), empat kartu ringkasan, tabel indikator dengan gate, target efektif, capaian mentah → efektif & skor, bagian benefit & punishment terverifikasi, skema benefit/punishment, dan catatan pembulatan. Verifikasi v3: 1 halaman untuk lembar sales valid, lembar master, dan lembar draft.

## Aksesibilitas & verifikasi

- **Unit test:** 45/45 lulus (`npm test`) - rumus v4 & data contoh (Maya 101,26% / Rp 5.062.917, Andi 93,29% / Rp 4.664.583, Sari 103,82% / Rp 5.190.833, rata-rata tertimbang peran 99,11%), diminishing return, cap payout, gate kritis menahan penuh, gate wajib membatasi 50%, KPI lower-better, prorata faktor target, tipe persen/jumlah menolak nilai mustahil, agregat valid-only, hierarki Manager → SPV → Staff, bobot peran 40/35/25, rollup per manager, parser ribuan lokal, aturan master/sales (minimal 3 KPI, bobot ≤ 60%, kode/faktor, field wajib, nama unik, realisasi kosong ≠ nol), migrasi v1/v2/v3→v4, validasi struktural v2/v3/v4, helper cloud, dan narasi/fakta ringkasan (benefit, punishment, kekurangan poin, draft).
- **E2E browser v3 (Puppeteer, Chrome) lokal, mock API `/api/sheet`:** 4/4 skenario lulus — (1) default v3: kebijakan payout, 6 kartu KPI, skor diminishing Andi/Sari, tim final valid-only, salin ringkasan, tersimpan sebagai v3 di localStorage; (2) master: bobot > 60%, target persen > 100%, batas gate > 100%, dan ambang payout 100% memunculkan error inline + banner serta mengunci lanjut/cetak, perubahan arah `lower` tersimpan; (3) sales: kode kosong/ganda dan faktor 0 ditolak, persen 101% tidak valid, input hitungan hanya digit; (4) punishment & prorata: gate kritis gagal → Dibatasi Gate Rp 0, gate wajib gagal → partial dibatasi Rp 2.500.000, faktor 0,5 dengan realisasi setengah target → Optimal Rp 5.000.000.
- **E2E alur normal (Puppeteer, mock API):** 7/7 skenario tetap lulus pada versi aturan sebelumnya sebelum rombak v3; nilai contoh kini mengikuti hasil v3 di atas.
- **E2E aturan sales (Puppeteer, mock API):** 3/3 skenario lulus pada versi aturan sebelumnya (master wajib, realisasi wajib, draft → final).
- **Verifikasi live v4 (commit `d4dee67`, deploy production Ready):** `https://kpi-sales-calculator.vercel.app` dan `https://takar-mu.vercel.app` sama-sama 200 dengan bundle `index-l39T8SJC.js`; `/api/health` → `{"ok":true,"db":true,"region":"aws-ap-southeast-1"}` di kedua domain. E2E browser live v4 dengan API dimock (tanpa menulis Neon): 4/4 lulus di kedua domain (hierarki Maya Manager → Andi SPV → Sari Staff, bobot peran 40/35/25, rekap per Manager 99,1%, punishment gate). Smoke API nyata: `PUT` payload v3 sementara → 200 dengan `validation` server-side (termasuk `sales-manager-missing` untuk sales migrasi), `GET` mengembalikan workspace v4 termigrasi (`roleWeights` default, `role: staff`, `parentId: ""`); baris smoke test dihapus setelah pemeriksaan. axe-core lokal v4: 0 pelanggaran (master/sales/KPI desktop, sales/KPI mobile, hierarki invalid); PDF A4 valid & draft masing-masing 1 halaman (/Count 1) memuat peran + atasan dan bobot peran. Perbaikan aksesibilitas menyertai v4: aria-label tombol cetak diselaraskan dengan teks terlihat “Cetak / PDF” (Label in Name).
- **Verifikasi live v3 (commit `e00b085`, deploy production Ready):** `https://kpi-sales-calculator.vercel.app` dan `https://takar-mu.vercel.app` sama-sama 200 dengan bundle `index-EvDGsX5u.js`; `/api/health` → `{"ok":true,"db":true,"region":"aws-ap-southeast-1"}`. E2E browser live v3 dengan API dimock (tanpa menulis Neon): 4/4 lulus di kedua domain. Smoke API nyata: `PUT` payload v2 sementara → 200 dengan ringkasan `validation` server-side, `GET` mengembalikan workspace v3 termigrasi (kind/gate/kode/faktor/payout terisi); baris smoke test dihapus setelah pemeriksaan.
- **Verifikasi live aturan sales (commit `7c1a8a3`, deploy production Ready):** `https://kpi-sales-calculator.vercel.app` dan `https://takar-mu.vercel.app` sama-sama 200 dengan bundle baru `index-D8nFX0NN.js`; `/api/health` → `{"ok":true,"db":true,"region":"aws-ap-southeast-1"}`. E2E live dengan API dimock (tanpa menulis Neon): alur normal 7/7 lulus + E2E aturan sales 3/3 lulus (master invalid terkunci + error inline, realisasi kosong ≠ nol & draft, KPI draft tanpa insentif final, tim final setelah semua valid). Domain `kpi-sales-calculator.vercel.app` ditambahkan sebagai domain proyek Vercel agar otomatis mengikuti deployment production.
- **Deploy live Vercel + Neon (catatan historis v2):** API live `GET /api/health` → `{ ok: true, db: true, region: "aws-ap-southeast-1" }`; payload v2/v1 lama dimigrasikan otomatis ke v3 saat dibaca API; workspace invalid struktural → 400. Pada v3, respons API juga memuat ringkasan `validation` server-side.
- **Verifikasi ulang setelah rename & perbaikan dialog (commit `b1565c0`, deploy production Ready):** live `<title>`, meta description, H1, dan footer berbunyi "KPI Sales Calculator" tanpa sisa "Takar" di teks terlihat; E2E live 7/7 lulus dengan API dimock (tanpa menulis ke Neon), dialog ringkasan live utuh di 1440 & 390, axe-core lokal 0 pelanggaran (9 skenario), PDF A4 1 halaman, screenshot 1440/1024/768/390 tanpa overflow halaman. Data uji Neon dibersihkan setelah verifikasi (0 baris).
- **axe-core (WCAG 2.0/2.1/2.2 A/AA):** 0 pelanggaran pada 16 skenario - 9 skenario alur normal (desktop 1440 & mobile 390 untuk ketiga langkah, dialog reset, dialog ringkasan desktop & mobile) + 7 skenario aturan/draft (master invalid desktop/mobile, sales belum lengkap desktop/mobile, KPI draft desktop/mobile, master kosong).
- **Tampilan v3:** screenshot diperiksa pada 1440×900, 1024×768, 768×1024, 390×844 untuk ketiga langkah (kebijakan payout, kartu editor KPI, profil kode/faktor, chip gate, panel benefit/punishment) tanpa overflow halaman; `look.mjs` 1440/390 tanpa temuan. PDF A4 valid (sales & master) dan draft tetap 1 halaman.
- **Build & lint:** `npm run build` dan `npm run typecheck` lulus; `npm run lint` hanya menyisakan 1 peringatan upstream shadcn di `src/components/ui/button.tsx` (`react/only-export-components`).

## Asumsi & batasan

- Nama aplikasi yang tampil di UI adalah **KPI Sales Calculator** (bukan Takar/Takar Mu); identitas infrastruktur lama (repo GitHub, project Vercel/Neon `takar`, tabel `takar_sheets`, domain `takar-mu.vercel.app`) dipertahankan agar tautan live dan data yang sudah ada tetap berjalan.
- Data lembar disimpan di browser perangkat pengguna dan di Neon Postgres (Singapura) melalui `/api/sheet`; tidak ada akun/autentikasi sehingga keamanan bergantung pada ID tautan acak yang sulit ditebak (jangan simpan data rahasia di lembar ini).
- Perhitungan v4 adalah redesign yang disetujui pengguna: diminishing return di atas target, cap payout terpisah, gate benefit/punishment, tipe/arah KPI, prorata faktor target, hierarki Manager → SPV → Staff, dan bobot peran rekap (Manager > SPV > Staff) menggantikan rumus linear template lama. Nilai lama tetap tertelusur lewat `linearScore`, sedangkan skor final memakai capaian efektif.
- Bukan pengganti sistem HR/payroll: estimasi insentif bersifat simulasi untuk rapat, bukan pembayaran final.
- Font: Fraunces Variable & Geist Variable (SIL Open Font License) via `@fontsource-variable`.

Lihat [DESIGN.md](DESIGN.md) untuk keputusan visual dan [PRODUCT.md](PRODUCT.md) untuk kebenaran produk.
