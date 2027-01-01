import test from 'node:test'
import assert from 'node:assert/strict'
import { computeKpis, computeWorkspace, createDefaultWorkspace } from './kpi.ts'
import { buildSummaryFacts, buildSummaryNarrative } from './summary.ts'

function defaultComputed(personIndex: number) {
  const workspace = createDefaultWorkspace()
  const person = workspace.sales[personIndex]
  const computed = computeWorkspace(workspace).persons[personIndex].computed
  return {
    target: {
      personName: person.name,
      period: workspace.master.period,
      kpiNames: workspace.master.kpis.map((kpi) => kpi.name),
    },
    computed,
  }
}

test('narasi ringkasan memuat nama, periode, skor, status, dan insentif sales', () => {
  const { target, computed } = defaultComputed(0)
  const narrative = buildSummaryNarrative(target, computed)
  assert.match(narrative, /Andi Pratama/)
  assert.match(narrative, /Q1 2027/)
  assert.match(narrative, /93,3%/)
  assert.match(narrative, /Memenuhi Sebagian/)
  assert.match(narrative, /Rp 4\.664\.583/)
  assert.match(narrative, /Rp 5\.000\.000/)
  assert.match(narrative, /bobot indikator 100% dan sudah valid/)
})

test('narasi ringkasan memberi peringatan saat bobot master belum 100%', () => {
  const computed = computeKpis(
    { capMax: '120', baseBonus: '5000000' },
    [{ id: 'k1', weight: '40', target: '100', actual: '100' }],
  )
  const narrative = buildSummaryNarrative(
    { personName: '  ', period: '', kpiNames: ['A'] },
    computed,
  )
  assert.match(narrative, /Sales tanpa nama/)
  assert.match(narrative, /periode ini/)
  assert.match(narrative, /selisih/)
})

test('narasi tanpa indikator master tetap aman', () => {
  const computed = computeKpis({ capMax: '120', baseBonus: '5000000' }, [])
  const narrative = buildSummaryNarrative(
    { personName: 'Budi', period: 'Q2 2027', kpiNames: [] },
    computed,
  )
  assert.match(narrative, /Belum ada indikator yang diisi untuk Budi \(Q2 2027\)/)
  assert.match(narrative, /Total bobot indikator saat ini 0%/)
})

test('fakta ringkasan menyebut kontribusi skor terbesar dan capaian terendah', () => {
  const { target, computed } = defaultComputed(0)
  const facts = buildSummaryFacts(target, computed)
  const labels = facts.map((fact) => fact.label)
  assert.deepEqual(labels, ['Kontribusi skor terbesar', 'Capaian terendah', 'Kurang menuju optimal'])

  const strongest = facts[0].value
  assert.match(strongest, /Revenue \/ Omzet Penjualan/)
  assert.match(strongest, /36,80 poin/)
  assert.match(facts[2].value, /6,71 poin lagi/)

  const lowest = facts[1].value
  assert.match(lowest, /Akuisisi Klien Baru \(PO Baru\)/)
  assert.match(lowest, /75,0%/)
})

test('fakta ringkasan kosong saat belum ada indikator', () => {
  const computed = computeKpis({ capMax: '120', baseBonus: '5000000' }, [])
  assert.deepEqual(
    buildSummaryFacts({ personName: 'Budi', period: 'Q2 2027', kpiNames: [] }, computed),
    [],
  )
})

test('narasi dan fakta ringkasan menandai draft saat realisasi belum lengkap', () => {
  const computed = computeKpis(
    { capMax: '120', baseBonus: '5000000' },
    [{ id: 'k1', weight: '100', target: '100', actual: '' }],
  )
  const target = { personName: 'Budi', period: 'Q2 2027', kpiNames: ['Omzet'] }
  const narrative = buildSummaryNarrative(target, computed)
  assert.match(narrative, /^DRAFT:/)
  assert.match(narrative, /1 realisasi yang belum diisi/)
  assert.deepEqual(buildSummaryFacts(target, computed), [])
})
