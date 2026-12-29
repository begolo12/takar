import { useEffect, useRef, useState } from 'react'
import { Check, CircleAlert, Copy } from 'lucide-react'
import { copyToClipboard } from '@/lib/summary'
import {
  formatNumberId,
  formatRupiah,
  formatWeightDelta,
  type SheetComputation,
  type SheetMeta,
} from '@/lib/kpi'

type ResultPanelProps = {
  computed: SheetComputation
  meta: SheetMeta
  summaryText: string
}

export function ResultPanel({ computed, meta, summaryText }: ResultPanelProps) {
  const {
    status,
    statusLabel,
    finalScore,
    bonusAmount,
    bonusNote,
    totalWeight,
    weightDelta,
    weightValid,
  } = computed

  const [copyState, setCopyState] = useState<'idle' | 'copied' | 'error'>('idle')
  const copyTimerRef = useRef<number | null>(null)

  useEffect(() => {
    return () => {
      if (copyTimerRef.current !== null) window.clearTimeout(copyTimerRef.current)
    }
  }, [])

  const handleCopy = async () => {
    const ok = await copyToClipboard(summaryText)
    setCopyState(ok ? 'copied' : 'error')
    if (copyTimerRef.current !== null) window.clearTimeout(copyTimerRef.current)
    copyTimerRef.current = window.setTimeout(() => {
      setCopyState('idle')
      copyTimerRef.current = null
    }, 2600)
  }

  return (
    <section
      id="hasil"
      className="result-col scroll-mt-6"
      aria-label="Ringkasan hasil evaluasi"
      data-signature
      data-own
    >
      <div className="result-panel p-5 sm:p-6 lg:p-7">
        <div className="result-panel__progress" aria-hidden="true">
          <span />
        </div>
        <div className="result-panel__top flex items-start justify-between gap-3">
          <div className="min-w-0">
            <p className="result-panel__head text-[12.5px] font-medium leading-none text-slab-mute">
              Hasil evaluasi
            </p>
            <p className="result-panel__context mt-2 truncate text-[12.5px] leading-tight text-slab-mute/90">
              {meta.salesName.trim() || 'Tanpa nama tim'}
            </p>
          </div>
          <span className="tnum shrink-0 rounded-full border border-white/10 bg-white/[0.035] px-2.5 py-1 text-[12px] font-medium leading-none text-slab-mute">
            {meta.period.trim() || '—'}
          </span>
        </div>

        <div className="result-panel__body">
          <div className="result-panel__score-row mt-7">
            <p className="result-panel__score-label text-[12.5px] font-medium leading-none text-slab-mute">
              Skor akhir KPI
            </p>
            <div className="mt-2.5 flex items-end gap-1.5">
              <span className="score-figure tnum" data-reveal="count">
                {formatNumberId(finalScore, 1)}
              </span>
              <span className="score-percent font-display text-[34px] font-medium leading-none tracking-[-0.02em] text-[#f0b9a3] sm:text-[38px]">
                %
              </span>
            </div>
            <div className="mt-4 flex flex-wrap items-center gap-x-3 gap-y-2">
              <span className={`status-tag status-tag--${status}`}>
                <span className="status-tag__dot" aria-hidden="true" />
                {statusLabel}
              </span>
            </div>
          </div>

          <div className="result-panel__bonus mt-6">
            <p className="result-panel__bonus-label text-[12.5px] font-medium leading-none text-slab-mute">
              Estimasi insentif
            </p>
            <p className="result-panel__bonus-value tnum mt-2 text-[28px] font-semibold leading-none tracking-[-0.025em] text-slab-ink sm:text-[30px]">
              {formatRupiah(bonusAmount)}
            </p>
            <p className="result-panel__bonus-note mt-2.5 text-[12px] leading-relaxed text-slab-mute">
              {bonusNote}
            </p>
          </div>
        </div>

        <div className="result-panel__weight-row mt-5 flex items-center justify-between gap-3 rounded-[8px] bg-white/[0.055] px-3.5 py-3">
          <span className="result-panel__weight-label text-[12.5px] text-slab-mute">
            Total bobot
          </span>
          <span className="result-panel__weight-value tnum flex items-center gap-2.5 text-[13.5px] font-medium text-slab-ink">
            {formatNumberId(totalWeight)}%
            {weightValid ? (
              <span className="weight-tag inline-flex items-center gap-1 rounded-full border border-[rgba(169,212,183,0.26)] bg-[rgba(169,212,183,0.1)] px-2 py-0.5 text-[12px] font-medium leading-[1.25] text-sage-light">
                <Check className="size-3" strokeWidth={2.6} aria-hidden="true" />
                Valid
              </span>
            ) : (
              <span className="weight-tag weight-tag--invalid inline-flex items-center gap-1 rounded-full border border-[rgba(244,165,141,0.28)] bg-[rgba(244,165,141,0.1)] px-2 py-0.5 text-[12px] font-medium leading-[1.25] text-coral-light">
                <CircleAlert className="size-3" strokeWidth={2.2} aria-hidden="true" />
                Selisih {formatWeightDelta(weightDelta)}
              </span>
            )}
          </span>
        </div>

        {!weightValid ? (
          <p className="mt-3 flex items-start gap-2 text-[12px] leading-relaxed text-coral-light">
            <CircleAlert className="mt-0.5 size-3.5 shrink-0" aria-hidden="true" />
            <span>
              Total bobot harus 100%. Estimasi insentif di atas belum final sampai bobot
              diperbaiki.
            </span>
          </p>
        ) : null}

        <div className="result-panel__actions mt-4">
          <button type="button" onClick={handleCopy} className="result-copy-btn">
            {copyState === 'copied' ? (
              <Check className="size-4" strokeWidth={2.3} aria-hidden="true" />
            ) : (
              <Copy className="size-4" aria-hidden="true" />
            )}
            <span aria-live="polite">
              {copyState === 'copied'
                ? 'Ringkasan tersalin'
                : copyState === 'error'
                  ? 'Gagal menyalin — coba lagi'
                  : 'Salin ringkasan'}
            </span>
          </button>
        </div>

      </div>
    </section>
  )
}
