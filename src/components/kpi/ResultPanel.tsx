import { useEffect, useRef, useState } from 'react'
import { Check, CircleAlert, Copy } from 'lucide-react'
import { copyToClipboard } from '@/lib/summary'
import {
  formatNumberId,
  formatRupiah,
  formatWeightDelta,
  type SheetComputation,
} from '@/lib/kpi'

type ResultPanelProps = {
  personName: string
  period: string
  computed: SheetComputation
  summaryText: string
}

export function ResultPanel({ personName, period, computed, summaryText }: ResultPanelProps) {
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
      className="result-panel"
      data-own
      data-signature
      aria-label={`Ringkasan hasil evaluasi ${personName.trim() || 'sales'}`}
    >
      <div className="result-top">
        <div className="min-w-0">
          <p className="result-eyebrow">Hasil evaluasi KPI</p>
          <p className="result-person truncate">{personName.trim() || 'Sales tanpa nama'}</p>
        </div>
        <span className="period-chip tnum">{period.trim() || '—'}</span>
      </div>

      <div className="result-grid">
        <div className="result-score">
          <p className="result-label">Skor akhir KPI</p>
          <div className="score-line">
            <span className="score-figure tnum">{formatNumberId(finalScore, 1)}</span>
            <span className="score-unit">%</span>
          </div>
          <span className={`status-tag status-tag--${status}`}>
            <span className="status-tag__dot" aria-hidden="true" />
            {statusLabel}
          </span>
        </div>

        <div className="result-bonus">
          <p className="result-label">Estimasi insentif</p>
          <p className="bonus-value tnum">{formatRupiah(bonusAmount)}</p>
          <p className="bonus-note">{bonusNote}</p>
        </div>
      </div>

      <div className="result-bottom">
        <div className="weight-row">
          <span className="result-label">Total bobot</span>
          <span className="weight-value tnum">
            {formatNumberId(totalWeight)}%
            {weightValid ? (
              <span className="weight-tag">
                <Check className="size-3" strokeWidth={2.6} aria-hidden="true" />
                Valid
              </span>
            ) : (
              <span className="weight-tag weight-tag--invalid">
                <CircleAlert className="size-3" strokeWidth={2.2} aria-hidden="true" />
                Selisih {formatWeightDelta(weightDelta)}
              </span>
            )}
          </span>
        </div>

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

      {!weightValid ? (
        <p className="result-warning">
          <CircleAlert className="mt-0.5 size-3.5 shrink-0" aria-hidden="true" />
          <span>
            Total bobot master harus 100%. Perbaiki di langkah Master Data agar insentif final.
          </span>
        </p>
      ) : null}
    </section>
  )
}
