import { ChevronRight, Plus } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'
import {
  ROLE_LABELS,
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

type ListNode =
  | { kind: 'group'; key: string; label: string; sub: string }
  | { kind: 'person'; person: SalesPerson; level: number }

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
  const isFinalPerson = (person: SalesPerson) =>
    masterValid && (personValidation ? personValidation[person.id]?.valid === true : true)
  const childrenByParent = new Map<string, SalesPerson[]>()
  for (const person of sales) {
    if (!person.parentId) continue
    const list = childrenByParent.get(person.parentId) ?? []
    list.push(person)
    childrenByParent.set(person.parentId, list)
  }
  const descendantCount = (root: SalesPerson) => {
    const visited = new Set<string>([root.id])
    const stack = [...(childrenByParent.get(root.id) ?? [])]
    let count = 0
    while (stack.length > 0) {
      const current = stack.pop()!
      if (visited.has(current.id)) continue
      visited.add(current.id)
      count++
      stack.push(...(childrenByParent.get(current.id) ?? []))
    }
    return count
  }

  const nodes: ListNode[] = []
  const used = new Set<string>()
  const pushPerson = (person: SalesPerson, level: number) => {
    if (used.has(person.id)) return
    used.add(person.id)
    nodes.push({ kind: 'person', person, level })
  }
  for (const manager of sales.filter((person) => person.role === 'manager')) {
    const descendants = descendantCount(manager)
    nodes.push({
      kind: 'group',
      key: `manager-${manager.id}`,
      label: manager.name.trim()
        ? `${manager.code ? `${manager.code} · ` : ''}${manager.name.trim()}`
        : 'Manager',
      sub: `${descendants} bawahan`,
    })
    pushPerson(manager, 0)
    const directReports = childrenByParent.get(manager.id) ?? []
    for (const spv of directReports.filter((person) => person.role === 'spv')) {
      pushPerson(spv, 1)
      for (const staff of (childrenByParent.get(spv.id) ?? []).filter(
        (person) => person.role === 'staff',
      )) {
        pushPerson(staff, 2)
      }
      for (const other of childrenByParent.get(spv.id) ?? []) pushPerson(other, 2)
    }
    for (const staff of directReports.filter((person) => person.role !== 'spv')) {
      pushPerson(staff, 1)
    }
  }
  const loose = sales.filter((person) => !used.has(person.id))
  if (loose.length > 0) {
    nodes.push({
      kind: 'group',
      key: 'unassigned',
      label: 'Belum diatur',
      sub: `${loose.length} orang perlu atasan`,
    })
    for (const person of loose) {
      pushPerson(person, person.role === 'manager' ? 0 : person.role === 'spv' ? 1 : 2)
    }
  }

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
          {nodes.map((node) => {
            if (node.kind === 'group') {
              return (
                <li key={node.key} className="people-group-head" aria-hidden="true">
                  <span className="people-group-head__label">{node.label}</span>
                  <span className="people-group-head__sub tnum">{node.sub}</span>
                </li>
              )
            }
            const person = node.person
            const computed = computedMap.get(person.id)
            const active = person.id === selectedId
            const rule = personValidation?.[person.id]
            const finalValid = isFinalPerson(person)
            const status = computed?.status ?? 'below'
            const parent = person.parentId
              ? sales.find((item) => item.id === person.parentId) ?? null
              : null
            let subText: string
            if (!masterValid) {
              subText = 'Master belum valid'
            } else if (rule && !rule.valid) {
              if (rule.nameIssue === 'missing') subText = 'Nama sales wajib diisi'
              else if (rule.nameIssue === 'duplicate') subText = 'Nama sales ganda'
              else if (rule.codeIssue === 'missing') subText = 'Kode sales wajib diisi'
              else if (rule.codeIssue === 'duplicate') subText = 'Kode sales ganda'
              else if (!rule.factorValid) subText = 'Faktor target tidak valid'
              else if (rule.roleIssue) subText = 'Peran tidak valid'
              else if (rule.managerIssue === 'missing') subText = 'Atasan belum diatur'
              else if (rule.managerIssue === 'invalid') subText = 'Atasan tidak sesuai hierarki'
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
                  className={cn(
                    'person-item',
                    active && 'person-item--active',
                    `person-item--level-${node.level}`,
                  )}
                >
                  <span className="person-avatar" aria-hidden="true">
                    {initialOf(person.name)}
                  </span>
                  <span className="person-info">
                    <span
                      className="person-name"
                      title={`${person.code || 'Tanpa kode'} · ${ROLE_LABELS[person.role] ?? ''}${
                        parent ? ` · atasan ${parent.name}` : ''
                      }`}
                    >
                      {person.name.trim() || 'Sales tanpa nama'}
                      <span className={cn('role-chip', `role-chip--${person.role}`)}>
                        {ROLE_LABELS[person.role] ?? person.role}
                      </span>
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
