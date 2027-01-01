import { AlertCircle, ArrowLeft, ArrowRight } from 'lucide-react'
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
  ROLE_LABELS,
  buildManagerRollups,
  formatNumberId,
  formatPercent,
  formatRupiah,
  formatWeightDelta,
  getDirectParent,
  normalizePayoutPolicy,
  normalizeRoleWeights,
  type SalesPerson,
  type SheetComputation,
  type WorkspaceComputation,
  type WorkspaceMaster,
  type WorkspaceValidation,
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
  validation: WorkspaceValidation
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
  validation,
  summaryText,
  onSelect,
  onGoSales,
  onGoMaster,
}: KpiStepProps) {
  const weight = validation.master.weight
  const masterValid = validation.master.valid
  const teamFinal = validation.valid
  const payout = normalizePayoutPolicy(master.payout)
  const roleWeights = normalizeRoleWeights(master.roleWeights)
  const managerRollups = buildManagerRollups(
    { version: 5, master, sales, periodStatus: 'draft', auditLog: [], lockSnapshot: null },
    computedMap,
    validation,
  )
  const unassignedCount = sales.filter(
    (person) => validation.sales.persons[person.id]?.managerIssue,
  ).length
  const selectedParent = selected ? getDirectParent(selected, sales) : null
  const selectedRules = selected ? validation.sales.persons[selected.id] ?? null : null
  const selectedFinal = Boolean(selected && activeComputed && masterValid && selectedRules?.valid)
  const selectedName = selected?.name.trim() || 'Sales tanpa nama'
  const invalidSalesCount = sales.filter(
    (person) => !validation.sales.persons[person.id]?.valid,
  ).length
  const finalIssueParts: string[] = []
  if (!masterValid) {
    finalIssueParts.push(
      `Master: ${validation.master.issues.length} aturan belum terpenuhi`,
    )
  }
  if (sales.length === 0) finalIssueParts.push('belum ada sales')
  else if (invalidSalesCount > 0) {
    finalIssueParts.push(`${invalidSalesCount} dari ${sales.length} sales belum lengkap/valid`)
  }
  const selectedReasons: string[] = []
  if (!masterValid) {
    selectedReasons.push(
      !weight.weightValid
        ? `Bobot master harus 100% (selisih ${formatWeightDelta(weight.weightDelta)}).`
        : `Master belum valid (${validation.master.issues.length} aturan perlu diperbaiki).`,
    )
  }
  if (activeComputed && activeComputed.dataComplete && masterValid) {
    selectedReasons.push(...activeComputed.punishmentReasons)
  }
  if (selectedRules) {
    if (selectedRules.nameIssue === 'missing') selectedReasons.push('Nama sales wajib diisi.')
    else if (selectedRules.nameIssue === 'duplicate') {
      selectedReasons.push('Nama sales ganda; gunakan nama unik.')
    }
    if (selectedRules.codeIssue === 'missing') selectedReasons.push('Kode sales wajib diisi.')
    else if (selectedRules.codeIssue === 'duplicate') {
      selectedReasons.push('Kode sales ganda; gunakan kode unik.')
    }
    if (!selectedRules.factorValid) {
      selectedReasons.push('Faktor target sales harus 0,01–2.')
    }
    if (selectedRules.roleIssue) {
      selectedReasons.push('Peran sales harus Manager, SPV, atau Staff.')
    }
    if (selectedRules.managerIssue === 'missing') {
      selectedReasons.push('Atasan langsung belum diatur (Manager → SPV → Staff).')
    } else if (selectedRules.managerIssue === 'invalid') {
      selectedReasons.push('Atasan langsung tidak sesuai hierarki Manager → SPV → Staff.')
    }
    if (selectedRules.missingKpiIds.length > 0) {
      selectedReasons.push(`${selectedRules.missingKpiIds.length} realisasi belum diisi.`)
    }
    if (selectedRules.invalidKpiIds.length > 0) {
      selectedReasons.push(`${selectedRules.invalidKpiIds.length} realisasi tidak valid.`)
    }
  }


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
          <span className="team-stat__label">
            Rata-rata tertimbang peran ({workspaceComputed.finalSalesCount} final)
          </span>
          {workspaceComputed.finalSalesCount > 0 ? (
            <strong className="team-stat__value tnum">
              {formatPercent(workspaceComputed.weightedAverageScore, 1)}
            </strong>
          ) : (
            <strong className="team-stat__value team-stat__value--small team-stat__value--pending">
              Belum final
            </strong>
          )}
        </div>
        <div className="team-stat">
          <span className="team-stat__label">Total insentif final</span>
          {workspaceComputed.finalSalesCount > 0 ? (
            <strong className="team-stat__value tnum">
              {formatRupiah(workspaceComputed.finalTotalBonus)}
            </strong>
          ) : (
            <strong className="team-stat__value team-stat__value--small team-stat__value--pending">
              Belum final
            </strong>
          )}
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

      {!teamFinal ? (
        <div className="notice-banner notice-banner--error" role="status">
          <AlertCircle className="size-4 shrink-0" aria-hidden="true" />
          <div className="notice-banner__body">
            <p>
              <strong>Hasil tim belum final.</strong> {finalIssueParts.join('. ')}. Selesaikan
              aturan agar skor dan insentif bisa difinalkan.
            </p>
          </div>
          {!masterValid ? (
            <button type="button" onClick={onGoMaster} className="notice-link">
              Perbaiki master
            </button>
          ) : null}
          {!validation.sales.valid ? (
            <button type="button" onClick={onGoSales} className="notice-link">
              Lengkapi data sales
            </button>
          ) : null}
        </div>
      ) : null}

      <section className="manager-rollups" aria-labelledby="manager-rollups-heading">
        <div className="manager-rollups-head">
          <div>
            <h3 id="manager-rollups-heading" className="card-title">
              Rekap per Manager
            </h3>
            <p className="card-sub">
              Skor tim berbobot level: Manager {formatNumberId(roleWeights.manager)}% &gt; SPV{' '}
              {formatNumberId(roleWeights.spv)}% &gt; Staff {formatNumberId(roleWeights.staff)}%.
              Total insentif adalah jumlah final subtree.
            </p>
          </div>
          {unassignedCount > 0 ? (
            <span className="manager-rollups-note tnum">{unassignedCount} belum diatur</span>
          ) : null}
        </div>
        {managerRollups.length === 0 ? (
          <p className="manager-rollups-empty">
            Belum ada Manager. Tetapkan peran Manager pada salah satu sales untuk membuat rekap tim.
          </p>
        ) : (
          <div className="manager-rollup-grid">
            {managerRollups.map((rollup) => (
              <article key={rollup.managerId} className="manager-rollup-card">
                <div className="manager-rollup-top">
                  <div className="min-w-0">
                    <h4 className="manager-rollup-name">
                      {rollup.managerName}
                      {rollup.managerCode ? (
                        <span className="manager-rollup-code tnum"> {rollup.managerCode}</span>
                      ) : null}
                    </h4>
                    <p className="manager-rollup-sub tnum">
                      {rollup.directSpvCount} SPV · {rollup.directStaffCount} Staff langsung ·{' '}
                      {rollup.descendantCount} bawahan
                    </p>
                  </div>
                  <button
                    type="button"
                    className="notice-link"
                    onClick={() => onSelect(rollup.managerId)}
                    aria-label={`Lihat ${rollup.managerName}`}
                  >
                    Lihat
                  </button>
                </div>
                <div className="manager-rollup-score">
                  <span className="manager-rollup-score__label">Skor tim tertimbang</span>
                  <strong className="tnum">
                    {rollup.weightedScore === null
                      ? 'Belum final'
                      : `${formatPercent(rollup.weightedScore, 1)}`}
                  </strong>
                </div>
                <dl className="manager-rollup-levels">
                  {(['manager', 'spv', 'staff'] as const).map((role) => (
                    <div key={role} className="manager-rollup-level">
                      <dt>
                        {ROLE_LABELS[role]} · {formatNumberId(roleWeights[role])}%
                      </dt>
                      <dd className="tnum">
                        {rollup.levelAverages[role].average === null
                          ? '—'
                          : formatPercent(rollup.levelAverages[role].average!, 1)}{' '}
                        ({rollup.levelAverages[role].count})
                      </dd>
                    </div>
                  ))}
                </dl>
                <p className="manager-rollup-foot tnum">
                  {rollup.finalCount} final · Total insentif {formatRupiah(rollup.totalBonus)}
                  {rollup.gatedCount > 0 ? ` · ${rollup.gatedCount} gated` : ''}
                </p>
              </article>
            ))}
          </div>
        )}
      </section>

      <div className="work-split">
        <PeopleList
          title="Pilih sales"
          sales={sales}
          computedMap={computedMap}
          selectedId={selected?.id ?? null}
          onSelect={onSelect}
          personValidation={validation.sales.persons}
          masterValid={masterValid}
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
              personCode={selected.code}
              roleLabel={ROLE_LABELS[selected.role]}
              parentName={selectedParent?.name}
              targetFactor={selected.targetFactor}
              computed={activeComputed}
              summaryText={summaryText}
              isFinal={selectedFinal}
              reasons={selectedReasons}
            />

            <section className="card breakdown-card" aria-label={`Rincian KPI ${selectedName}`}>
              <div className="card-head">
                <div>
                  <h3 className="card-title">Rincian KPI {selectedName}</h3>
                  <p className="card-sub">
                    Capaian per indikator dari master data; ubah realisasi di langkah 2.
                  </p>
                </div>
                {!masterValid ? (
                  <Button type="button" variant="outline" onClick={onGoMaster} className="ghost-btn">
                    Perbaiki master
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
                          : row.rawPct >= payout.bonusThresholdPct
                            ? 'bar-fill--warn'
                            : 'bar-fill--low'
                      const barWidth = Math.min(Math.max(row.rawPct, 0), 100)
                      const actualBlank = row.actualMissing || row.actualInvalid
                      return (
                        <TableRow key={kpi.id} className="ledger-row">
                          <TableCell className="cell-name" data-label="Indikator">
                            <span className="cell-static cell-static--name">
                              {kpi.name.trim() || '—'}
                            </span>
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
                            {row.actualMissing ? (
                              <span className="ach-missing">Belum diisi</span>
                            ) : row.actualInvalid ? (
                              <span className="ach-missing">Tidak valid</span>
                            ) : (
                              <span className="cell-static tnum">{formatNumberId(row.actual)}</span>
                            )}
                          </TableCell>
                          <TableCell className="cell-ach" data-label="Capaian">
                            {actualBlank ? (
                              <span className="ach-missing">—</span>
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
                        {formatNumberId(activeComputed.totalWeight)}%
                      </TableCell>
                      <TableCell colSpan={2} />
                      <TableCell className="cell-ach" />
                      <TableCell className="cell-score foot-total tnum">
                        {activeComputed.dataComplete
                          ? formatNumberId(activeComputed.finalScore, 2)
                          : '—'}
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
