import { useEffect, useRef, useState } from 'react'
import { Check, Copy, Link2, Printer, X } from 'lucide-react'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from '@/components/ui/dialog'
import { cn } from '@/lib/utils'
import { buildSummaryFacts, buildSummaryNarrative, copyToClipboard } from '@/lib/summary'
import type { SheetComputation } from '@/lib/kpi'

type SummaryDialogProps = {
  open: boolean
  onOpenChange: (open: boolean) => void
  personName: string
  period: string
  personCode?: string
  targetFactor?: string
  kpiNames: string[]
  computed: SheetComputation
  isFinal?: boolean
  onPrint: () => void
  shareUrl?: string | null
}

export function SummaryDialog({
  open,
  onOpenChange,
  personName,
  period,
  personCode,
  targetFactor,
  kpiNames,
  computed,
  isFinal = true,
  onPrint,
  shareUrl,
}: SummaryDialogProps) {
  const [copyState, setCopyState] = useState<'idle' | 'copied' | 'error'>('idle')
  const [linkState, setLinkState] = useState<'idle' | 'copied' | 'error'>('idle')
  const copyTimerRef = useRef<number | null>(null)

  useEffect(() => {
    return () => {
      if (copyTimerRef.current !== null) window.clearTimeout(copyTimerRef.current)
    }
  }, [])

  const target = { personName, period, kpiNames, personCode, targetFactor }
  const baseNarrative = buildSummaryNarrative(target, computed)
  const narrative =
    isFinal || baseNarrative.startsWith('DRAFT:')
      ? baseNarrative
      : `DRAFT: ${baseNarrative}`
  const facts = buildSummaryFacts(target, computed)
  const person = personName.trim() || 'Sales tanpa nama'
  const periodLabel = period.trim() || '—'

  const flash = (kind: 'copy' | 'link', ok: boolean) => {
    if (kind === 'copy') {
      setCopyState(ok ? 'copied' : 'error')
      setLinkState('idle')
    } else {
      setLinkState(ok ? 'copied' : 'error')
      setCopyState('idle')
    }
    if (copyTimerRef.current !== null) window.clearTimeout(copyTimerRef.current)
    copyTimerRef.current = window.setTimeout(() => {
      setCopyState('idle')
      setLinkState('idle')
      copyTimerRef.current = null
    }, 2600)
  }

  const handleCopy = async () => {
    if (!isFinal) return
    const ok = await copyToClipboard(narrative)
    flash('copy', ok)
  }

  const handleCopyLink = async () => {
    if (!shareUrl) return
    const ok = await copyToClipboard(shareUrl)
    flash('link', ok)
  }

  const handlePrint = () => {
    if (!isFinal) return
    onOpenChange(false)
    window.setTimeout(onPrint, 80)
  }

  const statusText = !isFinal
    ? 'Hasil masih draft. Lengkapi aturan master dan seluruh realisasi sebelum menyalin atau mencetak.'
    : linkState === 'copied'
      ? 'Tautan lembar disalin ke papan klip.'
      : linkState === 'error'
        ? 'Gagal menyalin tautan. Salin URL dari bilah alamat.'
        : copyState === 'copied'
          ? 'Ringkasan disalin ke papan klip.'
          : copyState === 'error'
            ? 'Gagal menyalin otomatis. Pilih dan salin teks di atas secara manual.'
            : shareUrl
              ? 'Salin ringkasan atau tautan lembar untuk dibagikan.'
              : 'Salin ringkasan untuk dibagikan di chat atau surel.'

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        showCloseButton={false}
        className="summary-dialog w-[calc(100vw-2rem)] max-w-[482px] gap-0 overflow-hidden rounded-[14px] border-0 bg-paper-raised p-0 text-ink shadow-[0_28px_60px_-24px_rgba(22,30,24,0.5)] ring-1 ring-ink/10 sm:max-w-[482px]"
      >
        <div className="px-5 pb-5 pt-5 sm:px-6 sm:pb-6 sm:pt-6">
          <div className="flex items-start justify-between gap-4">
            <DialogTitle className="font-display text-[27px] font-semibold leading-none tracking-[-0.025em] text-ink">
              Ringkasan evaluasi
            </DialogTitle>
            <DialogClose asChild>
              <button
                type="button"
                aria-label="Tutup ringkasan"
                className="-mr-1.5 -mt-1.5 flex size-10 shrink-0 items-center justify-center rounded-full text-ink-mute transition-colors hover:bg-paper-deep hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
              >
                <X className="size-[18px]" strokeWidth={1.9} aria-hidden="true" />
              </button>
            </DialogClose>
          </div>

          <p className="mt-3 flex flex-wrap items-center gap-x-2 gap-y-1 text-[12px] leading-none text-ink-mute">
            <span className="font-medium text-ink-soft">{person}</span>
            <span aria-hidden="true" className="text-line-strong">
              ·
            </span>
            <span className="tnum">{periodLabel}</span>
          </p>

          <DialogDescription className="mt-4 text-pretty text-[13.5px] leading-[1.68] text-ink-soft">
            {narrative}
          </DialogDescription>

          {facts.length > 0 ? (
            <dl className="mt-5 border-t border-line">
              {facts.map((fact) => (
                <div
                  key={fact.label}
                  className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1 border-b border-line py-2.5 text-[12.5px] leading-snug"
                >
                  <dt className="text-ink-mute">{fact.label}</dt>
                  <dd className="ml-auto max-w-[64%] text-right font-medium text-ink">
                    {fact.value}
                  </dd>
                </div>
              ))}
            </dl>
          ) : null}

          <div className="mt-5 flex flex-col gap-3 border-t border-line pt-4">
            <span
              role="status"
              aria-live="polite"
              className={cn(
                'text-[12px] leading-snug',
                copyState === 'copied' || linkState === 'copied'
                  ? 'text-forest'
                  : copyState === 'error' || linkState === 'error'
                    ? 'text-brick'
                    : 'text-ink-mute',
              )}
            >
              {statusText}
            </span>
            <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:justify-end">
              {shareUrl ? (
                <Button
                  type="button"
                  variant="ghost"
                  onClick={handleCopyLink}
                  className="h-10 w-full justify-center rounded-[6px] px-3 text-[13px] font-medium text-ink-soft shadow-none hover:bg-paper-deep hover:text-ink sm:w-auto"
                >
                  {linkState === 'copied' ? (
                    <Check className="size-4 text-forest" strokeWidth={2.3} aria-hidden="true" />
                  ) : (
                    <Link2 className="size-4" aria-hidden="true" />
                  )}
                  {linkState === 'copied' ? 'Tautan tersalin' : 'Salin tautan'}
                </Button>
              ) : null}
              <Button
                type="button"
                variant="outline"
                onClick={handleCopy}
                disabled={!isFinal}
                title={isFinal ? undefined : 'Lengkapi aturan dan data sebelum menyalin ringkasan final'}
                className="h-10 w-full justify-center rounded-[6px] border-line-strong bg-transparent px-3.5 text-[13px] font-medium text-ink shadow-none hover:border-ink/45 hover:bg-paper sm:w-auto"
              >
                {copyState === 'copied' ? (
                  <Check className="size-4 text-forest" strokeWidth={2.3} aria-hidden="true" />
                ) : (
                  <Copy className="size-4" aria-hidden="true" />
                )}
                {copyState === 'copied' ? 'Tersalin' : 'Salin ringkasan'}
              </Button>
              <Button
                type="button"
                onClick={handlePrint}
                disabled={!isFinal}
                title={isFinal ? undefined : 'Lengkapi aturan dan data sebelum mencetak'}
                className="h-10 w-full justify-center rounded-[6px] bg-brand px-3.5 text-[13px] font-medium text-[#fff9f0] shadow-none hover:bg-brand-strong sm:w-auto"
              >
                <Printer className="size-4" aria-hidden="true" />
                Cetak / PDF
              </Button>
            </div>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  )
}
