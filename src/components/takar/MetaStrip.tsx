import { Input } from '@/components/ui/input'
import { cn } from '@/lib/utils'
import {
  effectiveCapMax,
  formatRupiahInput,
  parseNumber,
  sanitizeDecimalInput,
  sanitizeDigitsInput,
  type SheetMeta,
} from '@/lib/kpi'

type MetaStripProps = {
  meta: SheetMeta
  onChange: (field: keyof SheetMeta, value: string) => void
}

export function MetaStrip({ meta, onChange }: MetaStripProps) {
  const capRaw = meta.capMax.trim()
  const capNumeric = parseNumber(meta.capMax)
  const capEffective = effectiveCapMax(meta.capMax)
  const capEmpty = capRaw === ''
  const capAdjusted = !capEmpty && capNumeric !== capEffective
  const capHelper = capEmpty
    ? 'Kosong: memakai 120%'
    : capAdjusted
      ? `Disesuaikan ke ${capEffective}%`
      : 'Rentang 100–200%'

  return (
    <section aria-label="Konteks evaluasi" className="meta-band">
      <div className="shell py-4 md:py-[18px]">
        <div className="meta-grid">
          <div className="meta-field meta-field--name">
            <label
              htmlFor="meta-sales"
              className="meta-label mb-1 block text-[12px] font-medium leading-none text-ink-mute"
            >
              Nama sales / tim
            </label>
            <Input
              id="meta-sales"
              value={meta.salesName}
              onChange={(event) => onChange('salesName', event.target.value)}
              placeholder="Contoh: Tim Sales B2B"
              autoComplete="off"
              maxLength={60}
              className="meta-input"
            />
          </div>

          <div className="meta-field meta-field--period">
            <label
              htmlFor="meta-period"
              className="meta-label mb-1 block text-[12px] font-medium leading-none text-ink-mute"
            >
              Periode evaluasi
            </label>
            <Input
              id="meta-period"
              value={meta.period}
              onChange={(event) => onChange('period', event.target.value)}
              placeholder="Contoh: Q1 2027"
              autoComplete="off"
              maxLength={40}
              className="meta-input"
            />
          </div>

          <div className="meta-field meta-field--cap">
            <label
              htmlFor="meta-cap"
              className="meta-label mb-1 block text-[12px] font-medium leading-none text-ink-mute"
            >
              Batas maks. skor
            </label>
            <div className="relative">
              <Input
                id="meta-cap"
                value={meta.capMax}
                onChange={(event) => onChange('capMax', sanitizeDecimalInput(event.target.value))}
                inputMode="decimal"
                autoComplete="off"
                placeholder="120"
                aria-invalid={capAdjusted || undefined}
                aria-describedby="meta-cap-helper"
                className={cn(
                  'meta-input meta-suffix tnum pr-6',
                  (capAdjusted || capEmpty) && 'meta-input--invalid',
                )}
              />
              <span className="meta-suffix pointer-events-none absolute right-1 top-1/2 -translate-y-1/2 text-[13px] font-medium text-ink-mute">
                %
              </span>
            </div>
            <p
              id="meta-cap-helper"
              className={cn(
                'meta-helper mt-1.5 text-[12px] leading-tight',
                capAdjusted || capEmpty ? 'text-amber' : 'text-ink-mute',
              )}
            >
              {capHelper}
            </p>
          </div>

          <div className="meta-field meta-field--bonus">
            <label
              htmlFor="meta-bonus"
              className="meta-label mb-1 block text-[12px] font-medium leading-none text-ink-mute"
            >
              Target bonus / komisi penuh
            </label>
            <div className="relative">
              <span className="meta-prefix pointer-events-none absolute left-0 top-1/2 -translate-y-1/2 text-[13px] font-medium text-ink-mute">
                Rp
              </span>
              <Input
                id="meta-bonus"
                value={formatRupiahInput(meta.baseBonus)}
                onChange={(event) => onChange('baseBonus', sanitizeDigitsInput(event.target.value))}
                inputMode="numeric"
                autoComplete="off"
                placeholder="0"
                className="meta-input tnum pl-7"
              />
            </div>
            <p className="meta-helper mt-1.5 text-[12px] leading-tight text-ink-mute">
              Dasar perhitungan insentif
            </p>
          </div>
        </div>
      </div>
    </section>
  )
}
