import { useState } from 'react'
import { Gauge, Layers3, Plus, Printer, Rows3, type LucideIcon } from 'lucide-react'
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from '@/components/ui/tooltip'
import { cn } from '@/lib/utils'
import { TallyMark } from './BrandMark'

type RailSection = {
  id: 'hasil' | 'indikator' | 'skema'
  label: string
  icon: LucideIcon
}

const SECTIONS: RailSection[] = [
  { id: 'hasil', label: 'Hasil evaluasi', icon: Gauge },
  { id: 'indikator', label: 'Indikator KPI', icon: Rows3 },
  { id: 'skema', label: 'Skema insentif', icon: Layers3 },
]

type PortalRailProps = {
  onAdd: () => void
  onPrint: () => void
}

function prefersReducedMotion(): boolean {
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches
}

export function PortalRail({ onAdd, onPrint }: PortalRailProps) {
  const [active, setActive] = useState<RailSection['id']>('indikator')

  const jumpTo = (id: RailSection['id']) => {
    setActive(id)
    const target = document.getElementById(id)
    if (target) {
      target.scrollIntoView({
        behavior: prefersReducedMotion() ? 'auto' : 'smooth',
        block: 'start',
      })
    }
    window.history.replaceState(null, '', `${window.location.pathname}${window.location.search}#${id}`)
  }

  const backToTop = () => {
    window.scrollTo({ top: 0, behavior: prefersReducedMotion() ? 'auto' : 'smooth' })
    window.history.replaceState(null, '', window.location.pathname + window.location.search)
  }

  return (
    <aside className="portal-rail no-print" aria-label="Navigasi Takar">
      <button
        type="button"
        onClick={backToTop}
        className="rail-brand"
        aria-label="Takar — kembali ke atas"
      >
        <TallyMark className="size-5" />
      </button>

      <nav aria-label="Bagian halaman" className="rail-nav">
        {SECTIONS.map(({ id, label, icon: Icon }) => (
          <Tooltip key={id}>
            <TooltipTrigger asChild>
              <a
                href={`#${id}`}
                aria-label={`Ke bagian ${label}`}
                aria-current={active === id ? 'location' : undefined}
                className={cn('rail-btn', active === id && 'rail-btn--active')}
                onClick={(event) => {
                  event.preventDefault()
                  jumpTo(id)
                }}
              >
                <Icon className="size-[19px]" strokeWidth={1.8} aria-hidden="true" />
              </a>
            </TooltipTrigger>
            <TooltipContent side="right" sideOffset={10}>
              {label}
            </TooltipContent>
          </Tooltip>
        ))}
      </nav>

      <div className="rail-divider" aria-hidden="true" />

      <Tooltip>
        <TooltipTrigger asChild>
          <button
            type="button"
            className="rail-btn"
            aria-label="Tambah indikator"
            onClick={onAdd}
          >
            <Plus className="size-[19px]" strokeWidth={1.9} aria-hidden="true" />
          </button>
        </TooltipTrigger>
        <TooltipContent side="right" sideOffset={10}>
          Tambah indikator
        </TooltipContent>
      </Tooltip>

      <div className="rail-spacer" />

      <Tooltip>
        <TooltipTrigger asChild>
          <button
            type="button"
            className="rail-btn"
            aria-label="Cetak atau simpan PDF"
            onClick={onPrint}
          >
            <Printer className="size-[19px]" strokeWidth={1.8} aria-hidden="true" />
          </button>
        </TooltipTrigger>
        <TooltipContent side="right" sideOffset={10}>
          Cetak / PDF
        </TooltipContent>
      </Tooltip>
    </aside>
  )
}
