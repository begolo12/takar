# DESIGN.md — Takar

Dokumen ini mencatat keputusan visual final setelah pembangunan ulang dengan arah **Takar** dan penyempurnaan menggunakan checker Taste + Impeccable.

## Arah visual

**Meja kerja ledger editorial-keuangan.** Takar terasa seperti lembar kerja akuntan yang tenang: kertas sage pucat bergaris halus, tipografi serif display untuk judul dan angka utama, data tabular sans untuk angka, satu panel hasil gelap sebagai laba-laba (spine) di kanan, dan rail navigasi gelap di kiri seperti punggung buku besar. Tidak ada gradien dekoratif, glow ungu, kartu kaca, atau ornamen AI generik.

Kata kunci: tenang, presisi, hangat, dapat diaudit.

## Palet

Token didefinisikan di `src/index.css` (`:root`) dan dipetakan ke Tailwind v4 lewat `@theme inline`.

| Peran | Token | Nilai | Catatan |
| --- | --- | --- | --- |
| Kertas | `--paper` | `#edf0e8` | Sage pucat, bukan cream; kontras teks utama 14,3:1 |
| Kertas terangkat | `--paper-raised` | `#f8f9f3` | Kartu tier aktif, dialog, hover |
| Kertas dalam | `--paper-deep` | `#e1e6dc` | Strip bobot, kartu tier pasif |
| Tinta | `--ink` | `#1c211d` | Teks utama, rail, tombol salin |
| Tinta lembut / redup | `--ink-soft` / `--ink-mute` | `#414a42` / `#5c675d` | Sekunder & label (≥4,5:1 di atas kertas) |
| Garis | `--line` / `--line-soft` / `--line-strong` | `#ccd3c7` / `#dee4d9` / `#a9b3a7` | Hairline ledger |
| Aksen terakota | `--brand` / `--brand-strong` / `--brand-soft` | `#b44023` / `#953218` / `#f3ddd4` | CTA utama, tier aktif, penanda |
| Slab gelap | `--slab` / `--slab-2` | `#1f2923` / `#2a372f` | Panel hasil |
| Teks slab | `--slab-ink` / `--slab-muted` | `#f6f0e4` / `#b8bcb2` | Di atas slab |
| Semantik | `--forest` / `--amber` / `--brick` (+ `-soft`, `-light`) | hijau tua / kuning tua / bata | Status tier, validasi, progress bar |

Tidak ada radial glow berwarna pada panel hasil; kedalaman dibuat dengan slab gelap solid, sheen linear netral sangat tipis, dan bayangan netral rapat (`0 28px 44px -28px rgba(10,16,12,0.28)`).

## Tipografi

- **Display:** Fraunces Variable (self-host `@fontsource-variable/fraunces/full.css`) — wordmark "Takar", h1, h2, angka skor, judul tier, judul dialog. Aksis opsz/SOFT membuat angka skor terasa seperti angka cetak.
- **UI & data:** Geist Variable (self-host `@fontsource-variable/geist`) — label, tabel, input, tombol, catatan. Angka memakai `tnum` (tabular lining) agar kolom sejajar.
- **Hierarki:** h1 28/30 px (Fraunces), h2 24/26 px, body 12,5–13,5 px, label minimum **12 px** (tidak ada teks <12 px di desktop), angka skor 82 px sebagai satu-satunya *display numeral* yang boleh keluar dari skala (ditandai `data-reveal="count"`).

## Layout

- **Container:** `.shell` selebar maksimum 1248 px; di ≥1024 px lebarnya `min(100% - 176px, 1248px)` tanpa padding (margin 88–96 px kiri-kanan, simetris) sehingga garis konten semua bagian sejajar di x = 96/1344 pada 1440.
- **Rail navigasi** (`PortalRail`, ≥1024 px): 76 px, `position: fixed`, latar `#1b231e`, logo tally 40 px berwarna terakota, tiga tujuan bagian (Hasil, Indikator, Skema) dengan tooltip dan indikator aktif (bar terakota di tepi kiri), pemisah, tombol tambah indikator, dan tombol cetak di bawah. Di <1024 px rail disembunyikan; aksi tetap tersedia di header dan panel.
- **Workbench** (`main.shell.workbench`): grid dua kolom di ≥1024 px — ledger KPI + skema di kiri (1,92fr), panel hasil sticky di kanan (min 318 px, 1fr) — dan satu kolom (Hasil → Indikator → Skema) di bawahnya. Jarak antarsection 56 px di ponsel, 72 px di ≥768 px.
- **Tabel ledger → kartu:** ≥1360 px: tabel 8 kolom dengan header kolom dan baris total; <1360 px: setiap baris menjadi kartu ledger 12-kolom (nama, satuan, bobot/target/realisasi, capaian + skor); <560 px: kartu lebih ringkas. Semua input memiliki label terlihat (header kolom / label kartu) dan `aria-labelledby` ke header kolom.
- **Lembar cetak:** A4 portrait, margin 12–13 mm, kop cetak dua sisi, panel hasil putih bergaris, tabel penuh, skema tier tiga kolom, tanpa rail/tombol/animasi. PDF terverifikasi 1 halaman.

## Komponen kunci

- **ResultPanel** (`section#hasil`, `data-own data-signature`): slab gelap dengan label "Hasil evaluasi", konteks tim & pill periode, skor akhir besar, status tier, estimasi insentif, strip "Total bobot" berlatar lembut (tanpa garis), tombol **Salin ringkasan** solid krem, dan garis progres scroll 2 px di tepi atas panel (CSS `scroll()` timeline, hanya saat motion diizinkan).
- **KpiTable** (`section#indikator`): heading + tombol Tambah, tabel/kartu, footer total dengan validasi bobot. Progress bar capaian memakai warna tier (hijau ≥100%, amber 85–<100%, bata <85%); label "dibatasi N%" muncul saat cap aktif.
- **SchemeNotes** (`section#skema`): **penggaris tier** (`role="img"`, tiga zona berwarna: <85%, 85–<100%, ≥100% dengan skala 0–120% atau mengikuti batas maks) dengan penanda skor saat ini; tiga kartu tier (`<dl>`) dengan kartu aktif terangkat dan bar terakota; catatan disingkat + tombol **Buka ringkasan**.
- **Status cloud:** indikator di header (ikon CloudCheck/CloudUpload/CloudOff + teks "Tersimpan di cloud", "Menyinkronkan…", "Tersimpan di perangkat") mengikuti sinkronisasi Neon lewat `/api/sheet`; dialog ringkasan menambah tombol "Salin tautan" (`?s=<id>`).
- **SummaryDialog** (`SummaryDialog.tsx`, Radix Dialog via shadcn): judul serif, konteks tim · periode, narasi siap-bagikan, daftar fakta (kontribusi terbesar, capaian terendah), status salin `aria-live`, tombol Salin ringkasan & Cetak / PDF. Overlay digelapkan (`rgba(18,25,20,0.46)` + blur 3 px).
- **Dialog reset** (AlertDialog): konfirmasi sebelum mengembalikan meta + 6 indikator contoh.
- **Toast urungkan:** muncul 7 detik setelah penghapusan, dapat diakses keyboard.
- **BrandMark:** tally mark 4 goresan + garis miring, dipakai di rail.

## Gerak

- **Entrance hero:** tiga bagian panel hasil (baris skor, blok bonus, tombol salin) naik halus 7 px dalam 420 ms dengan stagger 70 ms; bagian KPI & skema menyusul saat muat (tanpa opacity 0 agar angka selalu terbaca).
- **Progress scroll:** garis 2 px di tepi atas panel hasil mengisi mengikuti `scroll(root)` (`@supports (animation-timeline: scroll())`).
- **Reduced motion:** semua animasi/transisi dipangkas ke 0,01 ms; elemen tetap terlihat (tanpa opacity 0).
- **Cetak:** animasi dinonaktifkan, transform dinormalkan.

## Aksesibilitas

- Struktur: skip link "Lewati ke konten utama" sebagai fokus pertama; h1 → h2 berurutan; setiap section memiliki heading atau label; tabel memakai `scope="col"` dan `caption` tersembunyi; label kolom terhubung lewat `aria-labelledby`; ikon dekoratif `aria-hidden`.
- Fokus: cincin fokus 2 px terakota pada kontrol kustom & slab (outline transparan 2 px + box-shadow 2 px untuk input ledger, border + garis bawah terakota untuk meta strip, outline `#f4a58d` pada rail & tombol gelap). Tidak ada aturan yang menghapus outline tanpa pengganti.
- Kontras: teks utama `#1c211d` di atas `#edf0e8` = 14,3:1; teks redup `#5c675d` = 5,3:1; teks panel `#f6f0e4`/`#b8bcb2` di atas `#1f2923` lolos AA; label ≥12 px di semua viewport.
- Dialog: Radix Dialog/AlertDialog dengan focus trap, `Escape` menutup, judul & deskripsi terhubung.
- Target sentuh: tombol header & rail ≥40–44 px; tombol hapus 36–40 px dengan area klik yang lapang.

## Catatan Taste / Impeccable

- **Impeccable detect** (file & URL 1440×900, 390×844): `[]` (0 temuan).
- **Palet:** latar cream `#f4efe5` diganti sage `#edf0e8` untuk menghindari sinyal "cream AI"; semua teks kecil <12 px dinaikkan ke ≥12 px; copy footnote dipendekkan/dipindah.
- **Taste consistency** (quick 1440/390): FAIL turun dari 50 → 1 (section-air akibat layout dua kolom, lihat waiver). Temuan yang diperbaiki nyata: heading h1 hierarki & line-box, tombol CTA hero yang dikenali (fill solid), `too-much-text` panel hasil (dipangkas ke ≤32 kata), hairline berlebih (strip bobot tanpa border, divider dihapus, border meta band dihapus), `card-visual` & border section (section `data-own`), `container-edges` (container query `.wrap` + `display: contents` pada `#root`), motion (entrance + scroll progress).
- **Waiver** (`.taste-skill/waivers.json`, 4 entri): satu untuk `section-air` (panel hasil & ledger berdampingan dalam grid dua kolom), tiga untuk `copy-notes`/`brief-ask`/`signature-notes` (Takar adalah alat internal, bukan landing page; fakta & asumsi produk dicatat di `PRODUCT.md`, bukan copy notes pemasaran).
- **Lain-lain:** axe-core 0 pelanggaran (5 skenario), E2E 18/18, unit test 10/10, build & typecheck lulus, print 1 halaman.

## Berkas terkait

- `src/index.css` — implementasi token, layout, komponen, cetak.
- `src/components/takar/*` — komponen khas Takar.
- `PRODUCT.md` — kebenaran produk, rumus, asumsi.
- `README.md` — cara menjalankan, fitur, verifikasi.
