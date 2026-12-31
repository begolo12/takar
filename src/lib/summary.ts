import {
  formatNumberId,
  formatPercent,
  formatRupiah,
  formatWeightDelta,
  type SheetComputation,
} from './kpi.ts'

export type SummaryFact = {
  label: string
  value: string
}

export type SummaryTarget = {
  personName: string
  period: string
  kpiNames: string[]
}

export async function copyToClipboard(text: string): Promise<boolean> {
  try {
    if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
      await navigator.clipboard.writeText(text)
      return true
    }
  } catch {
    // Lanjut ke fallback di bawah (izin clipboard ditolak / konteks tidak aman).
  }
  try {
    const area = document.createElement('textarea')
    area.value = text
    area.setAttribute('readonly', '')
    area.style.position = 'fixed'
    area.style.top = '0'
    area.style.left = '-9999px'
    document.body.appendChild(area)
    area.select()
    const ok = document.execCommand('copy')
    area.remove()
    return ok
  } catch {
    return false
  }
}

export function buildSummaryNarrative(target: SummaryTarget, computed: SheetComputation): string {
  const person = target.personName.trim() || 'Sales tanpa nama'
  const period = target.period.trim() || 'periode ini'
  const opening =
    target.kpiNames.length === 0
      ? `Belum ada indikator yang diisi untuk ${person} (${period}).`
      : `Evaluasi ${person} untuk ${period} mencatat skor akhir KPI ${formatPercent(computed.finalScore, 1)} dengan status ${computed.statusLabel} dan estimasi insentif ${formatRupiah(computed.bonusAmount)} dari target bonus ${formatRupiah(computed.baseBonus)}.`
  const weightLine = computed.weightValid
    ? `Total bobot indikator ${formatNumberId(computed.totalWeight)}% dan sudah valid.`
    : `Total bobot indikator saat ini ${formatNumberId(computed.totalWeight)}% (selisih ${formatWeightDelta(computed.weightDelta)}) — perbaiki bobot master ke 100% sebelum ringkasan difinalkan.`
  const missingCount = computed.missingKpiIds?.length ?? 0
  const invalidCount = computed.invalidKpiIds?.length ?? 0
  const dataLine =
    computed.dataComplete || computed.rows.length === 0
      ? ''
      : ` ${
          missingCount > 0
            ? `Masih ada ${missingCount} realisasi yang belum diisi`
            : 'Ada realisasi yang tidak valid'
        }${invalidCount > 0 && missingCount > 0 ? ` dan ${invalidCount} nilai tidak valid` : ''} — hasil belum final sampai seluruh realisasi sales dilengkapi.`
  const isDraft = !computed.weightValid || !computed.dataComplete
  return `${isDraft ? 'DRAFT: ' : ''}${opening} ${weightLine}${dataLine}`
}

export function buildSummaryFacts(target: SummaryTarget, computed: SheetComputation): SummaryFact[] {
  if (target.kpiNames.length === 0) return []
  const rows = computed.rows
    .map((row, index) => ({
      row,
      name: target.kpiNames[index]?.trim() || 'Tanpa nama',
    }))
    .filter((item) => !item.row.actualMissing && !item.row.actualInvalid)
  const facts: SummaryFact[] = []

  const strongest = [...rows].sort((a, b) => b.row.weightedScore - a.row.weightedScore)[0]
  if (strongest && strongest.row.weightedScore > 0) {
    facts.push({
      label: 'Kontribusi skor terbesar',
      value: `${strongest.name} · ${formatNumberId(strongest.row.weightedScore, 2)} poin`,
    })
  }

  const withTarget = rows.filter((item) => item.row.target > 0)
  if (withTarget.length > 0) {
    const lowest = [...withTarget].sort((a, b) => a.row.rawPct - b.row.rawPct)[0]
    facts.push({
      label: 'Capaian terendah',
      value: `${lowest.name} · ${formatPercent(lowest.row.rawPct, 1)}`,
    })
  }

  return facts
}
