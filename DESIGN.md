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
- **Langkah 1 — Master Data:** `.master-layout` dua kolom (`minmax(0,1fr) 312px`) di ≥1024 px: kiri berisi kartu pengaturan (periode, batas maks. capaian, target bonus), kartu kebijakan benefit & punishment (grid 4 kolom: ambang benefit, multiplier maks., nilai poin > target, cap gate wajib, lantai benefit, akuntabilitas Manager/SPV) dengan blok **Bobot peran dalam rekap manager** di bawahnya (grid 3 kolom Manager/SPV/Staff), bar status periode di atas langkah (chip Draft/Final/Terkunci + tombol transisi), dan kartu indikator master berisi **kartu editor per KPI** (nama + hapus, lalu grid satuan/tipe/arah/gate dan bobot/target/prorata/batas gate); kanan sticky (`top: 84px`) berisi kartu skema benefit & punishment + kartu catatan alur. Di <1024 px panel samping menjadi grid dua kolom di bawah konten; di <860 px editor KPI menjadi 2 kolom dan panel satu kolom; di <560 px editor KPI satu kolom.
- **Langkah 2 — Isi Sales:** `.work-split` grid `264px minmax(0,1fr)` di ≥1024 px: panel daftar sales sticky **berkelompok per Manager** (kepala grup kode · nama + jumlah bawahan, item terindentasi per level dengan **chip peran** Manager/SPV/Staff berwarna semantik ringan, avatar inisial, skor · insentif, titik status termasuk gate, chevron; grup "Belum diatur" untuk rantai yang belum lengkap) + kartu detail sales terpilih (nama serif editable, mini-stat Skor & Estimasi, grid profil **kode sales + peran (select) + atasan langsung (select sesuai level) + faktor target** (helper menegaskan faktor hanya untuk KPI nominal/jumlah), hapus, tabel realisasi dengan chip gate, target efektif, capaian progress bar & skor, footer total). Di <1024 px daftar sales menjadi strip kartu horizontal scroll (kepala grup menjadi kartu sempit) dan detail penuh di bawahnya.
- **Langkah 3 — KPI & Insentif:** strip ringkasan tim 4 kolom (2 kolom di <860 px) dengan agregat final valid-only dan label **rata-rata tertimbang peran**, seksi **Rekap per Manager** (kartu per manager: skor tim tertimbang subtree, rata-rata per level Manager/SPV/Staff beserta bobotnya, jumlah SPV/staff langsung & bawahan, total insentif, hitungan gated; kosong berisi petunjuk menetapkan Manager), lalu `.work-split` daftar sales + `ResultPanel` gelap horizontal (grid skor | bonus, daftar alasan benefit/punishment, rata di ponsel) dan kartu rincian KPI read-only.
- **Tabel ledger → kartu:** di ≥720 px tabel realisasi/rincian penuh 7 kolom dengan baris total; editor master adalah kartu (bukan tabel) di semua viewport. Di <720 px `thead` tabel disembunyikan dan tiap baris menjadi kartu grid berlabel (`data-label` + `::before`), footer total menjadi kartu ringkasan.
- **Lembar cetak (`PrintSheet`):** disembunyikan di layar; saat `@media print` `.app-shell` disembunyikan dan `.print-sheet` tampil. A4 portrait, margin 12-13 mm, kop dua sisi (KPI Sales Calculator · periode · nama sales / "Master Data"), empat kartu ringkasan (skor slab gelap, insentif, bobot, multiplier final), tabel KPI dengan gate, target efektif, capaian mentah → efektif, total, kotak **Benefit & punishment terverifikasi**, skema benefit/punishment empat kolom, catatan pembulatan, footer. Untuk data draft, kop menampilkan label bata "DRAFT — BELUM FINAL", kartu skor berlabel sementara, insentif "—", baris realisasi kosong "Belum diisi", dan kotak daftar aturan yang belum terpenuhi. PDF terverifikasi 1 halaman untuk lembar sales valid, master, dan draft.

## Komponen kunci

- **Stepper** (`nav.stepper`): tab aktif kartu terangkat dengan nomor bulat terakota; `aria-current="step"`; klik langsung berpindah langkah.
- **MasterStep** (`MasterStep.tsx`): kartu pengaturan dengan input garis-bawah (bukan kotak) + prefix `Rp` / suffix `%`; kartu kebijakan payout dengan 7 field berbatasan % (termasuk lantai benefit 0 dan akuntabilitas Manager/SPV) + blok bobot peran 3 field (Manager > SPV > Staff, total 100%) dengan error inline yang sama; toggle prorata per kartu KPI (nonaktif untuk persen/desimal); field wajib yang kosong/0 ditandai garis & latar bata + pesan error; banner bata "Aturan master belum terpenuhi (N)" merangkum isu; editor KPI berupa kartu per indikator dengan label terlihat untuk nama/satuan/tipe (select)/arah (select)/gate (select)/bobot/target/batas gate, error inline per field, dan footer validasi total bobot (`Valid (100%)` hijau atau `Harus 100% · selisih …` amber). Tombol "Lanjut isi sales" nonaktif sampai master valid. Indikator baru langsung fokus & terpilih.
- **SalesStep** (`SalesStep.tsx`) + **PeopleList** (`PeopleList.tsx`): daftar sales di kiri, detail realisasi di kanan. Nama & kode sales wajib/unik, peran + atasan langsung wajib mengikuti rantai Manager → SPV → Staff, dan faktor target 0,01–2 dengan error inline; banner kuning bila ada realisasi belum diisi; input realisasi kosong bergaris bata dengan placeholder "—", kolom Target menampilkan target efektif (+ target master bila berbeda), chip gate di bawah nama indikator, kolom Capaian menampilkan "Belum diisi"/"gate gagal"/"efektif N%", Skor "—" selama draft; progress bar tier memakai ambang benefit dinamis. Mini-stat menampilkan "Skor sementara" dan "Belum final" sampai data valid. Daftar sales menampilkan status "Master belum valid"/"N realisasi belum diisi"/"Gate kritis gagal · insentif ditahan"/"Gate wajib gagal · insentif dibatasi" dengan titik status. Sales baru langsung fokus ke nama.
- **KpiStep** (`KpiStep.tsx`) + **ResultPanel** (`ResultPanel.tsx`): strip ringkasan tim di atas dengan agregat **valid-only** (rata-rata tertimbang peran final & total insentif final dari sales final saja; banner bata + tautan perbaiki bila data tim belum lengkap); kartu Rekap per Manager; panel gelap per sales dengan eyebrow "Hasil evaluasi KPI", nama sales serif + baris hierarki (peran · atasan), pill periode · kode · faktor, skor besar, status tag (optimal/sebagian/bawah/dibatasi gate atau "Belum final" draft), estimasi insentif final (atau "—" saat draft) beserta multiplier final dan **skor tim bawahan** bila linkage aktif, pill total bobot + badge Valid, daftar alasan benefit/punishment (kurva kontinu, tier gate, linkage) dan kekurangan poin, serta tombol **Salin ringkasan** krem (nonaktif saat draft). Bar status periode (chip berkode warna per status + tombol Finalkan/Kunci/Buka kunci) tampil di semua langkah; saat Terkunci langkah Master/Sales dibungkus fieldset disabled.
- **SchemeNote** (`SchemeNote.tsx`): kartu skema benefit & punishment dinamis dari kebijakan master (ambang benefit, multiplier maks., gate) + daftar "Aturan penilaian" (minimal 3 indikator, bobot maks. 60% & total 100%, tipe/arah/gate, persen maks. 100% & jumlah bulat, diminishing return, hukuman gate, kode/faktor sales, kosong ≠ nol) + catatan pembulatan.
- **Dialog ringkasan** (`SummaryDialog.tsx`, Radix Dialog): judul serif, konteks sales · kode · faktor · periode, narasi siap-bagikan termasuk punishment/kekurangan poin, fakta kontribusi terbesar, capaian terendah, gate gagal, dan bagian yang ditahan; status salin `aria-live`, tombol Salin ringkasan, Salin tautan (`?s=<id>`), Cetak / PDF.
- **Dialog reset** (AlertDialog): konfirmasi sebelum mengembalikan master + 3 sales contoh hierarki; reset mengembalikan langkah ke Master Data.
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
- axe-core (WCAG 2.0/2.1/2.2 A/AA): 0 pelanggaran pada 16 skenario v3 (9 alur normal desktop/mobile + dialog, dan 7 state invalid/draft).
- Cetak: PDF 1 halaman untuk lembar sales valid (memuat benefit & punishment, peran/atasan, status periode, kurva kontinu, tier gate, linkage, prorata), lembar master, dan lembar draft.

## Berkas terkait

- `src/index.css` — implementasi token, layout, komponen, tabel responsif, cetak A4.
- `src/components/kpi/*` — komponen khas KPI Sales Calculator.
- `PRODUCT.md` — kebenaran produk, alur, model data, rumus, asumsi.
- `README.md` — cara menjalankan, fitur, verifikasi.
