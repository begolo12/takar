import { cn } from '@/lib/utils'
import {
  MAX_WEIGHT_PER_KPI,
  MIN_KPIS,
  formatNumberId,
  normalizePayoutPolicy,
  type PayoutPolicy,
  type PerformanceStatus,
} from '@/lib/kpi'

type SchemeNoteProps = {
  className?: string
  payout?: PayoutPolicy
}

/** Info skema benefit & punishment global (berlaku sama untuk semua sales). */
export function SchemeNote({ className, payout }: SchemeNoteProps) {
  const policy = normalizePayoutPolicy(payout)
  const TIERS: Array<{
    key: PerformanceStatus
    range: string
    label: string
    detail: string
  }> = [
    {
      key: 'below',
      range: `< ${formatNumberId(policy.bonusThresholdPct)}%`,
      label: 'Di Bawah Target',
      detail: 'Belum memenuhi ambang benefit; insentif Rp 0.',
    },
    {
      key: 'partial',
      range: `${formatNumberId(policy.bonusThresholdPct)}% – <100%`,
      label: 'Memenuhi Sebagian',
      detail: 'Insentif proporsional; dibatasi bila gate wajib gagal.',
    },
    {
      key: 'optimal',
      range: '≥ 100%',
      label: 'Optimal',
      detail: `Insentif maks. ${formatNumberId(policy.maxMultiplierPct)}% dari bonus dasar.`,
    },
    {
      key: 'gated',
      range: 'Gate kritis',
      label: 'Dibatasi Gate',
      detail: 'Insentif ditahan penuh sampai gate kritis lulus.',
    },
  ]
  return (
    <section className={cn('scheme-card', className)} aria-label="Skema insentif">
      <h3 className="card-title">Skema benefit &amp; punishment</h3>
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
          <li>
            Minimal {MIN_KPIS} indikator; nama/satuan wajib, nama unik, bobot maks{' '}
            {MAX_WEIGHT_PER_KPI}% dan total 100%.
          </li>
          <li>Tipe &amp; arah KPI menentukan capaian; persen maks 100%, jumlah bulat.</li>
          <li>
            Poin di atas target hanya bernilai {formatNumberId(policy.overTargetFactorPct)}%.
          </li>
          <li>
            Gate wajib gagal membatasi multiplier {formatNumberId(policy.requiredGateCapPct)}%;
            gate kritis gagal menahan insentif penuh.
          </li>
          <li>Kode sales unik; faktor target &gt; 0; seluruh realisasi wajib sah menurut tipe.</li>
          <li>Realisasi kosong tidak dihitung nol; benefit hanya final bila seluruh aturan valid.</li>
        </ul>
      </div>
      <p className="scheme-foot">
        Estimasi dibulatkan ke Rupiah terdekat. Skor linear mentah tetap bisa ditelusuri pada
        rincian, sedangkan skor final memakai diminishing return dan hukuman gate.
      </p>
    </section>
  )
}
