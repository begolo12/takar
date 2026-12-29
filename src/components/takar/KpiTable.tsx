import { useEffect } from 'react'
import { AlertCircle, Check, Plus, Trash2 } from 'lucide-react'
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
  formatNumberId,
  formatPercent,
  formatWeightDelta,
  sanitizeDecimalInput,
  type KpiRow,
  type SheetComputation,
} from '@/lib/kpi'

type EditableKpiField = 'name' | 'unit' | 'weight' | 'target' | 'actual'

type KpiTableProps = {
  kpis: KpiRow[]
  computed: SheetComputation
  capMax: number
  lastAddedId: string | null
  onUpdate: (id: string, field: EditableKpiField, value: string) => void
  onDelete: (id: string) => void
  onAdd: () => void
}

function rowLabel(kpi: KpiRow, index: number): string {
  const name = kpi.name.trim()
  return name.length > 0 ? `${name} (baris ${index + 1})` : `indikator baris ${index + 1}`
}

export function KpiTable({
  kpis,
  computed,
  capMax,
  lastAddedId,
  onUpdate,
  onDelete,
  onAdd,
}: KpiTableProps) {
  useEffect(() => {
    if (!lastAddedId) return
    const input = document.querySelector<HTMLInputElement>(
      `input[data-kpi-id="${lastAddedId}"]`,
    )
    if (!input) return
    input.focus({ preventScroll: true })
    input.select()
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    input.scrollIntoView({ block: 'nearest', behavior: reduceMotion ? 'auto' : 'smooth' })
  }, [lastAddedId])

  const countLabel =
    kpis.length === 0
      ? 'Belum ada indikator'
      : `${kpis.length} indikator · ${
          computed.weightValid
            ? 'total bobot 100%'
            : `selisih bobot ${formatWeightDelta(computed.weightDelta)}`
        }`

  return (
    <section
      id="indikator"
      aria-labelledby="kpi-heading"
      className="kpi-col section--compact min-w-0 scroll-mt-6"
      data-own
    >
      <div className="wrap">
      <div className="ledger-heading mb-4 flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2
            id="kpi-heading"
            className="font-display text-[24px] font-semibold leading-none tracking-[-0.025em] text-ink sm:text-[26px]"
          >
            Indikator KPI
          </h2>
          <p className="mt-2 text-[12.5px] leading-snug text-ink-mute">{countLabel}</p>
        </div>
        <Button
          type="button"
          variant="outline"
          onClick={onAdd}
          className="add-indicator-btn no-print h-10 rounded-[6px] border-line-strong bg-transparent px-3.5 text-[13px] font-medium text-ink shadow-none hover:border-ink/45 hover:bg-paper-raised"
        >
          <Plus className="btn-icon size-4" aria-hidden="true" />
          Tambah indikator
        </Button>
      </div>

      {kpis.length === 0 ? (
        <div className="rounded-[8px] border border-dashed border-line-strong bg-paper-raised/45 px-6 py-12 text-center">
          <p className="font-display text-[24px] font-semibold leading-tight tracking-[-0.02em] text-ink">
            Belum ada indikator
          </p>
          <p className="mx-auto mt-2 max-w-[42ch] text-[13px] leading-relaxed text-ink-mute">
            Tambahkan indikator pertama untuk mulai menghitung capaian, skor akhir, dan
            estimasi insentif tim.
          </p>
          <Button
            type="button"
            variant="outline"
            onClick={onAdd}
            className="no-print mt-5 h-10 rounded-[6px] border-line-strong bg-transparent px-3.5 text-[13px] font-medium text-ink shadow-none hover:border-ink/45 hover:bg-paper-raised"
          >
            <Plus className="btn-icon size-4" aria-hidden="true" />
            Tambah indikator
          </Button>
        </div>
      ) : (
        <Table containerClassName="kpi-table-wrap" className="kpi-table">
          <colgroup>
            <col style={{ width: '30%' }} />
            <col style={{ width: '9.5%' }} />
            <col style={{ width: '8%' }} />
            <col style={{ width: '9%' }} />
            <col style={{ width: '9%' }} />
            <col style={{ width: '17%' }} />
            <col style={{ width: '10%' }} />
            <col style={{ width: '7.5%' }} />
          </colgroup>
          <TableHeader>
            <TableRow className="border-0 hover:bg-transparent">
              <TableHead id="col-name" scope="col">Indikator</TableHead>
              <TableHead id="col-unit" scope="col">Satuan</TableHead>
              <TableHead id="col-weight" scope="col" className="num">
                Bobot %
              </TableHead>
              <TableHead id="col-target" scope="col" className="num">
                Target
              </TableHead>
              <TableHead id="col-actual" scope="col" className="num">
                Realisasi
              </TableHead>
              <TableHead scope="col">Capaian</TableHead>
              <TableHead scope="col" className="num">
                Skor akhir
              </TableHead>
              <TableHead scope="col" className="c-del">
                <span className="sr-only">Aksi</span>
              </TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {kpis.map((kpi, index) => {
              const row = computed.rows.find((item) => item.id === kpi.id)
              if (!row) return null
              const label = rowLabel(kpi, index)
              const fill =
                row.rawPct >= 100
                  ? 'bar-fill--ok'
                  : row.rawPct >= 85
                    ? 'bar-fill--warn'
                    : 'bar-fill--low'
              const barWidth = Math.min(Math.max(row.rawPct, 0), 100)

              return (
                <TableRow key={kpi.id} className="kpi-row">
                  <TableCell className="c-name">
                    <Input
                      value={kpi.name}
                      onChange={(event) => onUpdate(kpi.id, 'name', event.target.value)}
                      placeholder="Nama indikator"
                      aria-labelledby="col-name"
                      maxLength={80}
                      autoComplete="off"
                      data-kpi-id={kpi.id}
                      className="ledger-input ledger-input--name"
                    />
                  </TableCell>

                  <TableCell className="c-unit">
                    <Input
                      value={kpi.unit}
                      onChange={(event) => onUpdate(kpi.id, 'unit', event.target.value)}
                      placeholder="Satuan"
                      aria-labelledby="col-unit"
                      maxLength={24}
                      autoComplete="off"
                      className="ledger-input ledger-input--unit"
                    />
                  </TableCell>

                  <TableCell className="c-weight" data-label="Bobot (%)">
                    <Input
                      value={kpi.weight}
                      onChange={(event) =>
                        onUpdate(kpi.id, 'weight', sanitizeDecimalInput(event.target.value))
                      }
                      inputMode="decimal"
                      autoComplete="off"
                      placeholder="0"
                      aria-labelledby="col-weight"
                      className="ledger-input ledger-input--num"
                    />
                  </TableCell>

                  <TableCell className="c-target" data-label="Target">
                    <Input
                      value={kpi.target}
                      onChange={(event) =>
                        onUpdate(kpi.id, 'target', sanitizeDecimalInput(event.target.value))
                      }
                      inputMode="decimal"
                      autoComplete="off"
                      placeholder="0"
                      aria-labelledby="col-target"
                      className="ledger-input ledger-input--num"
                    />
                  </TableCell>

                  <TableCell className="c-actual" data-label="Realisasi">
                    <Input
                      value={kpi.actual}
                      onChange={(event) =>
                        onUpdate(kpi.id, 'actual', sanitizeDecimalInput(event.target.value))
                      }
                      inputMode="decimal"
                      autoComplete="off"
                      placeholder="0"
                      aria-labelledby="col-actual"
                      className="ledger-input ledger-input--num"
                    />
                  </TableCell>

                  <TableCell className="c-ach" data-label="Capaian">
                    <div className="ach-inner">
                      <div className="ach-top">
                        <span className="ach-pct tnum">{formatPercent(row.rawPct, 1)}</span>
                        {row.isCapped ? (
                          <span
                            className="ach-cap-note"
                            title={`Capaian dihitung dari ${formatNumberId(capMax)}% meskipun realisasi lebih tinggi`}
                          >
                            dibatasi {formatNumberId(capMax)}%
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

                  <TableCell className="c-score">
                    <span
                      className={cn(
                        'score-value tnum',
                        row.weightedScore === 0 && 'score-value--zero',
                      )}
                    >
                      {formatNumberId(row.weightedScore, 2)}
                    </span>
                  </TableCell>

                  <TableCell className="c-del">
                    <Tooltip>
                      <TooltipTrigger asChild>
                        <button
                          type="button"
                          className="delete-btn no-print"
                          aria-label={`Hapus ${label}`}
                          onClick={() => onDelete(kpi.id)}
                        >
                          <Trash2 className="size-4" aria-hidden="true" />
                        </button>
                      </TooltipTrigger>
                      <TooltipContent side="top" sideOffset={6}>
                        Hapus indikator
                      </TooltipContent>
                    </Tooltip>
                  </TableCell>
                </TableRow>
              )
            })}
          </TableBody>
          <TableFooter className="border-0 bg-transparent">
            <TableRow className="border-0 hover:bg-transparent">
              <TableCell colSpan={2} className="foot-total">
                <div className="kpi-table__foot-label">
                  <strong>Total</strong>
                  {computed.weightValid ? (
                    <span className="inline-flex items-center gap-1 text-forest">
                      <Check className="size-3.5" strokeWidth={2.4} aria-hidden="true" />
                      Bobot valid (100%)
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 text-brick">
                      <AlertCircle className="size-3.5" aria-hidden="true" />
                      Harus 100% · selisih {formatWeightDelta(computed.weightDelta)}
                    </span>
                  )}
                </div>
              </TableCell>
              <TableCell className="foot-weight">
                <span className="kpi-table__foot-total tnum">
                  {formatNumberId(computed.totalWeight)}%
                </span>
              </TableCell>
              <TableCell colSpan={2} className="foot-gap" />
              <TableCell className="foot-ach" />
              <TableCell className="foot-score">
                <span className="kpi-table__foot-total tnum">
                  {formatNumberId(computed.finalScore, 2)}
                </span>
              </TableCell>
              <TableCell className="foot-del" />
            </TableRow>
          </TableFooter>
        </Table>
      )}
      </div>
    </section>
  )
}
