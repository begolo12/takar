import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import {
  Check,
  CircleAlert,
  ClipboardList,
  CloudCheck,
  Lock,
  LockOpen,
  CloudOff,
  CloudUpload,
  Printer,
  RotateCcw,
} from 'lucide-react'
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog'
import { Button } from '@/components/ui/button'
import { KpiStep } from '@/components/kpi/KpiStep'
import { MasterStep } from '@/components/kpi/MasterStep'
import { PrintSheet } from '@/components/kpi/PrintSheet'
import { SalesStep } from '@/components/kpi/SalesStep'
import { SummaryDialog } from '@/components/kpi/SummaryDialog'
import { TallyMark } from '@/components/kpi/BrandMark'
import { buildSummaryNarrative } from '@/lib/summary'
import {
  SYNC_DEBOUNCE_MS,
  createSheetId,
  fetchCloudSheet,
  readSheetIdFromLocation,
  saveCloudSheet,
} from '@/lib/cloud'
import { cn } from '@/lib/utils'
import {
  LEGACY_STORAGE_KEYS,
  MAX_KPIS,
  MAX_SALES,
  PERIOD_STATUS_LABELS,
  ROLE_LABELS,
  STORAGE_KEY,
  computeKpis,
  computeWorkspace,
  createDefaultWorkspace,
  createKpiId,
  createSalesId,
  createUniqueKpiName,
  createUniqueSalesCode,
  createUniqueSalesName,
  finalizePeriod,
  formatRupiah,
  getDirectParent,
  lockPeriod,
  markEditedAfterFinal,
  parseStoredWorkspace,
  unlockPeriod,
  validateWorkspace,
  type KpiKind,
  type PayoutPolicy,
  type RoleWeights,
  type SalesPerson,
  type SalesRole,
  type Workspace,
} from '@/lib/kpi'

type Step = 'master' | 'sales' | 'hasil'

type DeletedEntry = {
  kind: 'kpi' | 'sales'
  label: string
  previous: Workspace
  previousSelectedId: string | null
}

type SyncState = 'local' | 'loading' | 'pending' | 'synced' | 'offline'

const STEPS: Array<{ id: Step; label: string; short: string }> = [
  { id: 'master', label: 'Master Data', short: 'Master' },
  { id: 'sales', label: 'Isi Sales', short: 'Sales' },
  { id: 'hasil', label: 'KPI & Insentif', short: 'KPI' },
]

const UNDO_TIMEOUT_MS = 7000

function readInitialWorkspace(): Workspace {
  try {
    const current = window.localStorage.getItem(STORAGE_KEY)
    if (current) return parseStoredWorkspace(current)
    for (const key of LEGACY_STORAGE_KEYS) {
      const legacy = window.localStorage.getItem(key)
      if (legacy) return parseStoredWorkspace(legacy)
    }
    return createDefaultWorkspace()
  } catch {
    return createDefaultWorkspace()
  }
}

export default function App() {
  const [initialLinkId] = useState(() => readSheetIdFromLocation(window.location.search))
  const [workspace, setWorkspace] = useState<Workspace>(readInitialWorkspace)
  const [step, setStep] = useState<Step>('master')
  const [selectedId, setSelectedId] = useState<string | null>(
    () => readInitialWorkspace().sales[0]?.id ?? null,
  )
  const [sheetId, setSheetId] = useState<string | null>(initialLinkId)
  const [syncState, setSyncState] = useState<SyncState>(initialLinkId ? 'loading' : 'local')
  const [storageOk, setStorageOk] = useState(true)
  const [resetOpen, setResetOpen] = useState(false)
  const [summaryOpen, setSummaryOpen] = useState(false)
  const [summaryKey, setSummaryKey] = useState(0)
  const [deleted, setDeleted] = useState<DeletedEntry | null>(null)
  const [lastAddedKpiId, setLastAddedKpiId] = useState<string | null>(null)
  const [lastAddedSalesId, setLastAddedSalesId] = useState<string | null>(null)
  const undoTimerRef = useRef<number | null>(null)
  const sheetIdRef = useRef<string | null>(initialLinkId)
  const syncTimerRef = useRef<number | null>(null)
  const syncSeqRef = useRef(0)

  const workspaceComputed = useMemo(() => computeWorkspace(workspace), [workspace])
  const validation = useMemo(() => validateWorkspace(workspace), [workspace])
  const computedMap = useMemo(
    () => new Map(workspaceComputed.persons.map((item) => [item.salesId, item.computed])),
    [workspaceComputed],
  )
  const activeSales: SalesPerson | null =
    workspace.sales.find((person) => person.id === selectedId) ?? workspace.sales[0] ?? null
  const activeComputed = activeSales ? computedMap.get(activeSales.id) ?? null : null
  const activeRules = activeSales ? validation.sales.persons[activeSales.id] ?? null : null
  const activeFinal = Boolean(
    activeSales && activeComputed && validation.master.valid && activeRules?.valid,
  )
  const printDisabled = activeSales ? !activeFinal : !validation.master.valid
  const printDisabledReason = printDisabled
    ? activeSales
      ? 'Lengkapi aturan master dan data sales sebelum mencetak.'
      : 'Perbaiki aturan master sebelum mencetak.'
    : undefined
  const kpiNames = useMemo(() => workspace.master.kpis.map((kpi) => kpi.name), [workspace.master.kpis])
  const summaryText = useMemo(
    () =>
      activeComputed
        ? buildSummaryNarrative(
            {
              personName: activeSales?.name ?? '',
              period: workspace.master.period,
              kpiNames,
              personCode: activeSales?.code ?? '',
              targetFactor: activeSales?.targetFactor ?? '1',
              roleLabel: activeSales ? ROLE_LABELS[activeSales.role] : undefined,
              parentName: activeSales
                ? getDirectParent(activeSales, workspace.sales)?.name
                : undefined,
            },
            activeComputed,
          )
        : '',
    [activeComputed, activeSales, workspace.master.period, workspace.sales, kpiNames],
  )
  const emptyComputed = useMemo(() => computeKpis(workspace.master, []), [workspace.master])
  const shareUrl = sheetId
    ? `${window.location.origin}${window.location.pathname}?s=${sheetId}`
    : null

  useEffect(() => {
    return () => {
      if (undoTimerRef.current !== null) window.clearTimeout(undoTimerRef.current)
      if (syncTimerRef.current !== null) window.clearTimeout(syncTimerRef.current)
    }
  }, [])

  useEffect(() => {
    if (!initialLinkId) return
    let cancelled = false
    fetchCloudSheet(initialLinkId).then((result) => {
      if (cancelled) return
      if (result.status === 'ok') {
        setWorkspace(result.data.workspace)
        setSelectedId(result.data.workspace.sales[0]?.id ?? null)
        try {
          window.localStorage.setItem(STORAGE_KEY, JSON.stringify(result.data.workspace))
          setStorageOk(true)
        } catch {
          setStorageOk(false)
        }
        setSyncState('synced')
      } else if (result.status === 'not_found') {
        setSyncState('local')
      } else {
        setSyncState('offline')
      }
    })
    return () => {
      cancelled = true
    }
  }, [initialLinkId])

  const clearUndoTimer = () => {
    if (undoTimerRef.current !== null) {
      window.clearTimeout(undoTimerRef.current)
      undoTimerRef.current = null
    }
  }

  const persistLocal = (next: Workspace) => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next))
      setStorageOk(true)
    } catch {
      setStorageOk(false)
    }
  }

  const periodLocked = workspace.periodStatus === 'locked'

  const applyWorkspace = (next: Workspace) => {
    // Periode terkunci menolak semua perubahan data (transisi status & reset tetap lewat).
    if (workspace.periodStatus === 'locked' && next.periodStatus === 'locked') return
    // Mengubah data pada periode Final mengembalikan status ke Draft dan tercatat di log.
    const applied =
      workspace.periodStatus === 'final' && next.periodStatus === 'final'
        ? markEditedAfterFinal(next)
        : next
    setWorkspace(applied)
    persistLocal(applied)

    let targetId = sheetIdRef.current
    if (!targetId) {
      targetId = createSheetId()
      sheetIdRef.current = targetId
      setSheetId(targetId)
      try {
        const url = new URL(window.location.href)
        url.searchParams.set('s', targetId)
        window.history.replaceState(null, '', url.toString())
      } catch {
        // URL tidak dapat diubah (mis. lingkungan uji); simpan tetap jalan tanpa tautan.
      }
    }

    const cloudId = targetId
    if (syncTimerRef.current !== null) window.clearTimeout(syncTimerRef.current)
    const seq = ++syncSeqRef.current
    setSyncState('pending')
    syncTimerRef.current = window.setTimeout(() => {
      syncTimerRef.current = null
      saveCloudSheet(cloudId, applied)
        .then((result) => {
          if (seq !== syncSeqRef.current) return
          setSyncState(result.ok ? 'synced' : 'offline')
        })
        .catch(() => {
          if (seq === syncSeqRef.current) setSyncState('offline')
        })
    }, SYNC_DEBOUNCE_MS)
  }

  const goToStep = (next: Step) => {
    setStep(next)
    window.scrollTo({ top: 0, behavior: 'auto' })
  }

  const handleFinalizePeriod = () => {
    if (!validation.valid || workspace.periodStatus !== 'draft') return
    applyWorkspace(finalizePeriod(workspace))
  }

  const handleLockPeriod = () => {
    if (workspace.periodStatus !== 'final') return
    applyWorkspace(lockPeriod(workspace))
  }

  const handleUnlockPeriod = () => {
    if (workspace.periodStatus !== 'locked') return
    applyWorkspace(unlockPeriod(workspace))
  }

  const lockDateLabel = (() => {
    const at = workspace.lockSnapshot?.at
    if (!at) return null
    const date = new Date(at)
    return Number.isNaN(date.getTime()) ? at : date.toLocaleDateString('id-ID')
  })()

  const updateMasterSetting = (field: 'period' | 'capMax' | 'baseBonus', value: string) => {
    applyWorkspace({
      ...workspace,
      master: { ...workspace.master, [field]: value },
    })
  }

  const updatePayoutSetting = (field: keyof PayoutPolicy, value: string) => {
    applyWorkspace({
      ...workspace,
      master: {
        ...workspace.master,
        payout: { ...workspace.master.payout, [field]: value },
      },
    })
  }

  const updateRoleWeight = (field: keyof RoleWeights, value: string) => {
    applyWorkspace({
      ...workspace,
      master: {
        ...workspace.master,
        roleWeights: { ...workspace.master.roleWeights, [field]: value },
      },
    })
  }

  const updateMasterKpi = (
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
  ) => {
    applyWorkspace({
      ...workspace,
      master: {
        ...workspace.master,
        kpis: workspace.master.kpis.map((kpi) => {
          if (kpi.id !== id) return kpi
          if (field === 'prorate') return { ...kpi, prorate: value === true }
          if (field === 'kind') {
            const kind = value as KpiKind
            return {
              ...kpi,
              kind,
              prorate: kind === 'percent' || kind === 'decimal' ? false : kpi.prorate,
            }
          }
          return { ...kpi, [field]: value as string }
        }),
      },
    })
  }

  const clearLastAddedKpiId = useCallback(() => setLastAddedKpiId(null), [])
  const clearLastAddedSalesId = useCallback(() => setLastAddedSalesId(null), [])

  const handleAddKpi = () => {
    if (workspace.master.kpis.length >= MAX_KPIS) return
    const id = createKpiId()
    const name = createUniqueKpiName(workspace.master.kpis)
    setLastAddedKpiId(id)
    applyWorkspace({
      ...workspace,
      master: {
        ...workspace.master,
        kpis: [
          ...workspace.master.kpis,
          {
            id,
            name,
            unit: 'Unit',
            kind: 'decimal',
            direction: 'higher',
            gate: 'none',
            gateMinPct: '',
            weight: '0',
            target: '10',
            prorate: false,
          },
        ],
      },
    })
  }

  const handleDeleteKpi = (id: string) => {
    const kpi = workspace.master.kpis.find((item) => item.id === id)
    if (!kpi) return
    const previous = workspace
    const nextSales = workspace.sales.map((person) => {
      const actuals = { ...person.actuals }
      delete actuals[id]
      return { ...person, actuals }
    })
    applyWorkspace({
      ...workspace,
      master: {
        ...workspace.master,
        kpis: workspace.master.kpis.filter((item) => item.id !== id),
      },
      sales: nextSales,
    })
    setLastAddedKpiId(null)
    setDeleted({
      kind: 'kpi',
      label: kpi.name.trim() || 'Indikator',
      previous,
      previousSelectedId: activeSales?.id ?? null,
    })
    clearUndoTimer()
    undoTimerRef.current = window.setTimeout(() => {
      setDeleted(null)
      undoTimerRef.current = null
    }, UNDO_TIMEOUT_MS)
  }

  const handleAddSales = () => {
    if (workspace.sales.length >= MAX_SALES) return
    const id = createSalesId()
    const name = createUniqueSalesName(workspace.sales)
    const code = createUniqueSalesCode(workspace.sales, 'staff')
    setLastAddedSalesId(id)
    setSelectedId(id)
    applyWorkspace({
      ...workspace,
      sales: [
        ...workspace.sales,
        { id, name, code, role: 'staff', parentId: '', targetFactor: '1', actuals: {} },
      ],
    })
  }

  const handleDeleteSales = (id: string) => {
    const index = workspace.sales.findIndex((person) => person.id === id)
    if (index === -1) return
    const person = workspace.sales[index]
    const previous = workspace
    const remaining = workspace.sales.filter((item) => item.id !== id)
    const nextSelected = remaining[Math.min(index, remaining.length - 1)]?.id ?? null
    applyWorkspace({ ...workspace, sales: remaining })
    setSelectedId(nextSelected)
    setLastAddedSalesId(null)
    setDeleted({
      kind: 'sales',
      label: person.name.trim() || 'Sales',
      previous,
      previousSelectedId: activeSales?.id ?? null,
    })
    clearUndoTimer()
    undoTimerRef.current = window.setTimeout(() => {
      setDeleted(null)
      undoTimerRef.current = null
    }, UNDO_TIMEOUT_MS)
  }

  const handleUpdateSalesProfile = (
    id: string,
    field: 'name' | 'code' | 'role' | 'parentId' | 'targetFactor',
    value: string,
  ) => {
    applyWorkspace({
      ...workspace,
      sales: workspace.sales.map((person) => {
        if (person.id !== id) return person
        if (field !== 'role') return { ...person, [field]: value }
        const role = value as SalesRole
        const requiredParentRole: SalesRole | null =
          role === 'manager' ? null : role === 'spv' ? 'manager' : 'spv'
        const currentParent = workspace.sales.find((item) => item.id === person.parentId)
        const parentId =
          requiredParentRole && currentParent?.role === requiredParentRole
            ? person.parentId
            : ''
        return { ...person, role, parentId }
      }),
    })
  }

  const handleUpdateActual = (salesId: string, kpiId: string, value: string) => {
    applyWorkspace({
      ...workspace,
      sales: workspace.sales.map((person) =>
        person.id === salesId
          ? { ...person, actuals: { ...person.actuals, [kpiId]: value } }
          : person,
      ),
    })
  }

  const handleUndo = () => {
    if (!deleted) return
    applyWorkspace(deleted.previous)
    setSelectedId(deleted.previousSelectedId)
    setDeleted(null)
    clearUndoTimer()
  }

  const handleReset = () => {
    const fresh = createDefaultWorkspace()
    applyWorkspace(fresh)
    setSelectedId(fresh.sales[0]?.id ?? null)
    setDeleted(null)
    setLastAddedKpiId(null)
    setLastAddedSalesId(null)
    setResetOpen(false)
    setStep('master')
    clearUndoTimer()
  }

  const handlePrint = () => {
    if (printDisabled) return
    window.print()
  }

  const openSummary = () => {
    if (!activeComputed || !activeFinal) return
    setSummaryKey((key) => key + 1)
    setSummaryOpen(true)
  }

  const syncLabel = !storageOk
    ? 'Tidak tersimpan otomatis'
    : syncState === 'loading'
      ? 'Memuat dari cloud…'
      : syncState === 'pending'
        ? 'Menyinkronkan…'
        : syncState === 'synced'
          ? 'Tersimpan di cloud'
          : 'Tersimpan di perangkat'
  const syncTitle =
    syncState === 'synced'
      ? 'Tersimpan di Neon Postgres (Singapura) dan browser ini.'
      : syncState === 'pending' || syncState === 'loading'
        ? 'Menyinkronkan ke cloud…'
        : syncState === 'offline'
          ? 'Cloud tidak tersedia — perubahan tetap tersimpan di browser ini.'
          : 'Tersimpan di browser ini; cloud aktif setelah perubahan pertama.'

  const stepCount: Record<Step, number> = {
    master: workspace.master.kpis.length,
    sales: workspace.sales.length,
    hasil: workspace.sales.length,
  }

  return (
    <>
      <div className="app-shell">
        <a href="#konten" className="skip-link">
          Lewati ke konten utama
        </a>

        <header className="topbar no-print">
          <div className="topbar-inner">
            <div className="topbar-brand">
              <span className="brand-mark" aria-hidden="true">
                <TallyMark className="size-5" />
              </span>
              <div className="min-w-0">
                <h1 className="brand-name">
                  <span className="brand-name__line">KPI Sales</span>{' '}
                  <span className="brand-name__line">Calculator</span>
                </h1>
              </div>
            </div>

            <nav className="stepper" aria-label="Langkah pengerjaan">
              {STEPS.map((item, index) => {
                const active = step === item.id
                return (
                  <button
                    key={item.id}
                    type="button"
                    aria-current={active ? 'step' : undefined}
                    className={cn('step-tab', active && 'step-tab--active')}
                    onClick={() => goToStep(item.id)}
                  >
                    <span className="step-num tnum" aria-hidden="true">
                      {index + 1}
                    </span>
                    <span className="step-tab__label">{item.label}</span>
                    <span className="step-tab__short">{item.short}</span>
                    <span className="step-tab__count tnum" aria-hidden="true">
                      {stepCount[item.id]}
                    </span>
                  </button>
                )
              })}
            </nav>

            <div className="topbar-actions">
              <span
                className="save-indicator"
                aria-live="polite"
                title={syncTitle}
                data-sync-state={syncState}
              >
                {!storageOk ? (
                  <CircleAlert className="size-3.5 text-brick" aria-hidden="true" />
                ) : syncState === 'synced' ? (
                  <CloudCheck className="size-3.5 text-forest" strokeWidth={2.2} aria-hidden="true" />
                ) : syncState === 'pending' || syncState === 'loading' ? (
                  <CloudUpload className="size-3.5 text-ink-mute" aria-hidden="true" />
                ) : syncState === 'offline' ? (
                  <CloudOff className="size-3.5 text-brick" aria-hidden="true" />
                ) : (
                  <Check className="size-3.5 text-forest" strokeWidth={2.4} aria-hidden="true" />
                )}
                {syncLabel}
              </span>

              <Button
                type="button"
                variant="ghost"
                onClick={() => setResetOpen(true)}
                aria-label="Reset ke template standar"
                title="Reset ke template standar"
                className="top-btn top-btn--ghost"
              >
                <RotateCcw className="size-4" aria-hidden="true" />
                <span className="top-btn__label">Reset</span>
              </Button>

              <Button
                type="button"
                variant="ghost"
                onClick={openSummary}
                disabled={!activeComputed || !activeFinal}
                aria-label="Buka ringkasan evaluasi"
                title={
                  !activeComputed
                    ? 'Tambah sales dulu untuk membuka ringkasan'
                    : !activeFinal
                      ? 'Lengkapi aturan master dan data sales sebelum membuka ringkasan final'
                      : undefined
                }
                className="top-btn top-btn--ghost"
              >
                <ClipboardList className="size-4" aria-hidden="true" />
                <span className="top-btn__label">Ringkasan</span>
              </Button>

              <Button
                type="button"
                onClick={handlePrint}
                disabled={printDisabled}
                aria-label="Cetak / PDF"
                title={printDisabledReason}
                className="top-btn top-btn--primary"
              >
                <Printer className="size-4" aria-hidden="true" />
                <span>Cetak / PDF</span>
              </Button>
            </div>
          </div>
        </header>

        <main id="konten" className="page-main">
          <div className="shell">
            <section
              className={cn(
                'period-status-bar',
                workspace.periodStatus === 'locked' && 'period-status-bar--locked',
                workspace.periodStatus === 'final' && 'period-status-bar--final',
              )}
              aria-label="Status periode"
            >
              <div className="period-status-bar__body">
                <span
                  className={cn(
                    'period-status-chip',
                    `period-status-chip--${workspace.periodStatus}`,
                  )}
                >
                  {workspace.periodStatus === 'locked' ? (
                    <Lock className="size-3.5" aria-hidden="true" />
                  ) : (
                    <Check className="size-3.5" aria-hidden="true" />
                  )}
                  {PERIOD_STATUS_LABELS[workspace.periodStatus]}
                </span>
                <p className="period-status-bar__text">
                  {workspace.periodStatus === 'draft'
                    ? 'Periode masih Draft. Finalkan bila seluruh master dan sales valid; perubahan setelah Final otomatis kembali ke Draft.'
                    : workspace.periodStatus === 'final'
                      ? 'Periode Final. Perubahan data mengembalikan status ke Draft dan tercatat di log. Kunci periode untuk membekukannya.'
                      : `Periode Terkunci${lockDateLabel ? ` (${lockDateLabel})` : ''} — input Master Data dan Isi Sales nonaktif.${
                          workspace.lockSnapshot
                            ? ` Snapshot: ${workspace.lockSnapshot.finalSalesCount} sales final, total insentif ${formatRupiah(workspace.lockSnapshot.finalTotalBonus)}.`
                            : ''
                        }`}
                </p>
              </div>
              <div className="period-status-bar__actions">
                {workspace.periodStatus === 'draft' ? (
                  <Button
                    type="button"
                    variant="outline"
                    onClick={handleFinalizePeriod}
                    disabled={!validation.valid}
                    className="ghost-btn"
                    aria-label="Finalkan periode"
                    title={validation.valid ? undefined : 'Seluruh master dan sales harus valid untuk Final'}
                  >
                    <Check className="size-4" aria-hidden="true" />
                    Finalkan periode
                  </Button>
                ) : null}
                {workspace.periodStatus === 'final' ? (
                  <Button
                    type="button"
                    variant="outline"
                    onClick={handleLockPeriod}
                    className="ghost-btn"
                    aria-label="Kunci periode"
                  >
                    <Lock className="size-4" aria-hidden="true" />
                    Kunci periode
                  </Button>
                ) : null}
                {workspace.periodStatus === 'locked' ? (
                  <Button
                    type="button"
                    variant="outline"
                    onClick={handleUnlockPeriod}
                    className="ghost-btn"
                    aria-label="Buka kunci periode"
                  >
                    <LockOpen className="size-4" aria-hidden="true" />
                    Buka kunci
                  </Button>
                ) : null}
              </div>
            </section>

            <fieldset disabled={periodLocked} className="period-fieldset">
            {step === 'master' ? (
              <MasterStep
                master={workspace.master}
                salesCount={workspace.sales.length}
                validation={validation.master}
                lastAddedKpiId={lastAddedKpiId}
                onFocusHandled={clearLastAddedKpiId}
                onChangeSetting={updateMasterSetting}
                onChangePayout={updatePayoutSetting}
                onChangeRoleWeights={updateRoleWeight}
                onUpdateKpi={updateMasterKpi}
                onAddKpi={handleAddKpi}
                onDeleteKpi={handleDeleteKpi}
                onNext={() => goToStep('sales')}
              />
            ) : null}

            {step === 'sales' ? (
              <SalesStep
                master={workspace.master}
                sales={workspace.sales}
                selected={activeSales}
                computedMap={computedMap}
                selectedComputed={activeComputed}
                validation={validation}
                lastAddedSalesId={lastAddedSalesId}
                onFocusHandled={clearLastAddedSalesId}
                onSelect={setSelectedId}
                onAddSales={handleAddSales}
                onDeleteSales={handleDeleteSales}
                onUpdateSalesProfile={handleUpdateSalesProfile}
                onUpdateActual={handleUpdateActual}
                onGoMaster={() => goToStep('master')}
                onNext={() => goToStep('hasil')}
              />
            ) : null}
            </fieldset>

            {step === 'hasil' ? (
              <KpiStep
                master={workspace.master}
                sales={workspace.sales}
                selected={activeSales}
                workspaceComputed={workspaceComputed}
                computedMap={computedMap}
                activeComputed={activeComputed}
                validation={validation}
                summaryText={summaryText}
                onSelect={setSelectedId}
                onGoSales={() => goToStep('sales')}
                onGoMaster={() => goToStep('master')}
              />
            ) : null}
          </div>
        </main>

        <footer className="page-footer no-print">
          <div className="shell">
            <p>
              KPI Sales Calculator — kalkulator KPI &amp; insentif sales. Tersimpan di perangkat ini
              dan disinkronkan ke cloud saat tersedia.
            </p>
          </div>
        </footer>

        {deleted ? (
          <div
            role="status"
            aria-live="polite"
            aria-atomic="true"
            className="undo-toast no-print"
          >
            <span className="whitespace-nowrap">
              {deleted.kind === 'kpi' ? 'Indikator' : 'Sales'} dihapus.
            </span>
            <button type="button" onClick={handleUndo} className="undo-toast__btn">
              Urungkan
            </button>
          </div>
        ) : null}

        <AlertDialog open={resetOpen} onOpenChange={setResetOpen}>
          <AlertDialogContent className="gap-0 overflow-hidden rounded-xl border-0 bg-paper-raised p-0 text-ink shadow-[0_28px_60px_-24px_rgba(22,30,24,0.45)] ring-1 ring-ink/10">
            <div className="px-5 pb-4 pt-5 sm:px-6 sm:pt-6">
              <AlertDialogHeader className="place-items-start gap-2 text-left">
                <AlertDialogTitle className="font-display text-[24px] font-semibold leading-tight tracking-[-0.02em] text-ink">
                  Reset ke template standar?
                </AlertDialogTitle>
                <AlertDialogDescription className="text-[13px] leading-relaxed text-ink-mute">
                  Pengaturan master, indikator KPI, daftar sales, dan seluruh realisasi akan
                  dikembalikan ke contoh awal. Perubahan yang belum dicetak akan hilang.
                </AlertDialogDescription>
              </AlertDialogHeader>
            </div>
            <AlertDialogFooter className="mx-0 mb-0 flex flex-row flex-wrap justify-end gap-2 rounded-none border-t border-line bg-paper-deep/45 px-5 py-3.5 sm:px-6">
              <AlertDialogCancel className="h-10 rounded-[6px] border-line-strong bg-transparent px-4 text-[13px] font-medium text-ink hover:bg-paper">
                Batal
              </AlertDialogCancel>
              <AlertDialogAction
                onClick={handleReset}
                className="h-10 rounded-[6px] bg-brand px-4 text-[13px] font-medium text-[#fff9f0] hover:bg-brand-strong"
              >
                Ya, reset template
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>

        <SummaryDialog
          key={summaryKey}
          open={summaryOpen}
          onOpenChange={setSummaryOpen}
          personName={activeSales?.name ?? ''}
          period={workspace.master.period}
          personCode={activeSales?.code ?? ''}
          targetFactor={activeSales?.targetFactor ?? '1'}
          kpiNames={kpiNames}
          computed={activeComputed ?? emptyComputed}
          isFinal={activeFinal}
          onPrint={handlePrint}
          shareUrl={shareUrl}
        />
      </div>

      <PrintSheet
        workspace={workspace}
        selected={activeSales}
        computed={activeComputed}
      />
    </>
  )
}
