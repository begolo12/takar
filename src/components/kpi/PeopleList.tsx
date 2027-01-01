import { ChevronRight, Plus } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'
import {
  formatPercent,
  formatRupiah,
  type PersonValidation,
  type SalesPerson,
  type SheetComputation,
} from '@/lib/kpi'

type PeopleListProps = {
  title: string
  sales: SalesPerson[]
  computedMap: Map<string, SheetComputation>
  selectedId: string | null
  onSelect: (id: string) => void
  onAdd?: () => void
  addDisabled?: boolean
  addLabel?: string
  personValidation?: Record<string, PersonValidation>
  masterValid?: boolean
}

function initialOf(name: string): string {
  const trimmed = name.trim()
  return trimmed.length > 0 ? trimmed.charAt(0).toUpperCase() : 'S'
}

export function PeopleList({
  title,
  sales,
  computedMap,
  selectedId,
  onSelect,
  onAdd,
  addDisabled,
  addLabel = 'Tambah sales',
  personValidation,
  masterValid = true,
}: PeopleListProps) {
  return (
    <aside className="people-panel card no-print" aria-label={title}>
      <div className="people-head">
        <h3 className="card-title">{title}</h3>
        <span className="count-chip tnum">{sales.length}</span>
      </div>

      {onAdd ? (
        <Button
          type="button"
          variant="outline"
          onClick={onAdd}
          disabled={addDisabled}
          className="ghost-btn add-sales-btn"
        >
          <Plus className="size-4" aria-hidden="true" />
          {addLabel}
        </Button>
      ) : null}

      {sales.length === 0 ? (
        <p className="people-empty">Belum ada sales. Tambahkan sales untuk mulai mengisi realisasi.</p>
      ) : (
        <ul className="people-list">
          {sales.map((person) => {
            const computed = computedMap.get(person.id)
            const active = person.id === selectedId
            const rule = personValidation?.[person.id]
            const finalValid = masterValid && (rule ? rule.valid : true)
            const status = computed?.status ?? 'below'
            let subText: string
            if (!masterValid) {
              subText = 'Master belum valid'
            } else if (rule && !rule.valid) {
              if (rule.nameIssue === 'missing') subText = 'Nama sales wajib diisi'
              else if (rule.nameIssue === 'duplicate') subText = 'Nama sales ganda'
              else if (rule.codeIssue === 'missing') subText = 'Kode sales wajib diisi'
              else if (rule.codeIssue === 'duplicate') subText = 'Kode sales ganda'
              else if (!rule.factorValid) subText = 'Faktor target tidak valid'
              else if (rule.missingKpiIds.length > 0) {
                subText = `${rule.missingKpiIds.length} realisasi belum diisi`
              } else subText = 'Realisasi tidak valid'
            } else if (computed?.gateFailedCriticalIds.length) {
              subText = 'Gate kritis gagal · insentif ditahan'
            } else if (computed?.gateFailedRequiredIds.length) {
              subText = 'Gate wajib gagal · insentif dibatasi'
            } else {
              subText = `${computed ? formatPercent(computed.finalScore, 1) : '0%'} · ${
                computed ? formatRupiah(computed.bonusAmount) : 'Rp 0'
              }`
            }
            return (
              <li key={person.id}>
                <button
                  type="button"
                  onClick={() => onSelect(person.id)}
                  aria-current={active ? 'true' : undefined}
                  className={cn('person-item', active && 'person-item--active')}
                >
                  <span className="person-avatar" aria-hidden="true">
                    {initialOf(person.name)}
                  </span>
                  <span className="person-info">
                    <span className="person-name" title={person.code || undefined}>
                      {person.name.trim() || 'Sales tanpa nama'}
                    </span>
                    <span className="person-sub tnum">
                      <span
                        className={`status-dot status-dot--${finalValid ? status : 'draft'}`}
                        aria-hidden="true"
                      />
                      {subText}
                    </span>
                  </span>
                  <ChevronRight
                    className="person-chevron size-4 shrink-0"
                    strokeWidth={1.9}
                    aria-hidden="true"
                  />
                </button>
              </li>
            )
          })}
        </ul>
      )}
    </aside>
  )
}
