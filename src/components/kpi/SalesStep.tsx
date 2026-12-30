import { useEffect } from 'react'
import { AlertCircle, ArrowRight, Plus, Trash2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import {
  Table,
  TableBody,
  TableCell,
  TableFooter,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from '@/components/ui/tooltip'
import { cn } from '@/lib/utils'
import {
  MAX_SALES,
  formatNumberId,
  formatPercent,
  formatRupiah,
  formatWeightDelta,
  masterWeightValid,
  sanitizeDecimalInput,
  type SalesPerson,
  type SheetComputation,
  type WorkspaceMaster,
} from '@/lib/kpi'
import { PeopleList } from './PeopleList'

type SalesStepProps = {
  master: WorkspaceMaster
  sales: SalesPerson[]
  selected: SalesPerson | null
  computedMap: Map<string, SheetComputation>
  selectedComputed: SheetComputation | null
  lastAddedSalesId: string | null
  onFocusHandled: () => void
  onSelect: (id: string) => void
  onAddSales: () => void
  onDeleteSales: (id: string) => void
  onRenameSales: (id: string, name: string) => void
  onUpdateActual: (salesId: string, kpiId: string, value: string) => void
  onGoMaster: () => void
  onNext: () => void
}

export function SalesStep({
  master,
  sales,
  selected,
  computedMap,
  selectedComputed,
  lastAddedSalesId,
  onFocusHandled,
  onSelect,
  onAddSales,
  onDeleteSales,
  onRenameSales,
  onUpdateActual,
  onGoMaster,
  onNext,
}: SalesStepProps) {
  useEffect(() => {
    if (!lastAddedSalesId) return
    const input = document.querySelector<HTMLInputElement>(
      `input[data-sales-id="${lastAddedSalesId}"]`,
    )
    if (!input) return
    input.focus({ preventScroll: true })
    input.select()
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    input.scrollIntoView({ block: 'nearest', behavior: reduceMotion ? 'auto' : 'smooth' })
    onFocusHandled()
  }, [lastAddedSalesId, onFocusHandled])

  const weight = masterWeightValid(master.kpis)
  const selectedName = selected?.name.trim() || 'sales ini'

  return (
    <section className="step-panel" aria-labelledby="sales-heading">
      <header className="step-head">
        <div>
          <p className="step-kicker">Langkah 2 dari 3</p>
          <h2 id="sales-heading" className="step-title">
            Isi Sales per Orang
          </h2>
          <p className="step-desc">
            Tambah sales lalu isi realisasi tiap indikator. Bobot, target, dan satuan mengikuti
            master data.
          </p>
        </div>
        <Button type="button" onClick={onNext} className="primary-btn">
          Lihat KPI &amp; insentif
          <ArrowRight className="size-4" aria-hidden="true" />
        </Button>
      </header>

      {!weight.weightValid ? (
        <div className="notice-banner" role="status">
          <AlertCircle className="size-4 shrink-0" aria-hidden="true" />
          <p>
            Total bobot master {formatNumberId(weight.totalWeight)}% (selisih{' '}
            {formatWeightDelta(weight.weightDelta)}). Perbaiki ke 100% agar skor dan insentif
            valid.
          </p>
          <button type="button" onClick={onGoMaster} className="notice-link">
            Perbaiki di Master Data
          </button>
        </div>
      ) : null}

      <div className="work-split">
        <PeopleList
          title="Daftar sales"
          sales={sales}
          computedMap={computedMap}
          selectedId={selected?.id ?? null}
          onSelect={onSelect}
          onAdd={onAddSales}
          addDisabled={sales.length >= MAX_SALES}
        />

        {!selected ? (
          <div className="card detail-panel">
            <div className="empty-state">
              <p className="empty-title">Belum ada sales</p>
              <p className="empty-desc">
                Tambahkan sales pertama, lalu isi realisasi tiap indikator KPI. Skor dan insentif
                dihitung otomatis.
              </p>
              <Button type="button" onClick={onAddSales} className="primary-btn">
                <Plus className="size-4" aria-hidden="true" />
                Tambah sales
              </Button>
            </div>
          </div>
        ) : (
          <section className="card detail-panel" aria-label={`Realisasi ${selectedName}`}>
            <div className="detail-head">
              <div className="name-field">
                <label htmlFor="sales-name" className="field-label">
                  Nama sales
                </label>
                <Input
                  id="sales-name"
                  value={selected.name}
                  onChange={(event) => onRenameSales(selected.id, event.target.value)}
                  placeholder="Nama sales"
                  autoComplete="off"
                  maxLength={60}
                  data-sales-id={selected.id}
                  className="name-input"
                />
              </div>

              <div className="mini-stats" aria-live="polite">
                <div className="mini-stat">
                  <span className="mini-stat__label">Skor</span>
                  <strong className="mini-stat__value tnum">
                    {formatPercent(selectedComputed?.finalScore ?? 0, 1)}
                  </strong>
                </div>
                <div className="mini-stat">
                  <span className="mini-stat__label">Estimasi</span>
                  <strong className="mini-stat__value tnum">
                    {formatRupiah(selectedComputed?.bonusAmount ?? 0)}
                  </strong>
                </div>
              </div>

              <Tooltip>
                <TooltipTrigger asChild>
                  <button
                    type="button"
                    className="delete-btn detail-delete"
                    aria-label={`Hapus ${selectedName}`}
                    onClick={() => onDeleteSales(selected.id)}
                  >
                    <Trash2 className="size-4" aria-hidden="true" />
                  </button>
                </TooltipTrigger>
                <TooltipContent side="top" sideOffset={6}>
                  Hapus sales
                </TooltipContent>
              </Tooltip>
            </div>

            {master.kpis.length === 0 ? (
              <div className="empty-state">
                <p className="empty-title">Indikator master belum ada</p>
                <p className="empty-desc">
                  Tambahkan indikator KPI di Master Data sebelum mengisi realisasi.
                </p>
                <Button type="button" variant="outline" onClick={onGoMaster} className="ghost-btn">
                  Buka Master Data
                </Button>
              </div>
            ) : (
              <>
                <p className="detail-hint">
                  Isi realisasi aktual {selectedName}. Target dan bobot dikunci dari master data.
                </p>

                <Table containerClassName="ledger-wrap" className="ledger-table actual-table">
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
                      const row = selectedComputed?.rows.find((item) => item.id === kpi.id)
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
                        <TableRow key={kpi.id} className="ledger-row actual-row">
                          <TableCell className="cell-name" data-label="Indikator">
                            <span className="cell-static cell-static--name">{kpi.name.trim() || '—'}</span>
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
                            <Input
                              value={selected.actuals[kpi.id] ?? ''}
                              onChange={(event) =>
                                onUpdateActual(
                                  selected.id,
                                  kpi.id,
                                  sanitizeDecimalInput(event.target.value),
                                )
                              }
                              inputMode="decimal"
                              autoComplete="off"
                              placeholder="0"
                              aria-label={`Realisasi ${label} untuk ${selectedName}`}
                              data-actual-kpi={kpi.id}
                              className="cell-input tnum cell-input--actual"
                            />
                          </TableCell>
                          <TableCell className="cell-ach" data-label="Capaian">
                            <div className="ach-inner">
                              <div className="ach-top">
                                <span className="ach-pct tnum">{formatPercent(row.rawPct, 1)}</span>
                                {row.isCapped ? (
                                  <span className="ach-cap-note">batas {formatNumberId(row.cappedPct)}%</span>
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
                                <div className={cn('bar-fill', fill)} style={{ width: `${barWidth}%` }} />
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
                        {formatNumberId(weight.totalWeight)}%
                      </TableCell>
                      <TableCell colSpan={2} />
                      <TableCell className="cell-ach" />
                      <TableCell className="cell-score foot-total tnum">
                        {formatNumberId(selectedComputed?.finalScore ?? 0, 2)}
                      </TableCell>
                    </TableRow>
                  </TableFooter>
                </Table>

                <div className="detail-foot">
                  <p>
                    Bobot {weight.weightValid ? 'valid 100%' : `belum 100% (selisih ${formatWeightDelta(weight.weightDelta)})`}.
                    Skor dihitung real-time dari master.
                  </p>
                  <Button type="button" variant="outline" onClick={onNext} className="ghost-btn">
                    Lanjut ke KPI &amp; insentif
                    <ArrowRight className="size-4" aria-hidden="true" />
                  </Button>
                </div>
              </>
            )}
          </section>
        )}
      </div>
    </section>
  )
}
