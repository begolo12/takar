import {
  effectiveCapMax,
  formatNumberId,
  formatPercent,
  formatRupiah,
  formatWeightDelta,
  masterWeightValid,
  type SalesPerson,
  type SheetComputation,
  type Workspace,
} from '@/lib/kpi'
import { TallyMark } from './BrandMark'

const TIERS = [
  { range: '< 85%', label: 'Di Bawah Target', detail: 'Insentif Rp 0' },
  { range: '85% – <100%', label: 'Memenuhi Sebagian', detail: 'Proporsional skor akhir' },
  { range: '≥ 100%', label: 'Optimal', detail: 'Target bonus × skor ÷ 100' },
]

type PrintSheetProps = {
  workspace: Workspace
  selected: SalesPerson | null
  computed: SheetComputation | null
}

/** Lembar cetak A4 khusus; disembunyikan di layar dan hanya tampil saat @media print. */
export function PrintSheet({ workspace, selected, computed }: PrintSheetProps) {
  const { master } = workspace
  const weight = masterWeightValid(master.kpis)
  const personName = selected?.name.trim() || 'Sales tanpa nama'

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
        </div>
      </header>

      {selected && computed ? (
        <>
          <section className="print-summary" aria-label="Ringkasan hasil">
            <div className="print-summary__item print-summary__item--score">
              <span>Skor akhir KPI</span>
              <strong>{formatNumberId(computed.finalScore, 1)}%</strong>
              <em>{computed.statusLabel}</em>
            </div>
            <div className="print-summary__item">
              <span>Estimasi insentif</span>
              <strong>{formatRupiah(computed.bonusAmount)}</strong>
              <em>Target bonus {formatRupiah(computed.baseBonus)}</em>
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
              <span>Batas maks. skor</span>
              <strong>{formatNumberId(effectiveCapMax(master.capMax))}%</strong>
              <em>{computed.bonusNote}</em>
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
                return (
                  <tr key={kpi.id}>
                    <td>{kpi.name.trim() || `Indikator ${index + 1}`}</td>
                    <td>{kpi.unit.trim() || '—'}</td>
                    <td className="num tnum">{formatNumberId(row.weight)}%</td>
                    <td className="num tnum">{formatNumberId(row.target)}</td>
                    <td className="num tnum">{formatNumberId(row.actual)}</td>
                    <td className="num tnum">
                      {formatPercent(row.rawPct, 1)}
                      {row.isCapped ? ` (batas ${formatNumberId(row.cappedPct)}%)` : ''}
                    </td>
                    <td className="num tnum">{formatNumberId(row.weightedScore, 2)}</td>
                  </tr>
                )
              })}
            </tbody>
            <tfoot>
              <tr>
                <td colSpan={2}>Total</td>
                <td className="num tnum">{formatNumberId(computed.totalWeight)}%</td>
                <td colSpan={3} />
                <td className="num tnum">{formatNumberId(computed.finalScore, 2)}</td>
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
              <span>Batas maks. skor</span>
              <strong>{formatNumberId(effectiveCapMax(master.capMax))}%</strong>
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
                  <td>{kpi.name.trim() || `Indikator ${index + 1}`}</td>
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
          Bobot total harus tepat 100%. Capaian tiap indikator dibatasi batas maksimum; estimasi
          insentif dibulatkan ke Rupiah terdekat dan bersifat simulasi untuk rapat evaluasi.
        </p>
      </section>

      <footer className="print-foot">
        Dicetak dari KPI Sales Calculator — kalkulator KPI &amp; insentif sales
      </footer>
    </div>
  )
}
