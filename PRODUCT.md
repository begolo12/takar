# PRODUCT.md — KPI Sales Calculator

## Product truth

**KPI Sales Calculator** adalah kalkulator KPI dan insentif sales untuk manajer penjualan B2B di Indonesia. Satu halaman kerja dengan alur tiga langkah yang mengikuti cara kerja nyata: **Master Data dulu → isi sales per orang → buat KPI & insentif per orang**. Menggantikan template spreadsheet/HTML statis untuk rapat penentuan skema, bobot, target, dan evaluasi performa penjualan.

## Primary user and situation

- **Pengguna utama:** manajer sales / sales ops B2B yang memimpin rapat evaluasi kuartalan dan menetapkan insentif tim.
- **Situasi pakai:** rapat internal di laptop/desktop (1440–1024 px), lalu dibagikan sebagai PDF A4; sesekali dibuka di ponsel (390 px) untuk cek cepat.
- **Tugas utama:** menetapkan master (periode, batas maks, target bonus, indikator + bobot + target) sekali saja, mengisi realisasi tiap sales, lalu melihat skor akhir, status tier, dan estimasi insentif per orang — kemudian mencetak atau menyimpan PDF.

## What it makes possible

- **Satu master untuk semua sales:** nama, satuan, bobot, dan target indikator tidak diulang per orang; cukup diisi di langkah 1, lalu diisi realisasinya per sales di langkah 2.
- **Aturan sales yang ditegakkan:** master wajib valid (periode, bonus > Rp 0, minimal 3 indikator, nama & satuan terisi, nama unik, bobot > 0 total 100%, target > 0, bobot peran total 100% Manager > SPV > Staff); sales wajib bernama unik, berantai Manager → SPV → Staff, dan semua realisasi terisi angka ≥ 0. Realisasi kosong tidak dianggap nol; hasil, insentif, salin ringkasan, dan cetak/PDF berstatus draft sampai seluruh aturan terpenuhi.
- Perhitungan capaian per indikator, skor akhir KPI, status tier, dan estimasi insentif per sales secara langsung saat angka diubah.
- Ringkasan tim valid-only: total sales, jumlah sales final, rata-rata skor final tertimbang peran (Manager > SPV > Staff), total insentif final, status validitas bobot master, dan rekap per Manager untuk subtree-nya.
- Validasi total bobot 100% dengan peringatan selisih dan tautan perbaikan antar-langkah; skema benefit & punishment selalu terlihat sebagai acuan saat menyusun kebijakan dan bobot/target.
- Simulasi skenario ("apa jika realisasi naik/turun") tanpa merusak data rapat karena ada reset ke template standar.
- Penyimpanan otomatis di perangkat (localStorage `kpi-sales-calculator.workspace.v4`, fallback `kpi-sales-calculator.workspace.v3`/`.v2`/`takar.workspace.v2`/`takar.sheet.v1` yang dimigrasikan ke v4) + sinkronisasi cloud ke Neon Postgres (project `takar`, region Singapura `aws-ap-southeast-1`) lewat `/api/sheet`; API memigrasikan payload lama dan mengembalikan ringkasan validasi server-side.
- Output cetak A4 satu halaman per sales terpilih atau lembar master, dilengkapi jejak benefit & punishment.
- Ringkasan evaluasi siap-bagikan: narasi skor/status/insentif, kontribusi terbesar, capaian terendah, gate gagal, kekurangan poin, bagian yang ditahan, salin ke papan klip/tautan, dan aksi cetak.

## Alur & model data

1. **Master Data** — pengaturan evaluasi (`period`, `capMax`, `baseBonus`), kebijakan payout (`master.payout`), bobot peran (`master.roleWeights`: Manager/SPV/Staff), dan kartu editor `master.kpis` (nama, satuan, tipe, arah, gate + batas, bobot, target). Tombol "Lanjut isi sales".
2. **Isi Sales** — daftar `sales` berkelompok per Manager (nama, kode unik, peran, atasan langsung `parentId`, faktor target, `actuals: Record<kpiId, string>`). Tambah sales, pilih sales, isi realisasi menurut tipe KPI, lihat skor & estimasi live. Tombol "Lihat KPI & insentif".
3. **KPI & Insentif** — strip tim tertimbang peran + kartu rekap per Manager, pilih sales, lihat panel hasil gelap (skor final, status termasuk Dibatasi Gate, insentif final, multiplier sesudah cap/gate, alasan benefit/punishment), tabel rincian read-only, salin ringkasan, buka dialog ringkasan, atau cetak/PDF.

Model workspace v4:

```ts
type Workspace = {
  version: 4
  master: {
    period: string; capMax: string; baseBonus: string
    payout: {
      bonusThresholdPct: string; maxMultiplierPct: string
      overTargetFactorPct: string; requiredGateCapPct: string
    }
    roleWeights: { manager: string; spv: string; staff: string }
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
    role: 'manager' | 'spv' | 'staff'; parentId: string
    targetFactor: string; actuals: Record<string, string>
  }>
}
```

Data v3/v2/v1 lama dimigrasikan otomatis menjadi workspace v4 (tipe & gate terinferensi, kode sales unik dibuat, faktor 1, kebijakan payout & bobot peran default, sales migrasi menjadi `staff` tanpa atasan). Batas struktur: 100 indikator master, 50 sales, payload cloud ≤128 KB; aturan final menuntut minimal 3 indikator dan bobot per KPI ≤ 60%.

## Core rules v4 (hierarki, benefit & punishment)

- Pengaturan global: Periode Evaluasi (default "Q1 2027"), Batas Maks. Capaian per Indikator 100–200% (default 120%; kosong/0 → 120%), Target Bonus Penuh (default Rp 5.000.000), dan kebijakan payout (default ambang benefit 85%, multiplier maks. 120%, nilai poin > target 50%, cap gate wajib 50%).
- Indikator default (nama | satuan | tipe | gate | bobot | target):
  1. Revenue / Omzet Penjualan | Rp Juta | nominal | kritis ≥70% | 40 | 500
  2. Gross Profit Margin (GPM) | % | persen | wajib ≥80% | 15 | 20
  3. Akuisisi Klien Baru (PO Baru) | Klien | jumlah | wajib ≥50% | 15 | 4
  4. Collection Rate (Piutang Lancar) | % | persen | kritis ≥80% | 15 | 90
  5. Conversion Rate (Quotation ke PO) | % | persen | wajib ≥50% | 10 | 25
  6. Kepatuhan CRM & Laporan | Minggu | jumlah | tanpa gate | 5 | 4
- Hierarki: **Manager** tanpa atasan; **SPV** wajib di bawah Manager; **Staff** wajib di bawah SPV (tidak boleh langsung di bawah Manager). Daftar sales dikelompokkan per Manager; profil sales memilih peran + atasan langsung yang sesuai level.
- Bobot peran rekap (`roleWeights`, default Manager 40% > SPV 35% > Staff 25%, total 100%): skor tim = rata-rata tiap level lebih dahulu lalu dibobotkan, sehingga jumlah staff banyak tidak mengencerkan bobot manager. Insentif individu tidak terpengaruh bobot peran.
- Sales contoh: **Maya Anggraini** (`MGR-001`, Manager), **Andi Pratama** (`SPV-001`, SPV di bawah Maya), **Sari Dewi** (`STF-001`, Staff di bawah Andi); semua faktor 1.
- Target efektif per sales = target master × faktor target sales. Capaian mentah terarah: higher-better `realisasi/targetEfektif×100`; lower-better `targetEfektif/realisasi×100` (realisasi 0 → cap).
- `capaianTerbatas = min(capaianMentah, batasMaks)`; `capaianEfektif = capaianTerbatas ≤100 ? capaianTerbatas : 100 + (capaianTerbatas−100)×faktorLebihTarget/100` (diminishing return).
- `skorBaris = (capaianEfektif/100) × bobot`; `skorAkhir = Σ skorBaris`; `skorLinear` lama tetap tersedia untuk audit.
- Total bobot valid bila tepat 100%; minimal 3 indikator; bobot per KPI ≤60%.
- Benefit: bila skor ≥ ambang benefit, multiplier awal = min(skor/100, multiplier maks.).
- Punishment: gate wajib gagal membatasi multiplier ke cap gate wajib dan mencegah Optimal; gate kritis gagal menahan insentif penuh (status Dibatasi Gate). Di bawah ambang benefit insentif Rp 0.
- `insentifFinal = round(targetBonus × multiplierFinal)`; bagian yang ditahan cap/gate dilaporkan (`withheldAmount`), beserta alasan benefit/punishment yang dapat diaudit.
- Data default v4 menghasilkan Maya 101,26% / Rp 5.062.917 (Optimal), Andi 93,29% / Rp 4.664.583 (Memenuhi Sebagian), Sari 103,82% / Rp 5.190.833 (Optimal); rata-rata polos 99,46%, rata-rata tertimbang peran 99,11%, total insentif final Rp 14.918.333, dan rollup Maya = skor tertimbang 99,11% untuk subtree 3 orang.
- Aksi: tambah/hapus indikator master (hapus ikut memangkas realisasi sales), tambah/hapus sales, undo dalam 7 detik, reset ke template standar dengan konfirmasi, salin ringkasan, salin tautan, cetak/simpan PDF.
- **Aturan validasi, benefit & punishment v4:**
  - Master: periode terisi; `baseBonus` > 0; kebijakan payout dalam rentang (ambang 50–99%, multiplier maks. 100–200%, faktor lebih target & cap gate wajib 0–100%); **bobot peran masing-masing > 0, total tepat 100%, dengan urutan Manager > SPV > Staff**; minimal 3 indikator; nama/satuan terisi; nama unik ternormalisasi; tipe/arah/gate valid; batas gate 1–100% bila aktif; bobot > 0 dan ≤60% dengan total tepat 100%; target sah menurut tipe (persen ≤100%, jumlah bulat). Field yang melanggar ditandai `aria-invalid` + pesan inline; tombol "Lanjut isi sales" nonaktif selama master belum valid.
  - Sales: minimal 1 sales; nama dan kode terisi & unik; **rantai atasan Manager → SPV → Staff valid**; faktor target 0,01–2; seluruh realisasi terisi dan sah menurut tipe (persen 0–100%, jumlah bulat). Kosong ≠ nol; `0` eksplisit sah. Input memakai sanitizer per tipe. Tombol "Lihat KPI & insentif" nonaktif sampai master dan seluruh sales valid secara data; stepper tetap bisa membuka langkah 3 untuk melihat draft/punishment.
  - Gate adalah outcome punishment, bukan draft: data yang valid tetapi gate kritis gagal tetap final dengan insentif Rp 0 berstatus Dibatasi Gate; gate wajib gagal tetap final dibatasi cap. Panel, ringkasan, dan cetak menampilkan alasan serta bagian yang ditahan.
  - Finalisasi data: `ResultPanel` menampilkan skor sementara dan insentif “—” bila data belum valid; agregat tim utama hanya menghitung sales final; `PrintSheet` (termasuk Ctrl+P) mencetak DRAFT + isu; narasi diawali “DRAFT:”. Validator murni: `validateMaster`, `validateSales`, `validateWorkspace`; API menghitung ringkasan validasi yang sama server-side.

## Scope and non-goals

- **Termasuk:** aplikasi web satu halaman, alur stepper tiga langkah, perhitungan real-time, persistensi localStorage + migrasi v1, sinkronisasi Neon Postgres (Singapura) via Vercel Functions, tautan lembar `?s=<id>` + salin tautan, state kosong, aksesibilitas keyboard, tampilan cetak A4, responsif 1440/1024/768/390, dialog ringkasan + salin papan klip, daftar sales dengan status per orang, skema insentif, toast undo.
- **Model keamanan cloud:** tanpa login; ID lembar acak 13 karakter (≈62 bit) berfungsi sebagai kunci tautan. Validasi server ketat (`isValidWorkspace`, maks 100 KPI, 50 sales, payload ≤128 KB). Jangan gunakan untuk data rahasia.
- **Bukan halaman pemasaran:** tidak ada landing page, copy notes pemasaran, atau alur onboarding; semua teks berorientasi tugas (lihat DESIGN.md).
- **Tidak termasuk:** login/akun, kontrol akses per pengguna, realtime multi-pengguna, integrasi CRM/ERP, ekspor spreadsheet, atau klaim bisnis di luar skema yang diberikan.
- **Asumsi (karena brief tidak menentukan):** nama produk yang tampil di web adalah "KPI Sales Calculator" sesuai permintaan pengguna; aplikasi dibangun sebagai SPA React + Vite + Tailwind v4 + shadcn/ui dengan Vercel Functions + Neon Postgres (Singapura); tidak ada data tim nyata yang disediakan.

## Evidence and constraints

- Sumber kebenaran fungsi awal: template HTML pengguna ("Kalkulator & Pembuat KPI Sales"); atas persetujuan pengguna, rumus inti kini didesain ulang menjadi v4 (diminishing return, cap payout, gate benefit/punishment, tipe/arah KPI, prorata faktor target, hierarki Manager → SPV → Staff, bobot peran rekap) dengan `linearScore` lama tetap tertelusur untuk audit.
- Bahasa antarmuka: Indonesia; format Rupiah `id-ID`.
- Tidak ada merek, logo, atau aset perusahaan yang diberikan; wordmark "KPI Sales Calculator" dan tally mark sederhana dibuat untuk aplikasi ini.
- Aksesibilitas: target WCAG AA, fokus keyboard terlihat, kontrol berlabel, kontras teks ≥4.5:1 untuk teks normal.

## Platform

Web (desktop-first, responsive mobile web). Tidak ada aplikasi native.
