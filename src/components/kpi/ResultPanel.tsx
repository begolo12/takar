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
  personCode?: string
  roleLabel?: string
  parentName?: string
  targetFactor?: string
  computed: SheetComputation
  summaryText: string
  isFinal: boolean
  reasons?: string[]
}

export function ResultPanel({
  personName,
  period,
  personCode,
  roleLabel,
  parentName,
  targetFactor,
  computed,
  summaryText,
  isFinal,
  reasons = [],
}: ResultPanelProps) {
  const {
    status,
    statusLabel,
    finalScore,
    bonusAmount,
    totalWeight,
    weightDelta,
    weightValid,
    benefitReasons,
    punishmentReasons,
    pointsToBonus,
    pointsToOptimal,
    multiplier,
    scoreMultiplier,
    gateCapMultiplier,
  } = computed
  const codeLabel = personCode?.trim()
  const factorLabel =
    targetFactor?.trim() && targetFactor.trim() !== '1'
      ? `Faktor target ×${targetFactor.trim()}`
      : null
  const hierarchyLabel = [roleLabel?.trim(), parentName?.trim() ? `atasan ${parentName.trim()}` : '']
    .filter(Boolean)
    .join(' · ')

  const [copyState, setCopyState] = useState<'idle' | 'copied' | 'error'>('idle')
  const copyTimerRef = useRef<number | null>(null)

  useEffect(() => {
    return () => {
      if (copyTimerRef.current !== null) window.clearTimeout(copyTimerRef.current)
    }
  }, [])

  const handleCopy = async () => {
    if (!isFinal) return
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
          {hierarchyLabel ? <p className="result-hierarchy">{hierarchyLabel}</p> : null}
        </div>
        <span className="period-chip tnum">
          {period.trim() || '—'}
          {codeLabel ? ` · ${codeLabel}` : ''}
          {factorLabel ? ` · ${factorLabel}` : ''}
        </span>
      </div>

      <div className="result-grid">
        <div className="result-score">
          <p className="result-label">
            {isFinal ? 'Skor akhir KPI' : 'Skor sementara (draft)'}
          </p>
          <div className="score-line">
            <span className="score-figure tnum">{formatNumberId(finalScore, 1)}</span>
            <span className="score-unit">%</span>
          </div>
          {isFinal ? (
            <span className={`status-tag status-tag--${status}`}>
              <span className="status-tag__dot" aria-hidden="true" />
              {statusLabel}
            </span>
          ) : (
            <span className="status-tag status-tag--draft">
              <span className="status-tag__dot" aria-hidden="true" />
              Belum final
            </span>
          )}
        </div>

        <div className="result-bonus">
          <p className="result-label">Estimasi insentif</p>
          <p className="bonus-value tnum">{isFinal ? formatRupiah(bonusAmount) : '—'}</p>
          <p className="bonus-note">
            {isFinal
              ? `Multiplier final ${formatNumberId(multiplier * 100, 1)}% · kurva skor ${formatNumberId(scoreMultiplier * 100, 1)}% · batas multiplier ${formatNumberId(gateCapMultiplier * 100, 1)}%${
                  computed.teamScore !== null
                    ? ` · skor tim bawahan ${formatNumberId(computed.teamScore, 1)}%`
                    : ''
                }`
              : 'Belum dapat difinalkan. Perbaiki aturan master dan lengkapi seluruh realisasi.'}
          </p>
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

        <button
          type="button"
          onClick={handleCopy}
          disabled={!isFinal}
          title={isFinal ? undefined : 'Lengkapi aturan dan data sebelum menyalin ringkasan final'}
          className="result-copy-btn"
        >
          {copyState === 'copied' ? (
            <Check className="size-4" strokeWidth={2.3} aria-hidden="true" />
          ) : (
            <Copy className="size-4" aria-hidden="true" />
          )}
          <span aria-live="polite">
            {!isFinal
              ? 'Salin ringkasan (belum final)'
              : copyState === 'copied'
                ? 'Ringkasan tersalin'
                : copyState === 'error'
                  ? 'Gagal menyalin — coba lagi'
                  : 'Salin ringkasan'}
          </span>
        </button>
      </div>

      {isFinal && (benefitReasons.length > 0 || punishmentReasons.length > 0) ? (
        <div className="result-reasons">
          {benefitReasons.map((reason) => (
            <p key={reason} className="result-reason result-reason--benefit">
              <Check className="mt-0.5 size-3.5 shrink-0" strokeWidth={2.4} aria-hidden="true" />
              <span>{reason}</span>
            </p>
          ))}
          {punishmentReasons.map((reason) => (
            <p key={reason} className="result-reason result-reason--punishment">
              <CircleAlert className="mt-0.5 size-3.5 shrink-0" aria-hidden="true" />
              <span>{reason}</span>
            </p>
          ))}
          {pointsToBonus > 0 ? (
            <p className="result-reason result-reason--punishment">
              <CircleAlert className="mt-0.5 size-3.5 shrink-0" aria-hidden="true" />
              <span>Kurang {formatNumberId(pointsToBonus, 2)} poin menuju ambang benefit.</span>
            </p>
          ) : pointsToOptimal > 0 && status !== 'optimal' && status !== 'gated' ? (
            <p className="result-reason result-reason--benefit">
              <Check className="mt-0.5 size-3.5 shrink-0" strokeWidth={2.4} aria-hidden="true" />
              <span>Kurang {formatNumberId(pointsToOptimal, 2)} poin menuju skor optimal.</span>
            </p>
          ) : null}
        </div>
      ) : null}

      {!isFinal ? (
        <p className="result-warning" role="status">
          <CircleAlert className="mt-0.5 size-3.5 shrink-0" aria-hidden="true" />
          <span>
            {reasons.length > 0
              ? reasons.join(' ')
              : 'Hasil belum final. Perbaiki aturan master dan lengkapi data sales.'}
          </span>
        </p>
      ) : null}
    </section>
  )
}
