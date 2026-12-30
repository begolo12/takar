import { ArrowLeft, ArrowRight } from 'lucide-react'
import { Button } from '@/components/ui/button'
import {
  Table,
  TableBody,
  TableCell,
  TableFooter,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { cn } from '@/lib/utils'
import {
  formatNumberId,
  formatPercent,
  formatRupiah,
  formatWeightDelta,
  masterWeightValid,
  type SalesPerson,
  type SheetComputation,
  type WorkspaceComputation,
  type WorkspaceMaster,
} from '@/lib/kpi'
import { PeopleList } from './PeopleList'
import { ResultPanel } from './ResultPanel'

type KpiStepProps = {
  master: WorkspaceMaster
  sales: SalesPerson[]
  selected: SalesPerson | null
  workspaceComputed: WorkspaceComputation
  computedMap: Map<string, SheetComputation>
  activeComputed: SheetComputation | null
  summaryText: string
  onSelect: (id: string) => void
  onGoSales: () => void
  onGoMaster: () => void
}

export function KpiStep({
  master,
  sales,
  selected,
  workspaceComputed,
  computedMap,
  activeComputed,
  summaryText,
  onSelect,
  onGoSales,
  onGoMaster,
}: KpiStepProps) {
  const weight = masterWeightValid(master.kpis)
  const selectedName = selected?.name.trim() || 'Sales tanpa nama'

  return (
    <section className="step-panel" aria-labelledby="kpi-result-heading">
      <header className="step-head">
        <div>
          <p className="step-kicker">Langkah 3 dari 3</p>
          <h2 id="kpi-result-heading" className="step-title">
            KPI &amp; Insentif per Orang
          </h2>
          <p className="step-desc">
            Skor akhir, status tier, dan estimasi insentif tiap sales dihitung dari master data dan
            realisasi yang sudah diisi.
          </p>
        </div>
        <Button type="button" variant="outline" onClick={onGoSales} className="ghost-btn">
          <ArrowLeft className="size-4" aria-hidden="true" />
          Kembali isi realisasi
        </Button>
      </header>

      <section className="team-strip" aria-label="Ringkasan tim">
        <div className="team-stat">
          <span className="team-stat__label">Total sales</span>
          <strong className="team-stat__value tnum">{workspaceComputed.totalSales}</strong>
        </div>
        <div className="team-stat">
          <span className="team-stat__label">Rata-rata skor</span>
          <strong className="team-stat__value tnum">
            {formatPercent(workspaceComputed.averageScore, 1)}
          </strong>
        </div>
        <div className="team-stat">
          <span className="team-stat__label">Total estimasi insentif</span>
          <strong className="team-stat__value tnum">
            {formatRupiah(workspaceComputed.totalBonus)}
          </strong>
        </div>
        <div className="team-stat">
          <span className="team-stat__label">Bobot master</span>
          <strong
            className={cn(
              'team-stat__value team-stat__value--small',
              !weight.weightValid && 'team-stat__value--bad',
            )}
          >
            {weight.weightValid
              ? '100% valid'
              : `${formatNumberId(weight.totalWeight)}% (${formatWeightDelta(weight.weightDelta)})`}
          </strong>
        </div>
      </section>

      <div className="work-split">
        <PeopleList
          title="Pilih sales"
          sales={sales}
          computedMap={computedMap}
          selectedId={selected?.id ?? null}
          onSelect={onSelect}
        />

        {!selected || !activeComputed ? (
          <div className="card detail-panel">
            <div className="empty-state">
              <p className="empty-title">Belum ada sales untuk dinilai</p>
              <p className="empty-desc">
                Isi daftar sales dan realisasi tiap indikator di langkah 2, lalu hasil KPI per orang
                muncul di sini.
              </p>
              <Button type="button" onClick={onGoSales} className="primary-btn">
                Isi sales
                <ArrowRight className="size-4" aria-hidden="true" />
              </Button>
            </div>
          </div>
        ) : (
          <div className="result-stack">
            <ResultPanel
              personName={selectedName}
              period={master.period}
              computed={activeComputed}
              summaryText={summaryText}
            />

            <section className="card breakdown-card" aria-label={`Rincian KPI ${selectedName}`}>
              <div className="card-head">
                <div>
                  <h3 className="card-title">Rincian KPI {selectedName}</h3>
                  <p className="card-sub">
                    Capaian per indikator dari master data; ubah realisasi di langkah 2.
                  </p>
                </div>
                {!weight.weightValid ? (
                  <Button type="button" variant="outline" onClick={onGoMaster} className="ghost-btn">
                    Perbaiki bobot
                  </Button>
                ) : null}
              </div>

              {master.kpis.length === 0 ? (
                <div className="empty-state">
                  <p className="empty-title">Belum ada indikator master</p>
                  <p className="empty-desc">
                    Tambahkan indikator di Master Data untuk menghitung KPI.
                  </p>
                  <Button type="button" variant="outline" onClick={onGoMaster} className="ghost-btn">
                    Buka Master Data
                  </Button>
                </div>
              ) : (
                <Table containerClassName="ledger-wrap" className="ledger-table breakdown-table">
                  <TableHeader>
                    <TableRow className="table-head-row">
                      <TableHead className="col-name">Indikator</TableHead>
                      <TableHead className="col-unit">Satuan</TableHead>
                      <TableHead className="col-bobot">Bobot</TableHead>
                      <TableHead className="col-target">Target</TableHead>
                      <TableHead className="col-actual">Realisasi</TableHead>
                      <TableHead className="col-ach">Capaian</TableHead>
                      <TableHead className="col-score">Skor</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {master.kpis.map((kpi, index) => {
                      const row = activeComputed.rows.find((item) => item.id === kpi.id)
                      if (!row) return null
                      const label = kpi.name.trim() || `indikator baris ${index + 1}`
                      const fill =
                        row.rawPct >= 100
                          ? 'bar-fill--ok'
                          : row.rawPct >= 85
                            ? 'bar-fill--warn'
                            : 'bar-fill--low'
                      const barWidth = Math.min(Math.max(row.rawPct, 0), 100)
                      return (
                        <TableRow key={kpi.id} className="ledger-row">
                          <TableCell className="cell-name" data-label="Indikator">
                            <span className="cell-static cell-static--name">
                              {kpi.name.trim() || '—'}
                            </span>
                          </TableCell>
                          <TableCell className="cell-unit" data-label="Satuan">
                            <span className="cell-static">{kpi.unit.trim() || '—'}</span>
                          </TableCell>
                          <TableCell className="cell-bobot" data-label="Bobot">
                            <span className="cell-static tnum">{formatNumberId(row.weight)}%</span>
                          </TableCell>
                          <TableCell className="cell-target" data-label="Target">
                            <span className="cell-static tnum">{formatNumberId(row.target)}</span>
                          </TableCell>
                          <TableCell className="cell-actual" data-label="Realisasi">
                            <span className="cell-static tnum">{formatNumberId(row.actual)}</span>
                          </TableCell>
                          <TableCell className="cell-ach" data-label="Capaian">
                            <div className="ach-inner">
                              <div className="ach-top">
                                <span className="ach-pct tnum">
                                  {formatPercent(row.rawPct, 1)}
                                </span>
                                {row.isCapped ? (
                                  <span className="ach-cap-note">
                                    batas {formatNumberId(row.cappedPct)}%
                                  </span>
                                ) : null}
                              </div>
                              <div
                                className="bar-track"
                                role="progressbar"
                                aria-label={`Capaian ${label}`}
                                aria-valuemin={0}
                                aria-valuemax={100}
                                aria-valuenow={Math.round(barWidth)}
                                aria-valuetext={formatPercent(row.rawPct, 1)}
                              >
                                <div
                                  className={cn('bar-fill', fill)}
                                  style={{ width: `${barWidth}%` }}
                                />
                              </div>
                            </div>
                          </TableCell>
                          <TableCell className="cell-score" data-label="Skor">
                            <span
                              className={cn(
                                'score-value tnum',
                                row.weightedScore === 0 && 'score-value--zero',
                              )}
                            >
                              {formatNumberId(row.weightedScore, 2)}
                            </span>
                          </TableCell>
                        </TableRow>
                      )
                    })}
                  </TableBody>
                  <TableFooter className="table-foot">
                    <TableRow className="table-foot-row">
                      <TableCell colSpan={2} className="foot-label">
                        <strong>Total</strong>
                      </TableCell>
                      <TableCell className="cell-bobot foot-total tnum">
                        {formatNumberId(activeComputed.totalWeight)}%
                      </TableCell>
                      <TableCell colSpan={2} />
                      <TableCell className="cell-ach" />
                      <TableCell className="cell-score foot-total tnum">
                        {formatNumberId(activeComputed.finalScore, 2)}
                      </TableCell>
                    </TableRow>
                  </TableFooter>
                </Table>
              )}
            </section>
          </div>
        )}
      </div>
    </section>
  )
}
