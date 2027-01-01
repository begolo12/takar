import { useEffect } from 'react'
import { AlertCircle, ArrowRight, Check, Plus, Trash2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from '@/components/ui/tooltip'
import { cn } from '@/lib/utils'
import {
  GATE_LABELS,
  KPI_DIRECTION_LABELS,
  KPI_KIND_LABELS,
  MAX_KPIS,
  MAX_WEIGHT_PER_KPI,
  MIN_KPIS,
  effectiveCapMax,
  formatNumberId,
  formatRupiahInput,
  formatWeightDelta,
  parseNumber,
  sanitizeDecimalInput,
  sanitizeDigitsInput,
  sanitizeKindInput,
  type GateLevel,
  type KpiDirection,
  type KpiKind,
  type MasterValidation,
  type PayoutPolicy,
  type RoleWeights,
  type WorkspaceMaster,
} from '@/lib/kpi'
import { SchemeNote } from './SchemeNote'

type MasterStepProps = {
  master: WorkspaceMaster
  salesCount: number
  validation: MasterValidation
  lastAddedKpiId: string | null
  onFocusHandled: () => void
  onChangeSetting: (field: 'period' | 'capMax' | 'baseBonus', value: string) => void
  onChangePayout: (field: keyof PayoutPolicy, value: string) => void
  onChangeRoleWeights: (field: keyof RoleWeights, value: string) => void
  onUpdateKpi: (
    id: string,
    field:
      | 'name'
      | 'unit'
      | 'kind'
      | 'direction'
      | 'gate'
      | 'gateMinPct'
      | 'weight'
      | 'target'
      | 'prorate',
    value: string | boolean,
  ) => void
  onAddKpi: () => void
  onDeleteKpi: (id: string) => void
  onNext: () => void
}

const ERROR_CLASS = 'cell-input--invalid'

export function MasterStep({
  master,
  salesCount,
  validation,
  lastAddedKpiId,
  onFocusHandled,
  onChangeSetting,
  onChangePayout,
  onChangeRoleWeights,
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
  const weight = validation.weight
  const atKpiLimit = master.kpis.length >= MAX_KPIS

  const payoutFields: Array<{
    field: keyof PayoutPolicy
    label: string
    id: string
    helper: string
  }> = [
    {
      field: 'bonusThresholdPct',
      label: 'Ambang benefit (%)',
      id: 'payout-threshold',
      helper: 'Skor minimum agar ada insentif (50–99%).',
    },
    {
      field: 'maxMultiplierPct',
      label: 'Multiplier maks. (%)',
      id: 'payout-max-multiplier',
      helper: 'Batas payout dari bonus dasar (100–200%).',
    },
    {
      field: 'overTargetFactorPct',
      label: 'Nilai poin > target (%)',
      id: 'payout-over-target',
      helper: 'Poin di atas 100 hanya bernilai sebagian.',
    },
    {
      field: 'requiredGateCapPct',
      label: 'Cap gate wajib (%)',
      id: 'payout-required-cap',
      helper: 'Multiplier maksimum bila gate wajib gagal tipis.',
    },
    {
      field: 'benefitFloorPct',
      label: 'Lantai benefit (%)',
      id: 'payout-benefit-floor',
      helper: 'Multiplier di ambang benefit. 0 = kurva sepenuhnya kontinu tanpa loncatan.',
    },
    {
      field: 'managerAccountabilityPct',
      label: 'Akuntabilitas Manager (%)',
      id: 'payout-manager-accountability',
      helper: 'Porsi multiplier Manager dari skor tim bawahan (0–50%).',
    },
    {
      field: 'spvAccountabilityPct',
      label: 'Akuntabilitas SPV (%)',
      id: 'payout-spv-accountability',
      helper: 'Porsi multiplier SPV dari skor tim bawahan (0–50%).',
    },
  ]

  return (
    <section className="step-panel" aria-labelledby="master-heading">
      <header className="step-head">
        <div>
          <p className="step-kicker">Langkah 1 dari 3</p>
          <h2 id="master-heading" className="step-title">
            Master Data
          </h2>
          <p className="step-desc">
            Atur periode, kebijakan benefit &amp; punishment, dan indikator KPI sekali saja. Semua
            sales memakai acuan yang sama.
          </p>
        </div>
        <Button
          type="button"
          onClick={onNext}
          disabled={!validation.valid}
          title={
            validation.valid
              ? undefined
              : 'Lengkapi aturan master (periode, bonus, kebijakan, tipe/arah/gate, bobot 100%, target) sebelum lanjut'
          }
          className="primary-btn"
        >
          Lanjut isi sales
          <ArrowRight className="size-4" aria-hidden="true" />
        </Button>
      </header>

      {!validation.valid ? (
        <div className="notice-banner notice-banner--error" role="status">
          <AlertCircle className="size-4 shrink-0" aria-hidden="true" />
          <div className="notice-banner__body">
            <p>
              <strong>Aturan master belum terpenuhi ({validation.issues.length}).</strong> Hasil
              KPI belum bisa difinalkan.
            </p>
            <ul className="rule-list">
              {validation.issues.slice(0, 4).map((issue, index) => (
                <li key={`${issue.code}-${issue.kpiId ?? issue.salesId ?? index}`}>
                  {issue.message}
                </li>
              ))}
              {validation.issues.length > 4 ? (
                <li>Dan {validation.issues.length - 4} aturan lain — lihat tanda pada kartu.</li>
              ) : null}
            </ul>
          </div>
        </div>
      ) : null}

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
                  aria-invalid={!validation.periodValid || undefined}
                  aria-describedby={!validation.periodValid ? 'master-period-helper' : undefined}
                  className={cn('setting-input', !validation.periodValid && 'setting-input--error')}
                />
                {!validation.periodValid ? (
                  <p id="master-period-helper" className="field-helper field-helper--error">
                    Periode evaluasi wajib diisi.
                  </p>
                ) : null}
              </div>

              <div className="setting-field">
                <label htmlFor="master-cap" className="field-label">
                  Batas maks. capaian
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
                    aria-invalid={!validation.bonusValid || undefined}
                    aria-describedby="master-bonus-helper"
                    className={cn(
                      'setting-input setting-input--bonus tnum',
                      !validation.bonusValid && 'setting-input--error',
                    )}
                  />
                </div>
                <p
                  id="master-bonus-helper"
                  className={cn(
                    'field-helper',
                    !validation.bonusValid && 'field-helper--error',
                  )}
                >
                  {validation.bonusValid
                    ? 'Dasar insentif sebelum multiplier skor.'
                    : 'Target bonus penuh wajib lebih dari Rp 0.'}
                </p>
              </div>
            </div>
          </section>

          <section className="card settings-card" aria-labelledby="payout-heading">
            <div className="card-head">
              <div>
                <h3 id="payout-heading" className="card-title">
                  Kebijakan benefit &amp; punishment
                </h3>
                <p className="card-sub">
                  Ambang, batas payout, nilai lebih target, dan hukuman gate wajib.
                </p>
              </div>
            </div>
            <div className="settings-grid settings-grid--payout">
              {payoutFields.map((item) => (
                <div className="setting-field" key={item.field}>
                  <label htmlFor={item.id} className="field-label">
                    {item.label}
                  </label>
                  <div className="relative">
                    <Input
                      id={item.id}
                      value={master.payout[item.field]}
                      onChange={(event) =>
                        onChangePayout(item.field, sanitizeDecimalInput(event.target.value))
                      }
                      inputMode="decimal"
                      autoComplete="off"
                      placeholder="0"
                      aria-invalid={!validation.payoutValid || undefined}
                      aria-describedby={`${item.id}-helper`}
                      className={cn(
                        'setting-input setting-input--cap tnum',
                        !validation.payoutValid && 'setting-input--error',
                      )}
                    />
                    <span className="setting-suffix" aria-hidden="true">
                      %
                    </span>
                  </div>
                  <p
                    id={`${item.id}-helper`}
                    className={cn(
                      'field-helper',
                      !validation.payoutValid && 'field-helper--error',
                    )}
                  >
                    {!validation.payoutValid ? 'Nilai kebijakan di luar rentang.' : item.helper}
                  </p>
                </div>
              ))}
            </div>

            <div className="role-weights-block">
              <h4 className="scheme-rules__title">Bobot peran dalam rekap manager</h4>
              <p className="card-sub">
                Skor tim per manager memakai rata-rata tiap level: Manager &gt; SPV &gt; Staff,
                total 100%.
              </p>
              <div className="settings-grid settings-grid--roles">
                {(
                  [
                    { field: 'manager', label: 'Bobot Manager (%)', id: 'role-weight-manager' },
                    { field: 'spv', label: 'Bobot SPV (%)', id: 'role-weight-spv' },
                    { field: 'staff', label: 'Bobot Staff (%)', id: 'role-weight-staff' },
                  ] as Array<{ field: keyof RoleWeights; label: string; id: string }>
                ).map((item) => (
                  <div className="setting-field" key={item.field}>
                    <label htmlFor={item.id} className="field-label">
                      {item.label}
                    </label>
                    <div className="relative">
                      <Input
                        id={item.id}
                        value={master.roleWeights[item.field]}
                        onChange={(event) =>
                          onChangeRoleWeights(
                            item.field,
                            sanitizeDecimalInput(event.target.value),
                          )
                        }
                        inputMode="decimal"
                        autoComplete="off"
                        placeholder="0"
                        aria-invalid={!validation.roleWeightsValid || undefined}
                        aria-describedby={`${item.id}-helper`}
                        className={cn(
                          'setting-input setting-input--cap tnum',
                          !validation.roleWeightsValid && 'setting-input--error',
                        )}
                      />
                      <span className="setting-suffix" aria-hidden="true">
                        %
                      </span>
                    </div>
                    <p
                      id={`${item.id}-helper`}
                      className={cn(
                        'field-helper',
                        !validation.roleWeightsValid && 'field-helper--error',
                      )}
                    >
                      {!validation.roleWeightsValid
                        ? 'Harus total 100% dan Manager > SPV > Staff.'
                        : 'Bagian skor rekap pada level ini.'}
                    </p>
                  </div>
                ))}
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
                  Minimal {MIN_KPIS} indikator, bobot tiap indikator maksimal {MAX_WEIGHT_PER_KPI}%.
                  Tipe, arah, dan gate menentukan cara benefit &amp; punishment dihitung.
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
              <>
                <div className="kpi-editor-list">
                  {master.kpis.map((kpi, index) => {
                    const label = kpi.name.trim() || `indikator baris ${index + 1}`
                    const issues = validation.rows[kpi.id]
                    const nameError = issues?.name
                    const ids = {
                      name: `master-kpi-name-${index}`,
                      unit: `master-kpi-unit-${index}`,
                      kind: `master-kpi-kind-${index}`,
                      direction: `master-kpi-direction-${index}`,
                      gate: `master-kpi-gate-${index}`,
                      gateMin: `master-kpi-gate-min-${index}`,
                      weight: `master-kpi-weight-${index}`,
                      target: `master-kpi-target-${index}`,
                      prorate: `master-kpi-prorate-${index}`,
                    }
                    return (
                      <article key={kpi.id} className="kpi-editor-card master-row">
                        <div className="kpi-editor-head">
                          <div className="editor-field editor-field--name">
                            <label htmlFor={ids.name} className="field-label">
                              Indikator
                            </label>
                            <Input
                              id={ids.name}
                              value={kpi.name}
                              onChange={(event) => onUpdateKpi(kpi.id, 'name', event.target.value)}
                              placeholder="Nama indikator"
                              aria-label={`Nama ${label}`}
                              maxLength={80}
                              autoComplete="off"
                              data-master-kpi-id={kpi.id}
                              aria-invalid={nameError ? true : undefined}
                              aria-describedby={nameError ? `${ids.name}-err` : undefined}
                              className={cn(
                                'cell-input cell-input--name',
                                nameError && ERROR_CLASS,
                              )}
                            />
                            {nameError ? (
                              <p id={`${ids.name}-err`} className="cell-error">
                                {nameError === 'missing'
                                  ? 'Nama indikator wajib diisi.'
                                  : 'Nama indikator ganda.'}
                              </p>
                            ) : null}
                          </div>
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
                        </div>

                        <div className="kpi-editor-grid">
                          <div className="editor-field">
                            <label htmlFor={ids.unit} className="field-label">
                              Satuan
                            </label>
                            <Input
                              id={ids.unit}
                              value={kpi.unit}
                              onChange={(event) =>
                                onUpdateKpi(kpi.id, 'unit', event.target.value)
                              }
                              placeholder="Satuan"
                              aria-label={`Satuan ${label}`}
                              maxLength={24}
                              autoComplete="off"
                              aria-invalid={issues?.unit ? true : undefined}
                              aria-describedby={issues?.unit ? `${ids.unit}-err` : undefined}
                              className={cn('cell-input', issues?.unit && ERROR_CLASS)}
                            />
                            {issues?.unit ? (
                              <p id={`${ids.unit}-err`} className="cell-error">
                                Satuan wajib diisi.
                              </p>
                            ) : null}
                          </div>

                          <div className="editor-field">
                            <label htmlFor={ids.kind} className="field-label">
                              Tipe
                            </label>
                            <select
                              id={ids.kind}
                              value={kpi.kind}
                              onChange={(event) =>
                                onUpdateKpi(kpi.id, 'kind', event.target.value as KpiKind)
                              }
                              aria-label={`Tipe ${label}`}
                              aria-invalid={issues?.kind ? true : undefined}
                              aria-describedby={issues?.kind ? `${ids.kind}-err` : undefined}
                              className={cn('cell-input editor-select', issues?.kind && ERROR_CLASS)}
                            >
                              {(Object.keys(KPI_KIND_LABELS) as KpiKind[]).map((kind) => (
                                <option key={kind} value={kind}>
                                  {KPI_KIND_LABELS[kind]}
                                </option>
                              ))}
                            </select>
                            {issues?.kind ? (
                              <p id={`${ids.kind}-err`} className="cell-error">
                                Tipe wajib dipilih.
                              </p>
                            ) : null}
                          </div>

                          <div className="editor-field">
                            <label htmlFor={ids.direction} className="field-label">
                              Arah penilaian
                            </label>
                            <select
                              id={ids.direction}
                              value={kpi.direction}
                              onChange={(event) =>
                                onUpdateKpi(
                                  kpi.id,
                                  'direction',
                                  event.target.value as KpiDirection,
                                )
                              }
                              aria-label={`Arah ${label}`}
                              aria-invalid={issues?.direction ? true : undefined}
                              aria-describedby={
                                issues?.direction ? `${ids.direction}-err` : undefined
                              }
                              className={cn(
                                'cell-input editor-select',
                                issues?.direction && ERROR_CLASS,
                              )}
                            >
                              {(Object.keys(KPI_DIRECTION_LABELS) as KpiDirection[]).map(
                                (direction) => (
                                  <option key={direction} value={direction}>
                                    {KPI_DIRECTION_LABELS[direction]}
                                  </option>
                                ),
                              )}
                            </select>
                            {issues?.direction ? (
                              <p id={`${ids.direction}-err`} className="cell-error">
                                Arah wajib dipilih.
                              </p>
                            ) : null}
                          </div>

                          <div className="editor-field">
                            <label htmlFor={ids.gate} className="field-label">
                              Gate
                            </label>
                            <select
                              id={ids.gate}
                              value={kpi.gate}
                              onChange={(event) =>
                                onUpdateKpi(kpi.id, 'gate', event.target.value as GateLevel)
                              }
                              aria-label={`Gate ${label}`}
                              aria-invalid={issues?.gate ? true : undefined}
                              aria-describedby={issues?.gate ? `${ids.gate}-err` : undefined}
                              className={cn('cell-input editor-select', issues?.gate && ERROR_CLASS)}
                            >
                              {(Object.keys(GATE_LABELS) as GateLevel[]).map((gate) => (
                                <option key={gate} value={gate}>
                                  {GATE_LABELS[gate]}
                                </option>
                              ))}
                            </select>
                            {issues?.gate ? (
                              <p id={`${ids.gate}-err`} className="cell-error">
                                Gate wajib dipilih.
                              </p>
                            ) : null}
                          </div>

                          <div className="editor-field">
                            <label htmlFor={ids.weight} className="field-label">
                              Bobot (%)
                            </label>
                            <Input
                              id={ids.weight}
                              value={kpi.weight}
                              onChange={(event) =>
                                onUpdateKpi(
                                  kpi.id,
                                  'weight',
                                  sanitizeDecimalInput(event.target.value),
                                )
                              }
                              inputMode="decimal"
                              autoComplete="off"
                              placeholder="0"
                              aria-label={`Bobot ${label}`}
                              aria-invalid={
                                issues?.weight || issues?.weightTooHigh ? true : undefined
                              }
                              aria-describedby={
                                issues?.weight || issues?.weightTooHigh
                                  ? `${ids.weight}-err`
                                  : undefined
                              }
                              className={cn(
                                'cell-input tnum',
                                (issues?.weight || issues?.weightTooHigh) && ERROR_CLASS,
                              )}
                            />
                            {issues?.weight ? (
                              <p id={`${ids.weight}-err`} className="cell-error">
                                Bobot harus &gt; 0.
                              </p>
                            ) : issues?.weightTooHigh ? (
                              <p id={`${ids.weight}-err`} className="cell-error">
                                Bobot maksimal {MAX_WEIGHT_PER_KPI}%.
                              </p>
                            ) : null}
                          </div>

                          <div className="editor-field">
                            <label htmlFor={ids.target} className="field-label">
                              Target
                            </label>
                            <Input
                              id={ids.target}
                              value={kpi.target}
                              onChange={(event) =>
                                onUpdateKpi(
                                  kpi.id,
                                  'target',
                                  sanitizeKindInput(event.target.value, kpi.kind),
                                )
                              }
                              inputMode={kpi.kind === 'count' ? 'numeric' : 'decimal'}
                              autoComplete="off"
                              placeholder="0"
                              aria-label={`Target ${label}`}
                              aria-invalid={issues?.target ? true : undefined}
                              aria-describedby={issues?.target ? `${ids.target}-err` : undefined}
                              className={cn(
                                'cell-input tnum',
                                issues?.target && ERROR_CLASS,
                              )}
                            />
                            {issues?.target ? (
                              <p id={`${ids.target}-err`} className="cell-error">
                                {kpi.kind === 'percent'
                                  ? 'Target persen 1–100%.'
                                  : kpi.kind === 'count'
                                    ? 'Target harus bilangan bulat > 0.'
                                    : 'Target harus > 0.'}
                              </p>
                            ) : null}
                          </div>

                          <div className="editor-field">
                            <label htmlFor={ids.prorate} className="field-label">
                              Prorata target
                            </label>
                            <select
                              id={ids.prorate}
                              value={kpi.prorate ? 'yes' : 'no'}
                              disabled={kpi.kind === 'percent' || kpi.kind === 'decimal'}
                              onChange={(event) =>
                                onUpdateKpi(kpi.id, 'prorate', event.target.value === 'yes')
                              }
                              aria-label={`Prorata target ${label}`}
                              aria-invalid={issues?.prorate ? true : undefined}
                              aria-describedby={
                                issues?.prorate ? `${ids.prorate}-err` : `${ids.prorate}-helper`
                              }
                              className={cn(
                                'cell-input editor-select',
                                issues?.prorate && ERROR_CLASS,
                              )}
                            >
                              <option value="yes">Ya — ikut faktor sales</option>
                              <option value="no">Tidak — target master tetap</option>
                            </select>
                            {issues?.prorate ? (
                              <p id={`${ids.prorate}-err`} className="cell-error">
                                Prorata hanya untuk nominal/jumlah.
                              </p>
                            ) : (
                              <p id={`${ids.prorate}-helper`} className="field-helper">
                                {kpi.kind === 'percent' || kpi.kind === 'decimal'
                                  ? 'Persen/desimal selalu memakai target master.'
                                  : 'Target dikali faktor target sales.'}
                              </p>
                            )}
                          </div>

                          <div className="editor-field">
                            <label htmlFor={ids.gateMin} className="field-label">
                              Batas gate (% capaian)
                            </label>
                            <Input
                              id={ids.gateMin}
                              value={kpi.gateMinPct}
                              disabled={kpi.gate === 'none'}
                              onChange={(event) =>
                                onUpdateKpi(
                                  kpi.id,
                                  'gateMinPct',
                                  sanitizeDecimalInput(event.target.value),
                                )
                              }
                              inputMode="decimal"
                              autoComplete="off"
                              placeholder={kpi.gate === 'none' ? '—' : '70'}
                              aria-label={`Batas gate ${label}`}
                              aria-invalid={issues?.gateMin ? true : undefined}
                              aria-describedby={
                                issues?.gateMin ? `${ids.gateMin}-err` : undefined
                              }
                              className={cn(
                                'cell-input tnum',
                                issues?.gateMin && ERROR_CLASS,
                              )}
                            />
                            {issues?.gateMin ? (
                              <p id={`${ids.gateMin}-err`} className="cell-error">
                                Batas gate harus 1–100%.
                              </p>
                            ) : null}
                          </div>
                        </div>
                      </article>
                    )
                  })}
                </div>

                <div className="kpi-editor-foot">
                  <span>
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
                  </span>
                  <strong className="tnum">{formatNumberId(weight.totalWeight)}%</strong>
                </div>
              </>
            )}
          </section>
        </div>

        <aside className="master-side">
          <SchemeNote payout={master.payout} roleWeights={master.roleWeights} />
          <div className="card flow-note">
            <p className="flow-note__text">
              {validation.valid ? (
                <>
                  <strong>{salesCount} sales</strong> memakai master ini. Master sudah valid;
                  lanjut isi realisasi tiap sales.
                </>
              ) : (
                <>
                  <strong>Master belum valid.</strong> Periode, bonus, kebijakan payout,
                  tipe/arah/gate, bobot 100%, dan target harus memenuhi aturan sebelum hasil bisa
                  difinalkan.
                </>
              )}
            </p>
          </div>
        </aside>
      </div>
    </section>
  )
}
