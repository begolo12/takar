# PRODUCT.md — Takar

## Product truth

**Takar** adalah kalkulator KPI dan insentif sales untuk manajer penjualan B2B di Indonesia. Satu halaman kerja yang menggantikan template spreadsheet/HTML statis untuk rapat penentuan skema, bobot, target, dan evaluasi performa penjualan.

## Primary user and situation

- **Pengguna utama:** manajer sales / sales ops B2B yang memimpin rapat evaluasi kuartalan dan menetapkan insentif tim.
- **Situasi pakai:** rapat internal di laptop/desktop (1440–1024 px), lalu dibagikan sebagai PDF A4; sesekali dibuka di ponsel (390 px) untuk cek cepat.
- **Tugas utama:** mengisi konteks tim/periode, menyesuaikan indikator/bobot/target/realisasi, melihat skor akhir dan estimasi bonus secara langsung, lalu mencetak atau menyimpan PDF.

## What it makes possible

- Perhitungan capaian per indikator dan skor akhir KPI secara langsung saat angka diubah.
- Validasi total bobot 100% dan estimasi insentif proporsional sesuai skema rapat.
- Simulasi skenario ("apa jika realisasi naik/turun") tanpa merusak data rapat karena ada reset ke template standar.
- Penyimpanan otomatis di perangkat (localStorage) + sinkronisasi cloud ke Neon Postgres (project `takar`, region Singapura `aws-ap-southeast-1`) lewat `/api/sheet`; lembar dapat dibuka ulang lewat tautan `?s=<id>`, dengan fallback lokal saat cloud tidak tersedia.
- Output cetak A4 yang bersih (satu halaman).
- Ringkasan evaluasi siap-bagikan: dialog berisi narasi skor/status/insentif, kontribusi terbesar, capaian terendah, salin ke papan klip, dan aksi cetak.
- Navigasi cepat lewat rail kiri (desktop): lompat ke Hasil / Indikator / Skema, tambah indikator, cetak, plus indikator progres baca.
- Penggaris tier visual yang menempatkan skor akhir pada tiga zona (<85%, 85–<100%, ≥100%) dengan penanda skor.

## Core rules (from the provided template)

- Konteks: Nama Sales/Tim (default "Tim Sales B2B"), Periode Evaluasi (default "Q1 2027"), Batas Maks. Skor per Indikator 100–200% (default 120%), Target Bonus/Komisi Penuh (default Rp 5.000.000).
- Indikator default (nama | satuan | bobot | target | realisasi):
  1. Revenue / Omzet Penjualan | Rp Juta | 40 | 500 | 460
  2. Gross Profit Margin (GPM) | % | 15 | 20 | 21
  3. Akuisisi Klien Baru (PO Baru) | Klien | 15 | 4 | 3
  4. Collection Rate (Piutang Lancar) | % | 15 | 90 | 88
  5. Conversion Rate (Quotation ke PO) | % | 10 | 25 | 26
  6. Kepatuhan CRM & Laporan | Minggu | 5 | 4 | 4
- `capaianMentah = target > 0 ? (realisasi / target) * 100 : 0`
- `capaianTerbatas = min(capaianMentah, batasMaks)`
- `skorAkhir = (capaianTerbatas / 100) * bobot`
- `skorAkhirKPI = jumlah skorAkhir`
- Total bobot valid bila tepat 100%; selain itu tampilkan peringatan selisih.
- Status & multiplier bonus: ≥100% Optimal (multiplier = skor/100); 85–<100% Memenuhi Sebagian (multiplier = skor/100); <85% Di Bawah Target (bonus Rp 0).
- `estimasiBonus = targetBonus * multiplier`, dibulatkan ke Rupiah terdekat, format `id-ID`.
- Data default menghasilkan Skor Akhir KPI 93,9% (93,8667%) dan Estimasi Insentif Rp 4.693.333.
- Aksi: tambah indikator, hapus indikator, reset ke template standar dengan konfirmasi, cetak/simpan PDF.

## Scope and non-goals

- **Termasuk:** aplikasi web satu halaman, perhitungan real-time, persistensi localStorage, sinkronisasi Neon Postgres (Singapura) via Vercel Functions, tautan lembar `?s=<id>` + salin tautan, state kosong, aksesibilitas keyboard, tampilan cetak A4, responsif 1440/1024/768/390, rail navigasi desktop, dialog ringkasan + salin papan klip, penggaris tier, indikator progres baca.
- **Model keamanan cloud:** tanpa login; ID lembar acak 13 karakter (≈62 bit) berfungsi sebagai kunci tautan. Validasi server ketat (`isValidSheet`, maks 100 KPI, payload ≤64 KB). Jangan gunakan untuk data rahasia.
- **Bukan halaman pemasaran:** tidak ada landing page, copy notes pemasaran, atau alur onboarding; semua teks berorientasi tugas (lihat DESIGN.md).
- **Tidak termasuk:** login/akun, kontrol akses per pengguna, realtime multi-pengguna, integrasi CRM/ERP, ekspor spreadsheet, atau klaim bisnis di luar skema yang diberikan.
- **Asumsi (karena brief tidak menentukan):** nama produk "Takar" dipilih sebagai working title; aplikasi dibangun sebagai SPA React + Vite + Tailwind v4 + shadcn/ui dengan Vercel Functions + Neon Postgres (Singapura); tidak ada data tim nyata yang disediakan.

## Evidence and constraints

- Sumber kebenaran fungsi: file template HTML yang dilampirkan pengguna ("Kalkulator & Pembuat KPI Sales").
- Bahasa antarmuka: Indonesia.
- Tidak ada merek, logo, atau aset perusahaan yang diberikan; wordmark "Takar" dibuat untuk prototipe ini.
- Aksesibilitas: target WCAG AA, fokus keyboard terlihat, kontrol berlabel, kontras teks ≥4.5:1 untuk teks normal.

## Platform

Web (desktop-first, responsive mobile web). Tidak ada aplikasi native.
