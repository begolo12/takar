# DESIGN.md — KPI Sales Calculator

Dokumen ini mencatat keputusan visual final arah **KPI Sales Calculator** setelah perombakan alur tiga langkah yang lebih intuitif dan compact.

## Arah visual

**Meja kerja ledger editorial-keuangan yang ringkas.** KPI Sales Calculator terasa seperti lembar kerja akuntan yang tenang: kertas sage pucat bergaris halus, tipografi serif display untuk judul dan angka utama, data tabular sans untuk angka, satu panel hasil gelap sebagai fokus di langkah KPI, dan stepper di header sebagai tulang punggung alur kerja. Tidak ada gradien dekoratif, glow ungu, kartu kaca, atau ornamen AI generik.

Kata kunci: tenang, presisi, hangat, terurut, dapat diaudit.

## Palet

Token didefinisikan di `src/index.css` (`:root`) dan dipetakan ke Tailwind v4 lewat `@theme inline`.

| Peran | Token | Nilai | Catatan |
| --- | --- | --- | --- |
| Kertas | `--paper` | `#edf0e8` | Sage pucat, bukan cream; kontras teks utama 14,3:1 |
| Kertas terangkat | `--paper-raised` | `#f8f9f3` | Kartu, dialog, stepper aktif |
| Kertas dalam | `--paper-deep` | `#e1e6dc` | Track stepper, bar capaian, chip |
| Tinta | `--ink` | `#1c211d` | Teks utama, toast, tombol salin |
| Tinta lembut / redup | `--ink-soft` / `--ink-mute` | `#414a42` / `#5c675d` | Sekunder & label (≥4,5:1 di atas kertas) |
| Garis | `--line` / `--line-soft` / `--line-strong` | `#ccd3c7` / `#dee4d9` / `#a9b3a7` | Hairline ledger |
| Aksen terakota | `--brand` / `--brand-strong` / `--brand-soft` | `#b44023` / `#953218` / `#f3d9cf` | CTA utama, langkah aktif, penanda |
| Slab gelap | `--slab` / `--slab-2` | `#1f2923` / `#2a372f` | Panel hasil |
| Teks slab | `--slab-ink` / `--slab-muted` | `#f6f0e4` / `#b8bcb2` | Di atas slab |
| Semantik | `--forest` / `--amber` / `--brick` (+ `-soft`, `-light`) | hijau tua / kuning tua / bata | Status tier, validasi, progress bar |

Tidak ada radial glow berwarna pada panel hasil; kedalaman dibuat dengan slab gelap solid, sheen linear netral sangat tipis, dan bayangan netral rapat.

## Tipografi

- **Display:** Fraunces Variable (self-host `@fontsource-variable/fraunces/full.css`) — wordmark "KPI Sales Calculator" (dua baris kompak di header), judul langkah, judul kartu, angka skor, judul dialog, judul tier.
- **UI & data:** Geist Variable (self-host `@fontsource-variable/geist`) — label, tabel, input, tombol, catatan. Angka memakai `tnum` (tabular lining) agar kolom sejajar.
- **Hierarki:** brand 19 px dua baris, judul langkah `clamp(28–36 px)`, judul kartu 19 px, body 12–13,5 px, label minimum **12 px** (tidak ada teks <12 px di desktop), angka skor panel hasil `clamp(44–60 px)`, angka bonus `clamp(24–31 px)`.

## Layout

- **Header sticky (`.topbar`):** brand tally + wordmark, **stepper tiga langkah** (`Master Data → Isi Sales → KPI & Insentif`) dengan nomor bulat dan chip jumlah (indikator di langkah 1, sales di langkah 2–3), indikator status sinkron, tombol Reset, Ringkasan, dan Cetak/PDF. Di <900 px stepper turun ke baris sendiri dengan label pendek; di <560 px label tombol aksi disembunyikan (ikon + aria-label tetap).
- **Container:** `.shell` maks 1232 px dengan padding samping `clamp(16px, 4vw, 40px)`; latar kertas bertekstur halus.
- **Langkah 1 — Master Data:** `.master-layout` dua kolom (`minmax(0,1fr) 312px`) di ≥1024 px: kiri berisi kartu pengaturan (grid 3 kolom: periode, batas maks, target bonus) dan kartu tabel indikator master; kanan sticky (`top: 84px`) berisi kartu skema insentif tiga tier + kartu catatan alur dengan tombol lanjut. Di <1024 px panel samping menjadi grid dua kolom di bawah konten; di <860 px satu kolom; di <374 px grid pengaturan satu kolom.
- **Langkah 2 — Isi Sales:** `.work-split` grid `264px minmax(0,1fr)` di ≥1024 px: panel daftar sales sticky (chip jumlah, tombol Tambah, item sales dengan avatar inisial, skor · insentif, titik status, chevron) + kartu detail sales terpilih (nama serif editable, mini-stat Skor & Estimasi, hapus, tabel realisasi dengan capaian progress bar & skor, footer total). Di <1024 px daftar sales menjadi strip kartu horizontal scroll dan detail penuh di bawahnya. Banner peringatan bobot muncul dengan tautan "Perbaiki di Master Data".
- **Langkah 3 — KPI & Insentif:** strip ringkasan tim 4 kolom (2 kolom di <860 px), lalu `.work-split` daftar sales + `ResultPanel` gelap horizontal (grid skor | bonus, rata di ponsel) dan kartu rincian KPI read-only.
- **Tabel ledger → kartu:** di ≥720 px tabel penuh dengan header kolom (Master 5 kolom; realisasi/rincian 7 kolom) dan baris total. Di <720 px `thead` disembunyikan dan tiap baris menjadi kartu grid berlabel (`data-label` + `::before`), tombol hapus indikator di pojok kartu, footer total menjadi kartu ringkasan.
- **Lembar cetak (`PrintSheet`):** disembunyikan di layar; saat `@media print` `.app-shell` disembunyikan dan `.print-sheet` tampil. A4 portrait, margin 12-13 mm, kop dua sisi (KPI Sales Calculator · periode · nama sales / "Master Data"), empat kartu ringkasan (skor slab gelap), tabel KPI dengan capaian + catatan batas, total, skema tier tiga kolom, catatan pembulatan, footer. Untuk data draft, kop menampilkan label bata "DRAFT — BELUM FINAL", kartu skor berlabel sementara, insentif "—", baris realisasi kosong "Belum diisi", dan kotak daftar aturan yang belum terpenuhi. PDF terverifikasi 1 halaman untuk lembar sales maupun master valid.

## Komponen kunci

- **Stepper** (`nav.stepper`): tab aktif kartu terangkat dengan nomor bulat terakota; `aria-current="step"`; klik langsung berpindah langkah.
- **MasterStep** (`MasterStep.tsx`): kartu pengaturan dengan input garis-bawah (bukan kotak) + prefix `Rp` / suffix `%`; field wajib yang kosong/0 ditandai garis & latar bata + pesan error; banner bata "Aturan master belum terpenuhi (N)" merangkum isu; tabel KPI master dengan input editable per baris, error inline per sel (nama/satuan/bobot/target), dan footer validasi total bobot (`Valid (100%)` hijau atau `Harus 100% · selisih …` amber). Tombol "Lanjut isi sales" nonaktif sampai master valid. Indikator baru langsung fokus & terpilih.
- **SalesStep** (`SalesStep.tsx`) + **PeopleList** (`PeopleList.tsx`): daftar sales di kiri, detail realisasi di kanan. Nama sales wajib/unik dengan error inline; banner kuning bila ada realisasi belum diisi; input realisasi kosong bergaris bata dengan placeholder "—", kolom Capaian menampilkan "Belum diisi", Skor "—", total skor "—" selama draft; progress bar tier (hijau ≥100%, amber 85–<100%, bata <85%) + catatan "batas N%" saat cap aktif. Mini-stat menampilkan "Skor sementara" dan "Belum final" sampai valid. Tombol "Lihat KPI & insentif" di header/bawah nonaktif sampai master dan seluruh sales valid. Daftar sales menampilkan status "Master belum valid"/"N realisasi belum diisi"/"Nama sales ganda" dengan titik status abu. Sales baru langsung fokus ke nama.
- **KpiStep** (`KpiStep.tsx`) + **ResultPanel** (`ResultPanel.tsx`): strip ringkasan tim di atas (nilai tim "Belum final" bila ada isu, disertai banner bata + tautan perbaiki); panel gelap per sales dengan eyebrow "Hasil evaluasi KPI", nama sales serif, pill periode, skor besar, status tag (optimal/sebagian/bawah atau "Belum final" draft), estimasi insentif (atau "—" saat draft), pill total bobot + badge Valid, peringatan alasan draft, dan tombol **Salin ringkasan** krem (nonaktif saat draft).
- **SchemeNote** (`SchemeNote.tsx`): kartu skema insentif tiga tier (`<85%`, `85% – <100%`, `≥100%`) + daftar "Aturan penilaian" (minimal 1 indikator, nama/satuan wajib & unik, bobot > 0 total 100%, target > 0, nama sales unik, realisasi wajib angka ≥ 0, kosong ≠ nol, hasil final hanya jika semua aturan terpenuhi) + catatan pembulatan.
- **Dialog ringkasan** (`SummaryDialog.tsx`, Radix Dialog): judul serif, konteks sales · periode, narasi siap-bagikan, fakta kontribusi terbesar & capaian terendah, status salin `aria-live`, tombol Salin ringkasan, Salin tautan (`?s=<id>`), Cetak / PDF.
- **Dialog reset** (AlertDialog): konfirmasi sebelum mengembalikan master + 2 sales contoh; reset mengembalikan langkah ke Master Data.
- **Toast urungkan:** muncul 7 detik setelah penghapusan indikator/sales, memulihkan snapshot workspace utuh.
- **BrandMark:** tally mark 4 goresan + garis miring, dipakai di header dan lembar cetak.

## Gerak

- Transisi halus 120–160 ms pada hover/fokus/stepper; tanpa entrance opacity 0 agar angka selalu terbaca.
- **Reduced motion:** semua animasi/transisi dipangkas ke 0,01 ms; `scrollIntoView` memakai `auto` saat reduced motion.

## Aksesibilitas

- Struktur: skip link "Lewati ke konten utama" sebagai fokus pertama; h1 (brand) → h2 (judul langkah) → h3 (kartu) berurutan; setiap section memiliki heading atau label; ikon dekoratif `aria-hidden`.
- Fokus: cincin fokus 2 px terakota pada tombol, tab, input, link; input memakai garis bawah/ring terakota; outline `#f4a58d` pada kontrol di atas panel gelap. Tidak ada aturan yang menghapus outline tanpa pengganti.
- Kontras: teks utama `#1c211d` di atas `#edf0e8` = 14,3:1; teks redup `#5c675d` = 5,3:1; teks panel `#f6f0e4`/`#b8bcb2` di atas `#1f2923` lolos AA; label ≥12 px di semua viewport.
- Form: setiap input memiliki label terlihat atau `aria-label`; input realisasi memuat nama sales; progress bar memakai `role="progressbar"` + `aria-valuetext`.
- Dialog: Radix Dialog/AlertDialog dengan focus trap, `Escape` menutup, judul & deskripsi terhubung.
- Target sentuh: tombol header 40 px, tombol utama 42 px, input tabel 34 px dengan baris lapang; tombol hapus 34–38 px.

## Verifikasi visual

- Screenshot nyata 1440×900, 1024×768, 768×1024, 390×844 untuk ketiga langkah (18 gambar) diperiksa; tanpa overflow horizontal; font self-host termuat.
- axe-core (WCAG 2.0/2.1/2.2 A/AA): 0 pelanggaran pada 9 skenario (desktop/mobile ketiga langkah, dialog reset, dialog ringkasan desktop/mobile).
- Cetak: PDF 1 halaman untuk lembar sales (Andi Pratama) dan lembar master tanpa sales.

## Berkas terkait

- `src/index.css` — implementasi token, layout, komponen, tabel responsif, cetak A4.
- `src/components/kpi/*` — komponen khas KPI Sales Calculator.
- `PRODUCT.md` — kebenaran produk, alur, model data, rumus, asumsi.
- `README.md` — cara menjalankan, fitur, verifikasi.
