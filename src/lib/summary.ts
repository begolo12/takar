import {
  formatNumberId,
  formatPercent,
  formatRupiah,
  formatWeightDelta,
  type SheetComputation,
  type SheetState,
} from '@/lib/kpi'

export type SummaryFact = {
  label: string
  value: string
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

export function buildSummaryNarrative(sheet: SheetState, computed: SheetComputation): string {
  const team = sheet.meta.salesName.trim() || 'Tim tanpa nama'
  const period = sheet.meta.period.trim() || 'periode ini'
  const opening =
    sheet.kpis.length === 0
      ? `Belum ada indikator yang diisi untuk ${team} (${period}).`
      : `Evaluasi ${team} untuk ${period} mencatat skor akhir KPI ${formatPercent(computed.finalScore, 1)} dengan status ${computed.statusLabel} dan estimasi insentif ${formatRupiah(computed.bonusAmount)} dari target bonus ${formatRupiah(computed.baseBonus)}.`
  const weightLine = computed.weightValid
    ? `Total bobot indikator ${formatNumberId(computed.totalWeight)}% dan sudah valid.`
    : `Total bobot indikator saat ini ${formatNumberId(computed.totalWeight)}% (selisih ${formatWeightDelta(computed.weightDelta)}) — perbaiki ke 100% sebelum ringkasan difinalkan.`
  return `${opening} ${weightLine}`
}

export function buildSummaryFacts(sheet: SheetState, computed: SheetComputation): SummaryFact[] {
  if (sheet.kpis.length === 0) return []
  const rows = computed.rows.map((row, index) => ({
    row,
    name: sheet.kpis[index]?.name.trim() || 'Tanpa nama',
  }))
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
