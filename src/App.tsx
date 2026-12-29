import { useEffect, useMemo, useRef, useState } from 'react'
import {
  Check,
  CircleAlert,
  ClipboardList,
  CloudCheck,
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
import { KpiTable } from '@/components/takar/KpiTable'
import { MetaStrip } from '@/components/takar/MetaStrip'
import { PortalRail } from '@/components/takar/PortalRail'
import { ResultPanel } from '@/components/takar/ResultPanel'
import { SummaryDialog } from '@/components/takar/SummaryDialog'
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
  STORAGE_KEY,
  computeSheet,
  createDefaultSheet,
  createKpiId,
  effectiveCapMax,
  formatPercent,
  parseStoredSheet,
  type KpiRow,
  type PerformanceStatus,
  type SheetState,
} from '@/lib/kpi'

type DeletedEntry = {
  row: KpiRow
  index: number
}

type SyncState = 'local' | 'loading' | 'pending' | 'synced' | 'offline'

type SchemeTier = {
  key: PerformanceStatus
  short: string
  range: string
  label: string
  detail: string
}

const SCHEME_TIERS: SchemeTier[] = [
  {
    key: 'below',
    short: 'Di bawah target',
    range: '< 85%',
    label: 'Di Bawah Target',
    detail: 'Belum memenuhi syarat insentif; estimasi bonus Rp 0.',
  },
  {
    key: 'partial',
    short: 'Memenuhi sebagian',
    range: '85% – <100%',
    label: 'Memenuhi Sebagian',
    detail: 'Insentif dihitung proporsional sesuai skor akhir.',
  },
  {
    key: 'optimal',
    short: 'Optimal',
    range: '≥ 100%',
    label: 'Optimal',
    detail: 'Insentif = target bonus × skor ÷ 100.',
  },
]

const UNDO_TIMEOUT_MS = 7000

function readInitialSheet(): SheetState {
  try {
    return parseStoredSheet(window.localStorage.getItem(STORAGE_KEY))
  } catch {
    return createDefaultSheet()
  }
}

type SchemeNotesProps = {
  status: PerformanceStatus
  finalScore: number
  capMax: number
  onOpenSummary: () => void
}

function SchemeNotes({ status, finalScore, capMax, onOpenSummary }: SchemeNotesProps) {
  const scaleMax = Math.max(120, Math.ceil(capMax / 20) * 20)
  const clampPct = (value: number) => Math.min(Math.max(value, 0), 100)
  const lowWidth = clampPct((85 / scaleMax) * 100)
  const midWidth = clampPct((15 / scaleMax) * 100)
  const highWidth = Math.max(0, 100 - lowWidth - midWidth)
  const markerPct = clampPct((finalScore / scaleMax) * 100)
  const activeTier = SCHEME_TIERS.find((tier) => tier.key === status) ?? SCHEME_TIERS[1]

  return (
    <section
      id="skema"
      className="scheme-col scheme-notes section--compact scroll-mt-6"
      aria-labelledby="scheme-heading"
      data-own
    >
      <div className="wrap">
      <div className="mb-4 flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
        <h2
          id="scheme-heading"
          className="font-display text-[24px] font-semibold leading-none tracking-[-0.025em] text-ink sm:text-[26px]"
        >
          Skema insentif &amp; ketentuan tier
        </h2>
        <p className="scheme-notes__aside text-[12px] text-ink-mute">
          Otomatis mengikuti skor akhir
        </p>
      </div>

      <div
        className="scheme-ruler"
        role="img"
        aria-label={`Posisi skor akhir ${formatPercent(finalScore, 1)} pada skala 0 hingga ${scaleMax}%: ${activeTier.label}`}
      >
        <div className="scheme-ruler__top" aria-hidden="true">
          <div className="scheme-ruler__bar">
            <span
              className="scheme-ruler__zone scheme-ruler__zone--low"
              style={{ width: `${lowWidth}%` }}
            />
            <span
              className="scheme-ruler__zone scheme-ruler__zone--mid"
              style={{ width: `${midWidth}%` }}
            />
            <span
              className="scheme-ruler__zone scheme-ruler__zone--high"
              style={{ width: `${highWidth}%` }}
            />
          </div>
          <div
            className="scheme-ruler__marker"
            style={{ left: `clamp(26px, ${markerPct}%, calc(100% - 26px))` }}
          >
            <span className="scheme-ruler__flag tnum">{formatPercent(finalScore, 1)}</span>
            <span className="scheme-ruler__stem" />
            <span className="scheme-ruler__dot" />
          </div>
        </div>
        <div className="scheme-ruler__ticks tnum" aria-hidden="true">
          <span style={{ left: 0 }}>0%</span>
          <span style={{ left: `${lowWidth}%` }}>85%</span>
          <span style={{ left: `${lowWidth + midWidth}%` }}>100%</span>
          <span style={{ right: 0 }}>{scaleMax}%</span>
        </div>
      </div>

      <dl className="scheme-grid">
        {SCHEME_TIERS.map((tier) => {
          const active = tier.key === status
          return (
            <div
              key={tier.key}
              className={cn('scheme-cell', active && 'scheme-cell--active')}
              aria-current={active ? 'true' : undefined}
            >
              <dt>
                <span className="flex flex-wrap items-center justify-between gap-x-2 gap-y-1">
                  <span className="tnum text-[12px] font-semibold leading-none text-ink-soft">
                    {tier.range}
                  </span>
                  {active ? (
                    <span className="scheme-cell__badge rounded-full bg-brand-soft px-2 py-1 text-[12px] font-semibold leading-none text-brand-strong">
                      Tier saat ini
                    </span>
                  ) : null}
                </span>
                <span className="mt-2.5 block font-display text-[19px] font-semibold leading-tight tracking-[-0.015em] text-ink">
                  {tier.label}
                </span>
              </dt>
              <dd className="mt-1.5 text-[12.5px] leading-relaxed text-ink-mute">
                {tier.detail}
              </dd>
            </div>
          )
        })}
      </dl>

      <div className="scheme-notes__foot mt-4 flex flex-wrap items-center justify-between gap-x-6 gap-y-3">
        <p className="max-w-[56ch] text-[12px] leading-relaxed text-ink-mute">
          Bobot harus tepat <strong className="font-medium text-ink-soft">100%</strong>.
          Estimasi dibulatkan ke Rupiah terdekat.
        </p>
        <Button
          type="button"
          variant="outline"
          onClick={onOpenSummary}
          className="no-print h-10 rounded-[6px] border-line-strong bg-transparent px-3.5 text-[13px] font-medium text-ink shadow-none hover:border-ink/45 hover:bg-paper-raised"
        >
          <ClipboardList className="size-4" aria-hidden="true" />
          Buka ringkasan
        </Button>
      </div>
      </div>
    </section>
  )
}

export default function App() {
  const [initialLinkId] = useState(() => readSheetIdFromLocation(window.location.search))
  const [sheet, setSheet] = useState<SheetState>(readInitialSheet)
  const [sheetId, setSheetId] = useState<string | null>(initialLinkId)
  const [syncState, setSyncState] = useState<SyncState>(initialLinkId ? 'loading' : 'local')
  const [storageOk, setStorageOk] = useState(true)
  const [resetOpen, setResetOpen] = useState(false)
  const [summaryOpen, setSummaryOpen] = useState(false)
  const [summaryKey, setSummaryKey] = useState(0)
  const [deleted, setDeleted] = useState<DeletedEntry | null>(null)
  const [lastAddedId, setLastAddedId] = useState<string | null>(null)
  const undoTimerRef = useRef<number | null>(null)
  const sheetIdRef = useRef<string | null>(initialLinkId)
  const syncTimerRef = useRef<number | null>(null)
  const syncSeqRef = useRef(0)

  const computed = useMemo(() => computeSheet(sheet), [sheet])
  const summaryText = useMemo(() => buildSummaryNarrative(sheet, computed), [sheet, computed])
  const capMax = effectiveCapMax(sheet.meta.capMax)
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
        setSheet(result.data.sheet)
        try {
          window.localStorage.setItem(STORAGE_KEY, JSON.stringify(result.data.sheet))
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

  const applySheet = (next: SheetState) => {
    setSheet(next)
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next))
      setStorageOk(true)
    } catch {
      setStorageOk(false)
    }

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
      saveCloudSheet(cloudId, next)
        .then((result) => {
          if (seq !== syncSeqRef.current) return
          setSyncState(result.ok ? 'synced' : 'offline')
        })
        .catch(() => {
          if (seq === syncSeqRef.current) setSyncState('offline')
        })
    }, SYNC_DEBOUNCE_MS)
  }

  const updateMeta = (field: keyof SheetState['meta'], value: string) => {
    applySheet({ ...sheet, meta: { ...sheet.meta, [field]: value } })
  }

  const updateKpi = (
    id: string,
    field: 'name' | 'unit' | 'weight' | 'target' | 'actual',
    value: string,
  ) => {
    applySheet({
      ...sheet,
      kpis: sheet.kpis.map((kpi) => (kpi.id === id ? { ...kpi, [field]: value } : kpi)),
    })
  }

  const handleAdd = () => {
    const id = createKpiId()
    setLastAddedId(id)
    applySheet({
      ...sheet,
      kpis: [
        ...sheet.kpis,
        { id, name: 'Indikator baru', unit: 'Unit', weight: '0', target: '10', actual: '0' },
      ],
    })
  }

  const handleDelete = (id: string) => {
    const index = sheet.kpis.findIndex((kpi) => kpi.id === id)
    if (index === -1) return
    const row = sheet.kpis[index]
    applySheet({ ...sheet, kpis: sheet.kpis.filter((kpi) => kpi.id !== id) })
    setDeleted({ row, index })
    setLastAddedId(null)
    clearUndoTimer()
    undoTimerRef.current = window.setTimeout(() => {
      setDeleted(null)
      undoTimerRef.current = null
    }, UNDO_TIMEOUT_MS)
  }

  const handleUndo = () => {
    if (!deleted) return
    const { row, index } = deleted
    const nextKpis = [...sheet.kpis]
    nextKpis.splice(Math.min(index, nextKpis.length), 0, row)
    applySheet({ ...sheet, kpis: nextKpis })
    setDeleted(null)
    clearUndoTimer()
  }

  const handleReset = () => {
    applySheet(createDefaultSheet())
    setDeleted(null)
    setLastAddedId(null)
    setResetOpen(false)
    clearUndoTimer()
  }

  const handlePrint = () => {
    window.print()
  }

  const openSummary = () => {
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
          : syncState === 'offline'
            ? 'Tersimpan di perangkat'
            : 'Tersimpan di perangkat'
  const syncTitle =
    syncState === 'synced'
      ? 'Tersimpan di Neon Postgres (Singapura) dan browser ini.'
      : syncState === 'pending' || syncState === 'loading'
        ? 'Menyinkronkan ke cloud…'
        : syncState === 'offline'
          ? 'Cloud tidak tersedia — perubahan tetap tersimpan di browser ini.'
          : 'Tersimpan di browser ini; cloud aktif setelah perubahan pertama.'

  return (
    <>
      <a href="#konten" className="skip-link">
        Lewati ke konten utama
      </a>

      <PortalRail onAdd={handleAdd} onPrint={handlePrint} />

      <header className="topbar no-print border-b border-ink/80">
          <div className="shell wrap flex items-center justify-between gap-3 py-3.5 md:py-4">
            <h1 className="m-0 min-w-0 font-display text-[28px] font-semibold leading-none tracking-[-0.03em] text-ink sm:text-[30px]">
              Takar
              <span className="hidden text-ink-mute/85 sm:inline">
                {' '}— Hitung skor KPI &amp; insentif sales
              </span>
            </h1>

            <div className="flex shrink-0 items-center gap-1 sm:gap-2">
              <span
                className="save-indicator mr-1.5 hidden items-center gap-1.5 text-[12px] text-ink-mute xl:flex"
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
                className="h-10 rounded-[6px] px-2.5 text-[13px] font-medium text-ink-soft hover:bg-paper-deep hover:text-ink sm:px-3"
              >
                <RotateCcw className="btn-icon size-4" aria-hidden="true" />
                <span className="hidden sm:inline">Reset template</span>
              </Button>

              <Button
                type="button"
                variant="ghost"
                onClick={openSummary}
                aria-label="Buka ringkasan evaluasi"
                className="h-10 rounded-[6px] px-2.5 text-[13px] font-medium text-ink-soft hover:bg-paper-deep hover:text-ink sm:px-3"
              >
                <ClipboardList className="btn-icon size-4" aria-hidden="true" />
                <span className="hidden sm:inline">Ringkasan</span>
              </Button>

              <Button
                type="button"
                onClick={handlePrint}
                className="h-10 rounded-[6px] bg-brand px-3.5 text-[13px] font-medium text-[#fff9f0] shadow-none hover:bg-brand-strong sm:px-4"
              >
                <Printer className="btn-icon size-4" aria-hidden="true" />
                Cetak / PDF
              </Button>
            </div>
          </div>
        </header>

        <div className="shell">
          <div className="print-only print-header">
            <div>
              <div className="print-header__title">Takar</div>
              <div className="print-header__sub">
                Kalkulator KPI &amp; Insentif Sales · Lembar evaluasi
              </div>
            </div>
            <div className="print-header__meta">
              <div>{sheet.meta.period.trim() || '—'}</div>
              <div>{sheet.meta.salesName.trim() || 'Tanpa nama tim'}</div>
            </div>
          </div>
        </div>

        <MetaStrip meta={sheet.meta} onChange={updateMeta} />

        <main
          id="konten"
          className="shell workbench pb-14 pt-6 md:pb-16 md:pt-8"
        >
          <ResultPanel computed={computed} meta={sheet.meta} summaryText={summaryText} />
          <KpiTable
            kpis={sheet.kpis}
            computed={computed}
            capMax={capMax}
            lastAddedId={lastAddedId}
            onUpdate={updateKpi}
            onDelete={handleDelete}
            onAdd={handleAdd}
          />
          <SchemeNotes
            status={computed.status}
            finalScore={computed.finalScore}
            capMax={capMax}
            onOpenSummary={openSummary}
          />
        </main>

        <footer id="footer" className="footer no-print py-4">
          <div className="shell wrap border-t border-line pt-4 text-[12px] leading-relaxed text-ink-mute">
            <p>
              Takar — kalkulator KPI &amp; insentif sales. Tersimpan di perangkat ini dan
              disinkronkan ke cloud saat tersedia.
            </p>
          </div>
        </footer>

        {deleted ? (
          <div
            role="status"
            aria-live="polite"
            aria-atomic="true"
            className="undo-toast no-print fixed bottom-5 left-1/2 z-50 flex -translate-x-1/2 items-center gap-3 rounded-lg bg-ink py-2.5 pl-4 pr-2 text-[13px] text-paper shadow-[0_16px_34px_-14px_rgba(22,30,24,0.55)]"
          >
            <span className="whitespace-nowrap">Indikator dihapus.</span>
            <button
              type="button"
              onClick={handleUndo}
              className="rounded-[5px] px-2.5 py-1.5 text-[12.5px] font-semibold text-[#f3c7b8] underline decoration-[#f3c7b8]/60 underline-offset-2 transition-colors hover:bg-white/10 hover:text-[#ffe2d6] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#f3c7b8]"
            >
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
                  Nama tim, periode, batas skor, target bonus, dan enam indikator contoh akan
                  dikembalikan ke nilai awal. Perubahan yang belum dicetak akan hilang.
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
        sheet={sheet}
        computed={computed}
        onPrint={handlePrint}
        shareUrl={shareUrl}
      />
    </>
  )
}
