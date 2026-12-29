import test from 'node:test'
import assert from 'node:assert/strict'
import {
  DEFAULT_KPIS,
  computeSheet,
  createDefaultSheet,
  effectiveCapMax,
  formatPercent,
  formatRupiah,
  formatWeightDelta,
  isValidSheet,
  parseNumber,
  parseStoredSheet,
  type KpiRow,
  type SheetState,
} from './kpi.ts'

function withKpis(kpis: Partial<KpiRow>[], meta: Partial<SheetState['meta']> = {}): SheetState {
  const base = createDefaultSheet()
  return {
    version: 1,
    meta: { ...base.meta, ...meta },
    kpis: kpis.map((kpi, index) => ({ ...DEFAULT_KPIS[0], id: 'k' + index, name: 'KPI ' + index, unit: 'Unit', weight: '0', target: '0', actual: '0', ...kpi })),
  }
}

test('data contoh menghasilkan skor 93,87% dan bonus Rp 4.693.333', () => {
  const result = computeSheet(createDefaultSheet())
  assert.equal(result.weightValid, true)
  assert.equal(result.totalWeight, 100)
  assert.equal(result.status, 'partial')
  assert.ok(Math.abs(result.finalScore - 93.86666666666666) < 1e-9)
  assert.equal(result.bonusAmount, 4693333)
  assert.equal(formatPercent(result.finalScore), '93,9%')
  assert.equal(formatPercent(result.finalScore, 2), '93,87%')
  assert.equal(formatRupiah(result.bonusAmount), 'Rp 4.693.333')
})

test('skor >= 100 optimal dengan multiplier skor/100 (bisa di atas 100%)', () => {
  const result = computeSheet(withKpis([
    { weight: '100', target: '100', actual: '120' },
  ]))
  assert.equal(result.status, 'optimal')
  assert.ok(Math.abs(result.finalScore - 120) < 1e-9)
  assert.ok(Math.abs(result.multiplier - 1.2) < 1e-9)
  assert.equal(result.bonusAmount, 6000000)
})

test('skor 85 sampai di bawah 100 memenuhi sebagian dan proporsional', () => {
  const result = computeSheet(withKpis([
    { weight: '100', target: '100', actual: '85' },
  ]))
  assert.equal(result.status, 'partial')
  assert.equal(result.bonusAmount, 4250000)
})

test('skor di bawah 85 tidak mendapat bonus', () => {
  const result = computeSheet(withKpis([
    { weight: '100', target: '100', actual: '84.99' },
  ]))
  assert.equal(result.status, 'below')
  assert.equal(result.bonusAmount, 0)
  assert.equal(result.multiplier, 0)
})

test('target 0 atau negatif tidak menghasilkan pembagian tak hingga', () => {
  const result = computeSheet(withKpis([
    { weight: '50', target: '0', actual: '10' },
    { weight: '50', target: '-5', actual: '10' },
  ]))
  assert.equal(result.rows[0].rawPct, 0)
  assert.equal(result.rows[1].rawPct, 0)
  assert.equal(result.finalScore, 0)
  assert.equal(Number.isFinite(result.finalScore), true)
})

test('batas maksimum membatasi capaian dan menandai baris yang terpotong', () => {
  const result = computeSheet(withKpis([
    { weight: '100', target: '100', actual: '150' },
  ], { capMax: '120' }))
  assert.equal(result.rows[0].rawPct, 150)
  assert.equal(result.rows[0].cappedPct, 120)
  assert.equal(result.rows[0].weightedScore, 120)
  assert.equal(result.rows[0].isCapped, true)
})

test('batas maksimum efektif dijepit 100-200 dan default 120 saat kosong', () => {
  assert.equal(effectiveCapMax(''), 120)
  assert.equal(effectiveCapMax('0'), 120)
  assert.equal(effectiveCapMax('50'), 100)
  assert.equal(effectiveCapMax('250'), 200)
  assert.equal(effectiveCapMax('125'), 125)
})

test('validasi total bobot dan selisih', () => {
  const invalid = computeSheet(withKpis([
    { weight: '40', target: '100', actual: '100' },
    { weight: '50', target: '100', actual: '100' },
  ]))
  assert.equal(invalid.weightValid, false)
  assert.equal(invalid.weightDelta, -10)
  assert.equal(formatWeightDelta(invalid.weightDelta), '−10%')

  const decimalValid = computeSheet(withKpis([
    { weight: '33.33', target: '100', actual: '100' },
    { weight: '33.33', target: '100', actual: '100' },
    { weight: '33.34', target: '100', actual: '100' },
  ]))
  assert.equal(decimalValid.weightValid, true)
  assert.equal(formatWeightDelta(decimalValid.weightDelta), '0%')
})

test('parseNumber menerima koma desimal, kosong, dan nilai tidak valid', () => {
  assert.equal(parseNumber('12,5'), 12.5)
  assert.equal(parseNumber('12.5'), 12.5)
  assert.equal(parseNumber(''), 0)
  assert.equal(parseNumber('abc'), 0)
  assert.equal(parseNumber(undefined), 0)
  assert.equal(parseNumber('1.000'), 1)
  assert.equal(parseNumber('1.000,5'), 1000.5)
})

test('parseStoredSheet memulihkan data rusak ke template standar', () => {
  assert.deepEqual(parseStoredSheet(null), createDefaultSheet())
  assert.deepEqual(parseStoredSheet('{rusak'), createDefaultSheet())
  assert.deepEqual(parseStoredSheet(JSON.stringify({ version: 99 })), createDefaultSheet())

  const restored = parseStoredSheet(JSON.stringify({
    version: 1,
    meta: { salesName: 'Tim Alpha', period: 'Q2 2027', capMax: '110', baseBonus: '7000000' },
    kpis: [{ id: 'a', name: 'Closing', unit: 'Deal', weight: 50, target: '10', actual: '9' }],
  }))
  assert.equal(restored.meta.salesName, 'Tim Alpha')
  assert.equal(restored.meta.capMax, '110')
  assert.equal(restored.kpis[0].weight, '50')
  assert.equal(restored.kpis[0].target, '10')
})

test('isValidSheet menerima lembar valid dan menolak payload rusak', () => {
  assert.equal(isValidSheet(createDefaultSheet()), true)
  assert.equal(isValidSheet(null), false)
  assert.equal(isValidSheet({ version: 2, meta: {}, kpis: [] }), false)
  const base = createDefaultSheet()
  assert.equal(isValidSheet({ ...base, meta: { ...base.meta, salesName: 42 } }), false)
  assert.equal(isValidSheet({ ...base, kpis: [{ ...base.kpis[0], weight: 40 }] }), false)
  assert.equal(isValidSheet({ ...base, kpis: [{ ...base.kpis[0], id: '' }] }), false)
  assert.equal(isValidSheet({ ...base, kpis: Array.from({ length: 101 }, (_, i) => ({ ...base.kpis[0], id: 'k' + i })) }), false)
})
