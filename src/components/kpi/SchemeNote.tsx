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
      <p className="scheme-foot">
        Bobot total harus tepat <strong>100%</strong>. Capaian tiap indikator dibatasi batas
        maksimum, estimasi dibulatkan ke Rupiah terdekat.
      </p>
    </section>
  )
}
