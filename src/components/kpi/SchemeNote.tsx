import { cn } from '@/lib/utils'
import type { PerformanceStatus } from '@/lib/kpi'

const TIERS: Array<{
  key: PerformanceStatus
  range: string
  label: string
  detail: string
}> = [
  {
    key: 'below',
    range: '< 85%',
    label: 'Di Bawah Target',
    detail: 'Belum memenuhi syarat insentif; estimasi bonus Rp 0.',
  },
  {
    key: 'partial',
    range: '85% – <100%',
    label: 'Memenuhi Sebagian',
    detail: 'Insentif proporsional sesuai skor akhir.',
  },
  {
    key: 'optimal',
    range: '≥ 100%',
    label: 'Optimal',
    detail: 'Insentif = target bonus × skor ÷ 100.',
  },
]

type SchemeNoteProps = {
  className?: string
}

/** Info skema insentif global (berlaku sama untuk semua sales). */
export function SchemeNote({ className }: SchemeNoteProps) {
  return (
    <section className={cn('scheme-card', className)} aria-label="Skema insentif">
      <h3 className="card-title">Skema insentif</h3>
      <p className="card-sub">Berlaku sama untuk semua sales.</p>
      <dl className="tier-list">
        {TIERS.map((tier) => (
          <div key={tier.key} className="tier-row">
            <dt>
              <span className="tier-range tnum">{tier.range}</span>
              <span className="tier-label">{tier.label}</span>
            </dt>
            <dd>{tier.detail}</dd>
          </div>
        ))}
      </dl>
      <div className="scheme-rules">
        <h4 className="scheme-rules__title">Aturan penilaian</h4>
        <ul className="rule-list">
          <li>Minimal 1 indikator; nama dan satuan wajib diisi, nama tidak boleh ganda.</li>
          <li>Bobot tiap indikator &gt; 0 dan total tepat 100%; target &gt; 0.</li>
          <li>Nama sales wajib diisi dan unik; semua realisasi wajib angka ≥ 0.</li>
          <li>Realisasi kosong tidak dihitung nol; hasil berstatus draft sampai lengkap.</li>
          <li>Hasil &amp; insentif hanya final jika seluruh aturan terpenuhi.</li>
        </ul>
      </div>
      <p className="scheme-foot">
        Capaian tiap indikator dibatasi batas maksimum; estimasi dibulatkan ke Rupiah terdekat.
      </p>
    </section>
  )
}
