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
  ROLE_LABELS,
  formatNumberId,
  formatPercent,
  formatRupiah,
  formatWeightDelta,
  normalizePayoutPolicy,
  sanitizeDecimalInput,
  sanitizeKindInput,
  type SalesPerson,
  type SalesRole,
  type SheetComputation,
  type WorkspaceMaster,
  type WorkspaceValidation,
} from '@/lib/kpi'
import { PeopleList } from './PeopleList'

type SalesStepProps = {
  master: WorkspaceMaster
  sales: SalesPerson[]
  selected: SalesPerson | null
  computedMap: Map<string, SheetComputation>
  selectedComputed: SheetComputation | null
  validation: WorkspaceValidation
  lastAddedSalesId: string | null
  onFocusHandled: () => void
  onSelect: (id: string) => void
  onAddSales: () => void
  onDeleteSales: (id: string) => void
  onUpdateSalesProfile: (
    id: string,
    field: 'name' | 'code' | 'role' | 'parentId' | 'targetFactor',
    value: string,
  ) => void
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
  validation,
  lastAddedSalesId,
  onFocusHandled,
  onSelect,
  onAddSales,
  onDeleteSales,
  onUpdateSalesProfile,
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

  const weight = validation.master.weight
  const masterValid = validation.master.valid
  const selectedRules = selected ? validation.sales.persons[selected.id] ?? null : null
  const selectedValid = Boolean(selected && masterValid && selectedRules?.valid)
  const selectedName = selected?.name.trim() || 'sales ini'
  const nextDisabled = !validation.valid
  const nextTitle = !masterValid
    ? 'Perbaiki aturan di Master Data terlebih dahulu'
    : sales.length === 0
      ? 'Tambah minimal satu sales'
      : !validation.sales.valid
        ? 'Lengkapi hierarki Manager → SPV → Staff dan realisasi semua sales agar hasil final'
        : undefined
  const missingCount = selectedRules?.missingKpiIds.length ?? 0
  const invalidCount = selectedRules?.invalidKpiIds.length ?? 0
  const payout = normalizePayoutPolicy(master.payout)
  const requiredParentRole: SalesRole | null =
    selected?.role === 'spv' ? 'manager' : selected?.role === 'staff' ? 'spv' : null
  const eligibleParents = selected
    ? sales.filter(
        (person) =>
          person.id !== selected.id &&
          (requiredParentRole === null ? false : person.role === requiredParentRole),
      )
    : []
  const currentParent = selected
    ? sales.find((person) => person.id === selected.parentId) ?? null
    : null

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
        <Button
          type="button"
          onClick={onNext}
          disabled={nextDisabled}
          title={nextTitle}
          className="primary-btn"
        >
          Lihat KPI &amp; insentif
          <ArrowRight className="size-4" aria-hidden="true" />
        </Button>
      </header>

      {!masterValid ? (
        <div className="notice-banner notice-banner--error" role="status">
          <AlertCircle className="size-4 shrink-0" aria-hidden="true" />
          <div className="notice-banner__body">
            <p>
              <strong>Aturan master belum terpenuhi ({validation.master.issues.length}).</strong>{' '}
              {validation.master.issues[0]?.message}
              {validation.master.issues.length > 1
                ? ` Dan ${validation.master.issues.length - 1} aturan lain.`
                : ''}
            </p>
          </div>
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
          personValidation={validation.sales.persons}
          masterValid={masterValid}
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
                  onChange={(event) => onUpdateSalesProfile(selected.id, 'name', event.target.value)}
                  placeholder="Nama sales"
                  autoComplete="off"
                  maxLength={60}
                  data-sales-id={selected.id}
                  aria-invalid={selectedRules?.nameIssue ? true : undefined}
                  aria-describedby={
                    selectedRules?.nameIssue ? 'sales-name-error' : undefined
                  }
                  className={cn('name-input', selectedRules?.nameIssue && 'cell-input--invalid')}
                />
                {selectedRules?.nameIssue ? (
                  <p id="sales-name-error" className="field-error">
                    {selectedRules.nameIssue === 'missing'
                      ? 'Nama sales wajib diisi.'
                      : 'Nama sales sudah dipakai orang lain; gunakan nama unik.'}
                  </p>
                ) : null}
              </div>

              <div className="mini-stats" aria-live="polite">
                <div className="mini-stat">
                  <span className="mini-stat__label">
                    {selectedValid ? 'Skor' : 'Skor sementara'}
                  </span>
                  <strong className="mini-stat__value tnum">
                    {formatPercent(selectedComputed?.finalScore ?? 0, 1)}
                  </strong>
                </div>
                <div className="mini-stat">
                  <span className="mini-stat__label">Estimasi</span>
                  {selectedValid ? (
                    <strong className="mini-stat__value tnum">
                      {formatRupiah(selectedComputed?.bonusAmount ?? 0)}
                    </strong>
                  ) : (
                    <strong className="mini-stat__value mini-stat__value--draft">
                      Belum final
                    </strong>
                  )}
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

            <div className="sales-profile-grid">
              <div className="editor-field">
                <label htmlFor="sales-code" className="field-label">
                  Kode sales
                </label>
                <Input
                  id="sales-code"
                  value={selected.code}
                  onChange={(event) =>
                    onUpdateSalesProfile(selected.id, 'code', event.target.value)
                  }
                  placeholder="STF-001"
                  autoComplete="off"
                  maxLength={24}
                  aria-invalid={selectedRules?.codeIssue ? true : undefined}
                  aria-describedby={selectedRules?.codeIssue ? 'sales-code-error' : undefined}
                  className={cn('cell-input', selectedRules?.codeIssue && 'cell-input--invalid')}
                />
                {selectedRules?.codeIssue ? (
                  <p id="sales-code-error" className="cell-error">
                    {selectedRules.codeIssue === 'missing'
                      ? 'Kode sales wajib diisi.'
                      : 'Kode sales sudah dipakai sales lain.'}
                  </p>
                ) : null}
              </div>
              <div className="editor-field">
                <label htmlFor="sales-role" className="field-label">
                  Peran
                </label>
                <select
                  id="sales-role"
                  value={selected.role}
                  onChange={(event) =>
                    onUpdateSalesProfile(selected.id, 'role', event.target.value as SalesRole)
                  }
                  aria-invalid={selectedRules?.roleIssue ? true : undefined}
                  aria-describedby={selectedRules?.roleIssue ? 'sales-role-error' : undefined}
                  className={cn(
                    'cell-input editor-select',
                    selectedRules?.roleIssue && 'cell-input--invalid',
                  )}
                >
                  {(Object.keys(ROLE_LABELS) as SalesRole[]).map((role) => (
                    <option key={role} value={role}>
                      {ROLE_LABELS[role]}
                    </option>
                  ))}
                </select>
                {selectedRules?.roleIssue ? (
                  <p id="sales-role-error" className="cell-error">
                    Peran wajib dipilih.
                  </p>
                ) : null}
              </div>
              <div className="editor-field">
                <label htmlFor="sales-parent" className="field-label">
                  Atasan langsung
                </label>
                <select
                  id="sales-parent"
                  value={selected.parentId}
                  disabled={selected.role === 'manager'}
                  onChange={(event) =>
                    onUpdateSalesProfile(selected.id, 'parentId', event.target.value)
                  }
                  aria-invalid={selectedRules?.managerIssue ? true : undefined}
                  aria-describedby={
                    selectedRules?.managerIssue ? 'sales-parent-error' : 'sales-parent-helper'
                  }
                  className={cn(
                    'cell-input editor-select',
                    selectedRules?.managerIssue && 'cell-input--invalid',
                  )}
                >
                  <option value="">
                    {selected.role === 'manager'
                      ? '— tanpa atasan'
                      : requiredParentRole
                        ? `Pilih ${ROLE_LABELS[requiredParentRole]}`
                        : 'Pilih atasan'}
                  </option>
                  {selected.parentId && !eligibleParents.some((p) => p.id === selected.parentId) ? (
                    <option value={selected.parentId}>
                      {currentParent
                        ? `${ROLE_LABELS[currentParent.role]}: ${currentParent.name}`
                        : 'Atasan tidak ditemukan'}
                    </option>
                  ) : null}
                  {eligibleParents.map((parent) => (
                    <option key={parent.id} value={parent.id}>
                      {parent.name.trim() || 'Tanpa nama'}
                      {parent.code ? ` (${parent.code})` : ''}
                    </option>
                  ))}
                </select>
                {selectedRules?.managerIssue ? (
                  <p id="sales-parent-error" className="cell-error">
                    {selectedRules.managerIssue === 'missing'
                      ? `Atasan ${requiredParentRole ? ROLE_LABELS[requiredParentRole] : ''} wajib dipilih.`
                      : `Atasan harus ${requiredParentRole ? ROLE_LABELS[requiredParentRole] : ''} yang sesuai.`}
                  </p>
                ) : (
                  <p id="sales-parent-helper" className="field-helper">
                    {selected.role === 'manager'
                      ? 'Manager berada di puncak hierarki.'
                      : selected.role === 'spv'
                        ? 'SPV berada di bawah Manager.'
                        : 'Staff berada di bawah SPV.'}
                  </p>
                )}
              </div>
              <div className="editor-field">
                <label htmlFor="sales-factor" className="field-label">
                  Faktor target (×)
                </label>
                <Input
                  id="sales-factor"
                  value={selected.targetFactor}
                  onChange={(event) =>
                    onUpdateSalesProfile(
                      selected.id,
                      'targetFactor',
                      sanitizeDecimalInput(event.target.value),
                    )
                  }
                  inputMode="decimal"
                  autoComplete="off"
                  placeholder="1"
                  aria-invalid={!selectedRules?.factorValid ? true : undefined}
                  aria-describedby={
                    !selectedRules?.factorValid ? 'sales-factor-error' : 'sales-factor-helper'
                  }
                  className={cn(
                    'cell-input tnum',
                    !selectedRules?.factorValid && 'cell-input--invalid',
                  )}
                />
                {!selectedRules?.factorValid ? (
                  <p id="sales-factor-error" className="cell-error">
                    Faktor target harus 0,01–2.
                  </p>
                ) : (
                  <p id="sales-factor-helper" className="field-helper">
                    1 = target penuh; 0,5 = prorata setengah periode/wilayah. Hanya KPI nominal/jumlah yang dip prorata; persen tetap target master.
                  </p>
                )}
              </div>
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
                  Isi realisasi aktual {selectedName}. Target efektif mengikuti faktor sales;
                  bobot dan gate dikunci dari master data.
                </p>

                {missingCount > 0 || invalidCount > 0 ? (
                  <div className="notice-banner notice-banner--inline" role="status">
                    <AlertCircle className="size-4 shrink-0" aria-hidden="true" />
                    <p>
                      {missingCount > 0 ? `${missingCount} realisasi belum diisi` : ''}
                      {missingCount > 0 && invalidCount > 0 ? ' dan ' : ''}
                      {invalidCount > 0 ? `${invalidCount} nilai tidak valid` : ''}. Hasil
                      berstatus draft sampai semua realisasi sales ini lengkap.
                    </p>
                  </div>
                ) : null}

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
                          : row.rawPct >= payout.bonusThresholdPct
                            ? 'bar-fill--warn'
                            : 'bar-fill--low'
                      const barWidth = Math.min(Math.max(row.rawPct, 0), 100)
                      const actualBlank = row.actualMissing || row.actualInvalid
                      return (
                        <TableRow key={kpi.id} className="ledger-row actual-row">
                          <TableCell className="cell-name" data-label="Indikator">
                            <span className="cell-static cell-static--name">{kpi.name.trim() || '—'}</span>
                            {kpi.gate !== 'none' ? (
                              <span
                                className={cn(
                                  'gate-chip',
                                  kpi.gate === 'critical' && 'gate-chip--critical',
                                )}
                              >
                                Gate {kpi.gate === 'critical' ? 'kritis' : 'wajib'} ≥{' '}
                                {formatNumberId(row.gateMinPct ?? 0)}%
                              </span>
                            ) : null}
                          </TableCell>
                          <TableCell className="cell-unit" data-label="Satuan">
                            <span className="cell-static">{kpi.unit.trim() || '—'}</span>
                          </TableCell>
                          <TableCell className="cell-bobot" data-label="Bobot">
                            <span className="cell-static tnum">{formatNumberId(row.weight)}%</span>
                          </TableCell>
                          <TableCell className="cell-target" data-label="Target efektif">
                            <span
                              className="cell-static tnum"
                              title={
                                row.masterTarget !== row.target
                                  ? `Target master ${formatNumberId(row.masterTarget)}`
                                  : undefined
                              }
                            >
                              {formatNumberId(row.target)}
                            </span>
                            {row.masterTarget !== row.target ? (
                              <span className="ach-cap-note">
                                master {formatNumberId(row.masterTarget)}
                              </span>
                            ) : null}
                          </TableCell>
                          <TableCell className="cell-actual" data-label="Realisasi">
                            <Input
                              value={selected.actuals[kpi.id] ?? ''}
                              onChange={(event) =>
                                onUpdateActual(
                                  selected.id,
                                  kpi.id,
                                  sanitizeKindInput(event.target.value, kpi.kind),
                                )
                              }
                              inputMode={kpi.kind === 'count' ? 'numeric' : 'decimal'}
                              autoComplete="off"
                              placeholder="—"
                              aria-label={`Realisasi ${label} untuk ${selectedName}`}
                              aria-invalid={actualBlank || undefined}
                              aria-describedby={
                                actualBlank ? `actual-err-${index}` : undefined
                              }
                              data-actual-kpi={kpi.id}
                              className={cn(
                                'cell-input tnum cell-input--actual',
                                actualBlank && 'cell-input--invalid',
                              )}
                            />
                          </TableCell>
                          <TableCell className="cell-ach" data-label="Capaian">
                            {row.actualInvalid ? (
                              <span id={`actual-err-${index}`} className="ach-missing">
                                Nilai tidak valid
                              </span>
                            ) : row.actualMissing ? (
                              <span id={`actual-err-${index}`} className="ach-missing">
                                Belum diisi
                              </span>
                            ) : (
                              <div className="ach-inner">
                                <div className="ach-top">
                                  <span className="ach-pct tnum">
                                    {formatPercent(row.rawPct, 1)}
                                  </span>
                                  {row.gateStatus === 'fail-critical' ? (
                                    <span className="ach-missing">gate kritis gagal</span>
                                  ) : row.gateStatus === 'fail-required' ? (
                                    <span className="ach-missing">gate wajib gagal</span>
                                  ) : row.isAnomaly ? (
                                    <span className="ach-cap-note">perlu cek · sangat tinggi</span>
                                  ) : row.isCapped ? (
                                    <span className="ach-cap-note">
                                      efektif {formatPercent(row.effectivePct, 1)}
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
                            )}
                          </TableCell>
                          <TableCell className="cell-score" data-label="Skor">
                            {actualBlank ? (
                              <span className="score-value score-value--zero tnum">—</span>
                            ) : (
                              <span
                                className={cn(
                                  'score-value tnum',
                                  row.weightedScore === 0 && 'score-value--zero',
                                )}
                              >
                                {formatNumberId(row.weightedScore, 2)}
                              </span>
                            )}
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
                        {selectedComputed?.dataComplete
                          ? formatNumberId(selectedComputed.finalScore, 2)
                          : '—'}
                      </TableCell>
                    </TableRow>
                  </TableFooter>
                </Table>

                <div className="detail-foot">
                  <p>
                    {selectedValid
                      ? selectedComputed && selectedComputed.punishmentReasons.length > 0
                        ? `Data valid. Punishment diterapkan: ${selectedComputed.punishmentReasons.join(' ')}`
                        : `Hierarki Manager → SPV → Staff valid, bobot ${formatNumberId(weight.totalWeight)}% valid, dan semua realisasi terisi. Benefit siap dihitung final.`
                      : !masterValid
                        ? `Hasil masih draft — aturan master belum valid${
                            !weight.weightValid
                              ? ` (bobot ${formatNumberId(weight.totalWeight)}%, selisih ${formatWeightDelta(weight.weightDelta)})`
                              : ''
                          }.`
                        : `Hasil masih draft — ${
                            missingCount > 0 ? `${missingCount} realisasi belum diisi` : ''
                          }${missingCount > 0 && invalidCount > 0 ? ' dan ' : ''}${
                            invalidCount > 0 ? `${invalidCount} nilai tidak valid` : ''
                          }${
                            missingCount === 0 && invalidCount === 0
                              ? 'lengkapi nama dan data sales'
                              : ''
                          }.`}
                  </p>
                  <Button
                    type="button"
                    variant="outline"
                    onClick={onNext}
                    disabled={nextDisabled}
                    title={nextTitle}
                    className="ghost-btn"
                  >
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
