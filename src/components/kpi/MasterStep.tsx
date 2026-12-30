import { useEffect } from 'react'
import { AlertCircle, ArrowRight, Check, Plus, Trash2 } from 'lucide-react'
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
  MAX_KPIS,
  effectiveCapMax,
  formatNumberId,
  formatRupiahInput,
  formatWeightDelta,
  masterWeightValid,
  parseNumber,
  sanitizeDecimalInput,
  sanitizeDigitsInput,
  type WorkspaceMaster,
} from '@/lib/kpi'
import { SchemeNote } from './SchemeNote'

type MasterStepProps = {
  master: WorkspaceMaster
  salesCount: number
  lastAddedKpiId: string | null
  onFocusHandled: () => void
  onChangeSetting: (field: 'period' | 'capMax' | 'baseBonus', value: string) => void
  onUpdateKpi: (id: string, field: 'name' | 'unit' | 'weight' | 'target', value: string) => void
  onAddKpi: () => void
  onDeleteKpi: (id: string) => void
  onNext: () => void
}

export function MasterStep({
  master,
  salesCount,
  lastAddedKpiId,
  onFocusHandled,
  onChangeSetting,
  onUpdateKpi,
  onAddKpi,
  onDeleteKpi,
  onNext,
}: MasterStepProps) {
  useEffect(() => {
    if (!lastAddedKpiId) return
    const input = document.querySelector<HTMLInputElement>(
      `input[data-master-kpi-id="${lastAddedKpiId}"]`,
    )
    if (!input) return
    input.focus({ preventScroll: true })
    input.select()
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    input.scrollIntoView({ block: 'nearest', behavior: reduceMotion ? 'auto' : 'smooth' })
    onFocusHandled()
  }, [lastAddedKpiId, onFocusHandled])

  const capRaw = master.capMax.trim()
  const capEffective = effectiveCapMax(master.capMax)
  const capAdjusted = capRaw !== '' && parseNumber(master.capMax) !== capEffective
  const weight = masterWeightValid(master.kpis)
  const atKpiLimit = master.kpis.length >= MAX_KPIS

  return (
    <section className="step-panel" aria-labelledby="master-heading">
      <header className="step-head">
        <div>
          <p className="step-kicker">Langkah 1 dari 3</p>
          <h2 id="master-heading" className="step-title">
            Master Data
          </h2>
          <p className="step-desc">
            Atur periode, target bonus, dan indikator KPI sekali saja. Semua sales memakai acuan
            yang sama.
          </p>
        </div>
        <Button type="button" onClick={onNext} className="primary-btn">
          Lanjut isi sales
          <ArrowRight className="size-4" aria-hidden="true" />
        </Button>
      </header>

      <div className="master-layout">
        <div className="master-main">
          <section className="card settings-card" aria-labelledby="settings-heading">
            <div className="card-head">
              <div>
                <h3 id="settings-heading" className="card-title">
                  Pengaturan evaluasi
                </h3>
                <p className="card-sub">Dipakai untuk perhitungan semua sales.</p>
              </div>
            </div>

            <div className="settings-grid">
              <div className="setting-field">
                <label htmlFor="master-period" className="field-label">
                  Periode evaluasi
                </label>
                <Input
                  id="master-period"
                  value={master.period}
                  onChange={(event) => onChangeSetting('period', event.target.value)}
                  placeholder="Contoh: Q1 2027"
                  autoComplete="off"
                  maxLength={40}
                  className="setting-input"
                />
              </div>

              <div className="setting-field">
                <label htmlFor="master-cap" className="field-label">
                  Batas maks. skor
                </label>
                <div className="relative">
                  <Input
                    id="master-cap"
                    value={master.capMax}
                    onChange={(event) =>
                      onChangeSetting('capMax', sanitizeDecimalInput(event.target.value))
                    }
                    inputMode="decimal"
                    autoComplete="off"
                    placeholder="120"
                    aria-invalid={capAdjusted || undefined}
                    aria-describedby="master-cap-helper"
                    className={cn(
                      'setting-input setting-input--cap tnum',
                      (capAdjusted || capRaw === '') && 'setting-input--warn',
                    )}
                  />
                  <span className="setting-suffix" aria-hidden="true">
                    %
                  </span>
                </div>
                <p
                  id="master-cap-helper"
                  className={cn('field-helper', (capAdjusted || capRaw === '') && 'field-helper--warn')}
                >
                  {capRaw === ''
                    ? 'Kosong: memakai 120%'
                    : capAdjusted
                      ? `Disesuaikan ke ${capEffective}%`
                      : 'Rentang 100–200%'}
                </p>
              </div>

              <div className="setting-field">
                <label htmlFor="master-bonus" className="field-label">
                  Target bonus penuh
                </label>
                <div className="relative">
                  <span className="setting-prefix" aria-hidden="true">
                    Rp
                  </span>
                  <Input
                    id="master-bonus"
                    value={formatRupiahInput(master.baseBonus)}
                    onChange={(event) =>
                      onChangeSetting('baseBonus', sanitizeDigitsInput(event.target.value))
                    }
                    inputMode="numeric"
                    autoComplete="off"
                    placeholder="0"
                    className="setting-input setting-input--bonus tnum"
                  />
                </div>
                <p className="field-helper">Dasar insentif sebelum multiplier skor.</p>
              </div>
            </div>
          </section>

          <section className="card kpi-master-card" aria-labelledby="master-kpi-heading">
            <div className="card-head">
              <div>
                <h3 id="master-kpi-heading" className="card-title">
                  Indikator KPI master
                </h3>
                <p className="card-sub">
                  Nama, satuan, bobot, dan target berlaku untuk semua sales. Realisasi diisi di
                  langkah 2.
                </p>
              </div>
              <Button
                type="button"
                variant="outline"
                onClick={onAddKpi}
                disabled={atKpiLimit}
                title={atKpiLimit ? `Maksimal ${MAX_KPIS} indikator` : undefined}
                className="ghost-btn"
              >
                <Plus className="size-4" aria-hidden="true" />
                Tambah indikator
              </Button>
            </div>

            {master.kpis.length === 0 ? (
              <div className="empty-state">
                <p className="empty-title">Belum ada indikator master</p>
                <p className="empty-desc">
                  Tambahkan indikator pertama agar semua sales punya acuan penilaian.
                </p>
                <Button
                  type="button"
                  variant="outline"
                  onClick={onAddKpi}
                  disabled={atKpiLimit}
                  className="ghost-btn"
                >
                  <Plus className="size-4" aria-hidden="true" />
                  Tambah indikator
                </Button>
              </div>
            ) : (
              <Table containerClassName="ledger-wrap" className="master-table">
                <TableHeader>
                  <TableRow className="table-head-row">
                    <TableHead className="col-name">Indikator</TableHead>
                    <TableHead className="col-unit">Satuan</TableHead>
                    <TableHead className="col-num">Bobot %</TableHead>
                    <TableHead className="col-num">Target</TableHead>
                    <TableHead className="col-action">
                      <span className="sr-only">Aksi</span>
                    </TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {master.kpis.map((kpi, index) => {
                    const label = kpi.name.trim() || `indikator baris ${index + 1}`
                    return (
                      <TableRow key={kpi.id} className="ledger-row master-row">
                        <TableCell className="cell-name" data-label="Indikator">
                          <Input
                            value={kpi.name}
                            onChange={(event) => onUpdateKpi(kpi.id, 'name', event.target.value)}
                            placeholder="Nama indikator"
                            aria-label={`Nama ${label}`}
                            maxLength={80}
                            autoComplete="off"
                            data-master-kpi-id={kpi.id}
                            className="cell-input cell-input--name"
                          />
                        </TableCell>
                        <TableCell className="cell-unit" data-label="Satuan">
                          <Input
                            value={kpi.unit}
                            onChange={(event) => onUpdateKpi(kpi.id, 'unit', event.target.value)}
                            placeholder="Satuan"
                            aria-label={`Satuan ${label}`}
                            maxLength={24}
                            autoComplete="off"
                            className="cell-input"
                          />
                        </TableCell>
                        <TableCell className="cell-num" data-label="Bobot (%)">
                          <Input
                            value={kpi.weight}
                            onChange={(event) =>
                              onUpdateKpi(kpi.id, 'weight', sanitizeDecimalInput(event.target.value))
                            }
                            inputMode="decimal"
                            autoComplete="off"
                            placeholder="0"
                            aria-label={`Bobot ${label}`}
                            className="cell-input tnum text-right"
                          />
                        </TableCell>
                        <TableCell className="cell-num" data-label="Target">
                          <Input
                            value={kpi.target}
                            onChange={(event) =>
                              onUpdateKpi(kpi.id, 'target', sanitizeDecimalInput(event.target.value))
                            }
                            inputMode="decimal"
                            autoComplete="off"
                            placeholder="0"
                            aria-label={`Target ${label}`}
                            className="cell-input tnum text-right"
                          />
                        </TableCell>
                        <TableCell className="cell-action">
                          <Tooltip>
                            <TooltipTrigger asChild>
                              <button
                                type="button"
                                className="delete-btn"
                                aria-label={`Hapus ${label}`}
                                onClick={() => onDeleteKpi(kpi.id)}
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
                <TableFooter className="table-foot">
                  <TableRow className="table-foot-row">
                    <TableCell colSpan={2} className="foot-label">
                      <strong>Total bobot</strong>
                      {weight.weightValid ? (
                        <span className="foot-state foot-state--ok">
                          <Check className="size-3.5" strokeWidth={2.4} aria-hidden="true" />
                          Valid (100%)
                        </span>
                      ) : (
                        <span className="foot-state foot-state--bad">
                          <AlertCircle className="size-3.5" aria-hidden="true" />
                          Harus 100% · selisih {formatWeightDelta(weight.weightDelta)}
                        </span>
                      )}
                    </TableCell>
                    <TableCell className="cell-num foot-total tnum">
                      {formatNumberId(weight.totalWeight)}%
                    </TableCell>
                    <TableCell colSpan={2} />
                  </TableRow>
                </TableFooter>
              </Table>
            )}
          </section>
        </div>

        <aside className="master-side">
          <SchemeNote />
          <div className="card flow-note">
            <p className="flow-note__text">
              <strong>{salesCount} sales</strong> memakai master ini. Setelah indikator dan bobot
              siap, lanjut isi realisasi tiap sales.
            </p>
            <Button type="button" variant="outline" onClick={onNext} className="ghost-btn flow-note__btn">
              Lanjut ke Sales
              <ArrowRight className="size-4" aria-hidden="true" />
            </Button>
          </div>
        </aside>
      </div>
    </section>
  )
}
