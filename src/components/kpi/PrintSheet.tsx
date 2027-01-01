import {
  GATE_LABELS,
  KPI_DIRECTION_LABELS,
  KPI_KIND_LABELS,
  PERIOD_STATUS_LABELS,
  ROLE_LABELS,
  effectiveCapMax,
  formatNumberId,
  formatPercent,
  formatRupiah,
  formatWeightDelta,
  getDirectParent,
  normalizePayoutPolicy,
  normalizeRoleWeights,
  validateWorkspace,
  type SalesPerson,
  type SheetComputation,
  type Workspace,
} from '@/lib/kpi'
import { TallyMark } from './BrandMark'

type PrintSheetProps = {
  workspace: Workspace
  selected: SalesPerson | null
  computed: SheetComputation | null
}

/** Lembar cetak A4 khusus; disembunyikan di layar dan hanya tampil saat @media print. */
export function PrintSheet({ workspace, selected, computed }: PrintSheetProps) {
  const { master } = workspace
  const validation = validateWorkspace(workspace)
  const weight = validation.master.weight
  const personName = selected?.name.trim() || 'Sales tanpa nama'
  const selectedRules = selected ? validation.sales.persons[selected.id] ?? null : null
  const isFinal = selected
    ? validation.master.valid && selectedRules?.valid === true
    : validation.master.valid
  const draftIssues = selected
    ? [...validation.master.issues, ...(selectedRules?.issues ?? [])]
    : validation.master.issues
  const payout = normalizePayoutPolicy(master.payout)
  const roleWeights = normalizeRoleWeights(master.roleWeights)
  const parent = selected ? getDirectParent(selected, workspace.sales) : null
  const hierarchyLabel = selected
    ? [
        ROLE_LABELS[selected.role],
        selected.code.trim() ? selected.code.trim() : '',
        parent ? `atasan ${parent.name.trim() || 'tanpa nama'}` : '',
      ]
        .filter(Boolean)
        .join(' · ')
    : ''
  const TIERS = [
    {
      range: `< ${formatNumberId(payout.bonusThresholdPct)}%`,
      label: 'Di Bawah Target',
      detail: 'Insentif Rp 0',
    },
    {
      range: `${formatNumberId(payout.bonusThresholdPct)}% – <100%`,
      label: 'Memenuhi Sebagian',
      detail: 'Menanjak kontinu menuju 100%; dibatasi gate berjenjang',
    },
    {
      range: '≥ 100%',
      label: 'Optimal',
      detail: `Maks. ${formatNumberId(payout.maxMultiplierPct)}% bonus dasar`,
    },
    { range: 'Gate gagal berat', label: 'Dibatasi Gate', detail: 'Insentif ditahan penuh' },
  ]

  return (
    <div className="print-sheet" aria-hidden="true">
      <header className="print-head">
        <div className="print-brand">
          <TallyMark className="print-brand__mark" />
          <div>
            <div className="print-brand__name">KPI Sales Calculator</div>
            <div className="print-brand__sub">Lembar evaluasi KPI &amp; insentif sales</div>
          </div>
        </div>
        <div className="print-head__meta">
          <div>{master.period.trim() || '—'}</div>
          <div>{selected ? personName : 'Master Data'}</div>
          {hierarchyLabel ? <div>{hierarchyLabel}</div> : null}
          <div>Status periode: {PERIOD_STATUS_LABELS[workspace.periodStatus]}</div>
          {!isFinal ? <div className="print-draft">DRAFT — BELUM FINAL</div> : null}
        </div>
      </header>

      {selected && computed ? (
        <>
          <section className="print-summary" aria-label="Ringkasan hasil">
            <div className="print-summary__item print-summary__item--score">
              <span>{isFinal ? 'Skor akhir KPI' : 'Skor sementara (draft)'}</span>
              <strong>{formatNumberId(computed.finalScore, 1)}%</strong>
              <em>{isFinal ? computed.statusLabel : 'Belum final'}</em>
            </div>
            <div className="print-summary__item">
              <span>Estimasi insentif</span>
              <strong>{isFinal ? formatRupiah(computed.bonusAmount) : '—'}</strong>
              <em>
                {isFinal
                  ? `Target bonus ${formatRupiah(computed.baseBonus)}`
                  : 'Belum dapat difinalkan'}
              </em>
            </div>
            <div className="print-summary__item">
              <span>Total bobot</span>
              <strong>{formatNumberId(computed.totalWeight)}%</strong>
              <em>
                {computed.weightValid
                  ? 'Valid (100%)'
                  : `Selisih ${formatWeightDelta(computed.weightDelta)}`}
              </em>
            </div>
            <div className="print-summary__item">
              <span>Multiplier final</span>
              <strong>
                {isFinal ? `${formatNumberId(computed.multiplier * 100, 1)}%` : '—'}
              </strong>
              <em>
                {isFinal
                  ? `dari skor ${formatNumberId(computed.scoreMultiplier * 100, 1)}% · batas multiplier ${formatNumberId(computed.gateCapMultiplier * 100, 1)}%`
                  : 'Hasil belum final'}
              </em>
            </div>
          </section>

          <table className="print-table">
            <thead>
              <tr>
                <th>Indikator</th>
                <th>Satuan</th>
                <th className="num">Bobot</th>
                <th className="num">Target</th>
                <th className="num">Realisasi</th>
                <th className="num">Capaian</th>
                <th className="num">Skor</th>
              </tr>
            </thead>
            <tbody>
              {master.kpis.map((kpi, index) => {
                const row = computed.rows.find((item) => item.id === kpi.id)
                if (!row) return null
                const actualBlank = row.actualMissing || row.actualInvalid
                return (
                  <tr key={kpi.id}>
                    <td>
                      {kpi.name.trim() || `Indikator ${index + 1}`}
                      {kpi.gate !== 'none' ? (
                        <span className="print-gate">
                          {' '}
                          · Gate {kpi.gate === 'critical' ? 'kritis' : 'wajib'} ≥{' '}
                          {formatNumberId(row.gateMinPct ?? 0)}%
                        </span>
                      ) : null}
                    </td>
                    <td>{kpi.unit.trim() || '—'}</td>
                    <td className="num tnum">{formatNumberId(row.weight)}%</td>
                    <td className="num tnum">{formatNumberId(row.target)}</td>
                    <td className="num tnum">
                      {row.actualMissing
                        ? 'Belum diisi'
                        : row.actualInvalid
                          ? 'Tidak valid'
                          : formatNumberId(row.actual)}
                    </td>
                    <td className="num tnum">
                      {actualBlank
                        ? '—'
                        : `${formatPercent(row.rawPct, 1)}${
                            row.cappedPct !== row.effectivePct
                              ? ` → efektif ${formatPercent(row.effectivePct, 1)}`
                              : row.isCapped
                                ? ` (batas ${formatNumberId(row.cappedPct)}%)`
                                : ''
                          }`}
                    </td>
                    <td className="num tnum">
                      {actualBlank ? '—' : formatNumberId(row.weightedScore, 2)}
                    </td>
                  </tr>
                )
              })}
            </tbody>
            <tfoot>
              <tr>
                <td colSpan={2}>Total</td>
                <td className="num tnum">{formatNumberId(computed.totalWeight)}%</td>
                <td colSpan={3} />
                <td className="num tnum">
                  {computed.dataComplete ? formatNumberId(computed.finalScore, 2) : '—'}
                </td>
              </tr>
            </tfoot>
          </table>
        </>
      ) : (
        <>
          <section className="print-summary" aria-label="Ringkasan master">
            <div className="print-summary__item">
              <span>Periode</span>
              <strong>{master.period.trim() || '—'}</strong>
            </div>
            <div className="print-summary__item">
              <span>Target bonus penuh</span>
              <strong>{formatRupiah(Math.max(0, Number(master.baseBonus) || 0))}</strong>
            </div>
            <div className="print-summary__item">
              <span>Batas maks. capaian</span>
              <strong>{formatNumberId(effectiveCapMax(master.capMax))}%</strong>
              <em>Multiplier maks. {formatNumberId(payout.maxMultiplierPct)}%</em>
            </div>
            <div className="print-summary__item">
              <span>Total bobot</span>
              <strong>{formatNumberId(weight.totalWeight)}%</strong>
              <em>{weight.weightValid ? 'Valid (100%)' : `Selisih ${formatWeightDelta(weight.weightDelta)}`}</em>
            </div>
          </section>

          <table className="print-table">
            <thead>
              <tr>
                <th>Indikator</th>
                <th>Satuan</th>
                <th className="num">Bobot</th>
                <th className="num">Target</th>
              </tr>
            </thead>
            <tbody>
              {master.kpis.map((kpi, index) => (
                <tr key={kpi.id}>
                  <td>
                    {kpi.name.trim() || `Indikator ${index + 1}`}
                    <span className="print-gate">
                      {' '}
                      · {KPI_KIND_LABELS[kpi.kind]} · {KPI_DIRECTION_LABELS[kpi.direction]}
                      {kpi.gate !== 'none'
                        ? ` · ${GATE_LABELS[kpi.gate]} ≥ ${kpi.gateMinPct}%`
                        : ''}
                    </span>
                  </td>
                  <td>{kpi.unit.trim() || '—'}</td>
                  <td className="num tnum">{formatNumberId(Math.max(0, Number(kpi.weight) || 0))}%</td>
                  <td className="num tnum">{formatNumberId(Math.max(0, Number(kpi.target) || 0))}</td>
                </tr>
              ))}
            </tbody>
            <tfoot>
              <tr>
                <td colSpan={2}>Total bobot</td>
                <td className="num tnum">{formatNumberId(weight.totalWeight)}%</td>
                <td />
              </tr>
            </tfoot>
          </table>
        </>
      )}

      {selected && computed && isFinal ? (
        <section className="print-audit" aria-label="Benefit dan punishment">
          <h3>Benefit &amp; punishment terverifikasi</h3>
          <ul>
            {computed.benefitReasons.map((reason) => (
              <li key={reason}>{reason}</li>
            ))}
            {computed.punishmentReasons.map((reason) => (
              <li key={reason}>{reason}</li>
            ))}
            {computed.pointsToBonus > 0 ? (
              <li>
                Kurang {formatNumberId(computed.pointsToBonus, 2)} poin menuju ambang benefit.
              </li>
            ) : null}
          </ul>
        </section>
      ) : null}

      {!isFinal && draftIssues.length > 0 ? (
        <section className="print-issues" aria-label="Aturan yang belum terpenuhi">
          <h3>Belum final — aturan yang belum terpenuhi</h3>
          <ul>
            {draftIssues.slice(0, 6).map((issue, index) => (
              <li key={`${issue.code}-${issue.kpiId ?? issue.salesId ?? index}`}>
                {issue.message}
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      <section className="print-scheme" aria-label="Skema insentif">
        <h3>Skema insentif</h3>
        <div className="print-scheme__grid">
          {TIERS.map((tier) => (
            <div key={tier.range}>
              <span className="tnum">{tier.range}</span>
              <strong>{tier.label}</strong>
              <em>{tier.detail}</em>
            </div>
          ))}
        </div>
        <p>
          Bobot total harus tepat 100%. Poin di atas target bernilai{' '}
          {formatNumberId(payout.overTargetFactorPct)}%; multiplier dibatasi{' '}
          {formatNumberId(payout.maxMultiplierPct)}%. Benefit menanjak kontinu dari ambang{' '}
          {formatNumberId(payout.bonusThresholdPct)}% (lantai {formatNumberId(payout.benefitFloorPct)}
          %) menuju 100% — tanpa loncatan bila lantai 0%. Gate dihukum berjenjang: wajib gagal tipis
          dibatasi {formatNumberId(payout.requiredGateCapPct)}% lalu menurun, kritis gagal tipis
          dibatasi 10% dan gagal berat ditahan penuh. Faktor target hanya untuk KPI nominal/jumlah.
          Hierarki Manager → SPV → Staff dengan bobot rekap Manager{' '}
          {formatNumberId(roleWeights.manager)}% &gt; SPV {formatNumberId(roleWeights.spv)}% &gt;
          Staff {formatNumberId(roleWeights.staff)}%; akuntabilitas Manager{' '}
          {formatNumberId(payout.managerAccountabilityPct)}% / SPV{' '}
          {formatNumberId(payout.spvAccountabilityPct)}% dari multiplier berasal dari skor tim
          bawahan. Estimasi dibulatkan ke Rupiah terdekat dan bersifat simulasi untuk rapat evaluasi.
        </p>
      </section>

      <footer className="print-foot">
        Dicetak dari KPI Sales Calculator — kalkulator KPI &amp; insentif sales
      </footer>
    </div>
  )
}
