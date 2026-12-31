# PRODUCT.md — KPI Sales Calculator

## Product truth

**KPI Sales Calculator** adalah kalkulator KPI dan insentif sales untuk manajer penjualan B2B di Indonesia. Satu halaman kerja dengan alur tiga langkah yang mengikuti cara kerja nyata: **Master Data dulu → isi sales per orang → buat KPI & insentif per orang**. Menggantikan template spreadsheet/HTML statis untuk rapat penentuan skema, bobot, target, dan evaluasi performa penjualan.

## Primary user and situation

- **Pengguna utama:** manajer sales / sales ops B2B yang memimpin rapat evaluasi kuartalan dan menetapkan insentif tim.
- **Situasi pakai:** rapat internal di laptop/desktop (1440–1024 px), lalu dibagikan sebagai PDF A4; sesekali dibuka di ponsel (390 px) untuk cek cepat.
- **Tugas utama:** menetapkan master (periode, batas maks, target bonus, indikator + bobot + target) sekali saja, mengisi realisasi tiap sales, lalu melihat skor akhir, status tier, dan estimasi insentif per orang — kemudian mencetak atau menyimpan PDF.

## What it makes possible

- **Satu master untuk semua sales:** nama, satuan, bobot, dan target indikator tidak diulang per orang; cukup diisi di langkah 1, lalu diisi realisasinya per sales di langkah 2.
- **Aturan sales yang ditegakkan:** master wajib valid (periode, bonus > Rp 0, minimal 1 indikator, nama & satuan terisi, nama unik, bobot > 0 total 100%, target > 0); sales wajib bernama unik dan semua realisasi terisi angka ≥ 0. Realisasi kosong tidak dianggap nol; hasil, insentif, salin ringkasan, dan cetak/PDF berstatus draft sampai seluruh aturan terpenuhi.
- Perhitungan capaian per indikator, skor akhir KPI, status tier, dan estimasi insentif per sales secara langsung saat angka diubah.
- Ringkasan tim: total sales, rata-rata skor, total estimasi insentif, status validitas bobot master.
- Validasi total bobot 100% dengan peringatan selisih dan tautan perbaikan antar-langkah; skema insentif tiga tier selalu terlihat sebagai acuan saat menyusun bobot/target.
- Simulasi skenario ("apa jika realisasi naik/turun") tanpa merusak data rapat karena ada reset ke template standar.
- Penyimpanan otomatis di perangkat (localStorage `kpi-sales-calculator.workspace.v2`, fallback `takar.workspace.v2`/`takar.sheet.v1`) + sinkronisasi cloud ke Neon Postgres (project `takar`, region Singapura `aws-ap-southeast-1`) lewat `/api/sheet`; lembar dapat dibuka ulang lewat tautan `?s=<id>`, dengan fallback lokal saat cloud tidak tersedia.
- Output cetak A4 yang bersih (satu halaman) per sales terpilih atau lembar master.
- Ringkasan evaluasi siap-bagikan: dialog berisi narasi skor/status/insentif sales terpilih, kontribusi terbesar, capaian terendah, salin ke papan klip, salin tautan lembar, dan aksi cetak.

## Alur & model data

1. **Master Data** — pengaturan evaluasi (`period`, `capMax`, `baseBonus`) + daftar `master.kpis` (nama, satuan, bobot, target). Tombol "Lanjut isi sales".
2. **Isi Sales** — daftar `sales` (nama + `actuals: Record<kpiId, string>`). Tambah sales, pilih sales, isi realisasi, lihat skor & estimasi live. Tombol "Lihat KPI & insentif".
3. **KPI & Insentif** — pilih sales, lihat panel hasil gelap (skor akhir, status, insentif, validitas bobot), tabel rincian read-only, salin ringkasan, buka dialog ringkasan, atau cetak/PDF.

Model workspace v2:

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

Data v1 lama (`takar.sheet.v1` di browser atau `sheet` di API) dimigrasikan otomatis menjadi workspace v2 dengan satu sales bernama `meta.salesName`; data `takar.workspace.v2` juga dibaca sebagai fallback. Batas: 100 indikator master, 50 sales, payload cloud ≤128 KB.

## Core rules (from the provided template)

- Pengaturan global: Periode Evaluasi (default "Q1 2027"), Batas Maks. Skor per Indikator 100–200% (default 120%; kosong/0 → 120%), Target Bonus/Komisi Penuh (default Rp 5.000.000).
- Indikator default (nama | satuan | bobot | target):
  1. Revenue / Omzet Penjualan | Rp Juta | 40 | 500
  2. Gross Profit Margin (GPM) | % | 15 | 20
  3. Akuisisi Klien Baru (PO Baru) | Klien | 15 | 4
  4. Collection Rate (Piutang Lancar) | % | 15 | 90
  5. Conversion Rate (Quotation ke PO) | % | 10 | 25
  6. Kepatuhan CRM & Laporan | Minggu | 5 | 4
- Sales contoh: **Andi Pratama** (realisasi 460 | 21 | 3 | 88 | 26 | 4) dan **Sari Dewi** (realisasi 520 | 22 | 5 | 92 | 28 | 4).
- `capaianMentah = target > 0 ? (realisasi / target) * 100 : 0`
- `capaianTerbatas = min(capaianMentah, batasMaks)`
- `skorBaris = (capaianTerbatas / 100) * bobot`
- `skorAkhirKPI = jumlah skorBaris`
- Total bobot valid bila tepat 100% (toleransi floating-point kecil); selain itu tampilkan peringatan selisih.
- Status & multiplier bonus: ≥100% Optimal (multiplier = skor/100); 85–<100% Memenuhi Sebagian (multiplier = skor/100); <85% Di Bawah Target (bonus Rp 0).
- `estimasiBonus = targetBonus * multiplier`, dibulatkan ke Rupiah terdekat, format `id-ID`.
- Data default menghasilkan Andi Pratama 93,87% / Rp 4.693.333 (Memenuhi Sebagian), Sari Dewi 107,63% / Rp 5.381.667 (Optimal), rata-rata tim 100,75%, total Rp 10.075.000.
- Aksi: tambah/hapus indikator master (hapus ikut memangkas realisasi sales), tambah/hapus sales, undo dalam 7 detik, reset ke template standar dengan konfirmasi, salin ringkasan, salin tautan, cetak/simpan PDF.
- **Aturan validasi & finalisasi (lapisan gerbang, rumus inti tetap identik):**
  - Master: periode tidak kosong; `baseBonus` numerik > 0; minimal 1 indikator; `name` dan `unit` tiap indikator terisi; `name` unik setelah trim/lowercase/spasi dinormalkan; `weight` numerik > 0 dan total tepat 100% (toleransi floating-point); `target` numerik > 0. Field yang melanggar ditandai `aria-invalid` + pesan inline; banner merangkum isu; tombol "Lanjut isi sales" nonaktif selama master belum valid.
  - Sales: minimal 1 sales; `name` terisi dan unik setelah normalisasi yang sama; seluruh realisasi untuk setiap `kpiId` di master wajib terisi angka ≥ 0. String kosong = belum diisi (bukan 0), angka `0` eksplisit = terisi sah. Input realisasi kosong ditandai "Belum diisi" dan skor baris "—"; nama default sales/indikator baru dibuat unik otomatis. Tombol "Lihat KPI & insentif" (atas bawah) nonaktif sampai master valid dan seluruh sales valid; stepper tetap bisa membuka langkah 3 untuk melihat draft.
  - Finalisasi: status final per sales = master valid dan aturan sales orang tersebut valid. Jika belum final: `ResultPanel` menampilkan "Skor sementara (draft)", status "Belum final", estimasi insentif "—", peringatan alasan, tombol salin nonaktif; `KpiStep` menampilkan total tim "Belum final" dan banner isu; tombol Ringkasan & Cetak/PDF header nonaktif; `PrintSheet` (termasuk Ctrl+P) mencetak "DRAFT — BELUM FINAL" + daftar isu; narasi ringkasan diawali "DRAFT:"; `SummaryDialog` menonaktifkan salin/cetak. Tautan `?s=` tetap boleh disalin untuk kolaborasi draft.
  - Komputasi pratinjau tetap memakai rumus acuan (realisasi kosong/tidak valid dihitung 0 hanya untuk pratinjau), dengan field tambahan `actualMissing`, `actualInvalid`, `missingKpiIds`, `invalidKpiIds`, `dataComplete`; validator murni tersedia di `validateMaster`, `validateSales`, `validateWorkspace`.

## Scope and non-goals

- **Termasuk:** aplikasi web satu halaman, alur stepper tiga langkah, perhitungan real-time, persistensi localStorage + migrasi v1, sinkronisasi Neon Postgres (Singapura) via Vercel Functions, tautan lembar `?s=<id>` + salin tautan, state kosong, aksesibilitas keyboard, tampilan cetak A4, responsif 1440/1024/768/390, dialog ringkasan + salin papan klip, daftar sales dengan status per orang, skema insentif, toast undo.
- **Model keamanan cloud:** tanpa login; ID lembar acak 13 karakter (≈62 bit) berfungsi sebagai kunci tautan. Validasi server ketat (`isValidWorkspace`, maks 100 KPI, 50 sales, payload ≤128 KB). Jangan gunakan untuk data rahasia.
- **Bukan halaman pemasaran:** tidak ada landing page, copy notes pemasaran, atau alur onboarding; semua teks berorientasi tugas (lihat DESIGN.md).
- **Tidak termasuk:** login/akun, kontrol akses per pengguna, realtime multi-pengguna, integrasi CRM/ERP, ekspor spreadsheet, atau klaim bisnis di luar skema yang diberikan.
- **Asumsi (karena brief tidak menentukan):** nama produk yang tampil di web adalah "KPI Sales Calculator" sesuai permintaan pengguna; aplikasi dibangun sebagai SPA React + Vite + Tailwind v4 + shadcn/ui dengan Vercel Functions + Neon Postgres (Singapura); tidak ada data tim nyata yang disediakan.

## Evidence and constraints

- Sumber kebenaran fungsi: file template HTML yang dilampirkan pengguna ("Kalkulator & Pembuat KPI Sales"); rumus KPI/insentif dipertahankan identik.
- Bahasa antarmuka: Indonesia; format Rupiah `id-ID`.
- Tidak ada merek, logo, atau aset perusahaan yang diberikan; wordmark "KPI Sales Calculator" dan tally mark sederhana dibuat untuk aplikasi ini.
- Aksesibilitas: target WCAG AA, fokus keyboard terlihat, kontrol berlabel, kontras teks ≥4.5:1 untuk teks normal.

## Platform

Web (desktop-first, responsive mobile web). Tidak ada aplikasi native.
