import { cn } from '@/lib/utils'
import {
  MAX_WEIGHT_PER_KPI,
  MIN_KPIS,
  formatNumberId,
  normalizePayoutPolicy,
  normalizeRoleWeights,
  type PayoutPolicy,
  type PerformanceStatus,
  type RoleWeights,
} from '@/lib/kpi'

type SchemeNoteProps = {
  className?: string
  payout?: PayoutPolicy
  roleWeights?: RoleWeights
}

/** Info skema benefit & punishment global (berlaku sama untuk semua sales). */
export function SchemeNote({ className, payout, roleWeights }: SchemeNoteProps) {
  const policy = normalizePayoutPolicy(payout)
  const weights = normalizeRoleWeights(roleWeights)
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
      detail: `Insentif menanjak kontinu dari lantai ${formatNumberId(policy.benefitFloorPct)}% menuju 100% (tanpa loncatan bila lantai 0%).`,
    },
    {
      key: 'optimal',
      range: '≥ 100%',
      label: 'Optimal',
      detail: `Insentif maks. ${formatNumberId(policy.maxMultiplierPct)}% dari bonus dasar.`,
    },
    {
      key: 'gated',
      range: 'Gate gagal berat',
      label: 'Dibatasi Gate',
      detail: 'Insentif ditahan penuh bila kegagalan gate melewati tier terendah.',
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
            Gate dihukum berjenjang sesuai tingkat kegagalan: wajib gagal tipis dibatasi{' '}
            {formatNumberId(policy.requiredGateCapPct)}%, makin jauh makin kecil; kritis gagal tipis
            dibatasi 10%, gagal berat ditahan penuh.
          </li>
          <li>
            Benefit menanjak kontinu dari ambang {formatNumberId(policy.bonusThresholdPct)}%
            (lantai {formatNumberId(policy.benefitFloorPct)}%) menuju 100% pada skor 100 — tanpa
            loncatan rupiah di titik ambang bila lantai 0%.
          </li>
          <li>
            Manager {formatNumberId(policy.managerAccountabilityPct)}% dan SPV{' '}
            {formatNumberId(policy.spvAccountabilityPct)}% dari multiplier berasal dari skor tim
            bawahan.
          </li>
          <li>Faktor target hanya berlaku untuk KPI nominal/jumlah (prorata); persen selalu target master.</li>
          <li>
            Hierarki wajib Manager → SPV → Staff; kode sales unik; faktor target &gt; 0.
          </li>
          <li>
            Rekap manager memakai bobot level Manager {formatNumberId(weights.manager)}% &gt; SPV{' '}
            {formatNumberId(weights.spv)}% &gt; Staff {formatNumberId(weights.staff)}%.
          </li>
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
