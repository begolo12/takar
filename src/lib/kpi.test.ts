import test from 'node:test'
import assert from 'node:assert/strict'
import {
  DEFAULT_SALES,
  MAX_SALES,
  computeKpis,
  computePerson,
  computeWorkspace,
  createDefaultWorkspace,
  createUniqueKpiName,
  createUniqueSalesName,
  effectiveCapMax,
  formatPercent,
  formatRupiah,
  formatWeightDelta,
  isValidLegacySheet,
  isValidWorkspace,
  masterWeightValid,
  parseNumber,
  parseNumericField,
  parseStoredWorkspace,
  validateMaster,
  validateSales,
  validateWorkspace,
  type MasterKpi,
  type Workspace,
  type WorkspaceMaster,
} from './kpi.ts'

function single(weight: string, target: string, actual: string, overrides: Partial<WorkspaceMaster> = {}) {
  const master: WorkspaceMaster = {
    period: 'Q1 2027',
    capMax: '120',
    baseBonus: '5000000',
    kpis: [{ id: 'k1', name: 'KPI', unit: 'Unit', weight, target }],
    ...overrides,
  }
  return computePerson(master, { id: 's1', name: 'Sales 1', actuals: { k1: actual } })
}

function workspaceWith(kpis: MasterKpi[], actuals: Record<string, string>): Workspace {
  return {
    version: 2,
    master: { period: 'Q1 2027', capMax: '120', baseBonus: '5000000', kpis },
    sales: [{ id: 's1', name: 'Sales 1', actuals }],
  }
}

test('data contoh menghasilkan skor dan insentif yang sama seperti rumus acuan', () => {
  const workspace = createDefaultWorkspace()
  const result = computeWorkspace(workspace)
  assert.equal(result.totalSales, 2)
  assert.equal(result.validSalesCount, 2)

  const andi = result.persons.find((item) => item.salesId === 'sales-andi')!.computed
  assert.equal(andi.weightValid, true)
  assert.equal(andi.totalWeight, 100)
  assert.equal(andi.status, 'partial')
  assert.ok(Math.abs(andi.finalScore - 93.86666666666666) < 1e-9)
  assert.equal(andi.bonusAmount, 4693333)
  assert.equal(formatPercent(andi.finalScore), '93,9%')
  assert.equal(formatPercent(andi.finalScore, 2), '93,87%')
  assert.equal(formatRupiah(andi.bonusAmount), 'Rp 4.693.333')

  const sari = result.persons.find((item) => item.salesId === 'sales-sari')!.computed
  assert.equal(sari.status, 'optimal')
  assert.ok(Math.abs(sari.finalScore - 107.63333333333334) < 1e-9)
  assert.equal(sari.bonusAmount, 5381667)

  assert.ok(Math.abs(result.averageScore - 100.75) < 1e-9)
  assert.equal(result.totalBonus, 10075000)
})

test('skor >= 100 optimal dengan multiplier skor/100 (bisa di atas 100%)', () => {
  const result = single('100', '100', '120')
  assert.equal(result.status, 'optimal')
  assert.ok(Math.abs(result.finalScore - 120) < 1e-9)
  assert.ok(Math.abs(result.multiplier - 1.2) < 1e-9)
  assert.equal(result.bonusAmount, 6000000)
})

test('skor 85 sampai di bawah 100 memenuhi sebagian dan proporsional', () => {
  const result = single('100', '100', '85')
  assert.equal(result.status, 'partial')
  assert.equal(result.bonusAmount, 4250000)
})

test('skor di bawah 85 tidak mendapat bonus', () => {
  const result = single('100', '100', '84.99')
  assert.equal(result.status, 'below')
  assert.equal(result.bonusAmount, 0)
  assert.equal(result.multiplier, 0)
})

test('target 0 atau negatif tidak menghasilkan pembagian tak hingga', () => {
  const workspace = workspaceWith(
    [
      { id: 'k1', name: 'A', unit: 'U', weight: '50', target: '0' },
      { id: 'k2', name: 'B', unit: 'U', weight: '50', target: '-5' },
    ],
    { k1: '10', k2: '10' },
  )
  const result = computeWorkspace(workspace).persons[0].computed
  assert.equal(result.rows[0].rawPct, 0)
  assert.equal(result.rows[1].rawPct, 0)
  assert.equal(result.finalScore, 0)
  assert.equal(Number.isFinite(result.finalScore), true)
})

test('batas maksimum membatasi capaian dan menandai baris yang terpotong', () => {
  const result = single('100', '100', '150', { capMax: '120' })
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

test('validasi total bobot master dan selisih', () => {
  const invalid = masterWeightValid([
    { id: 'k1', name: 'A', unit: 'U', weight: '40', target: '100' },
    { id: 'k2', name: 'B', unit: 'U', weight: '50', target: '100' },
  ])
  assert.equal(invalid.weightValid, false)
  assert.equal(invalid.weightDelta, -10)
  assert.equal(formatWeightDelta(invalid.weightDelta), '−10%')

  const decimalValid = masterWeightValid([
    { id: 'k1', name: 'A', unit: 'U', weight: '33.33', target: '100' },
    { id: 'k2', name: 'B', unit: 'U', weight: '33.33', target: '100' },
    { id: 'k3', name: 'C', unit: 'U', weight: '33.34', target: '100' },
  ])
  assert.equal(decimalValid.weightValid, true)
  assert.equal(formatWeightDelta(decimalValid.weightDelta), '0%')
})

test('computeKpis tanpa baris tetap aman (master kosong)', () => {
  const result = computeKpis({ capMax: '120', baseBonus: '5000000' }, [])
  assert.equal(result.rows.length, 0)
  assert.equal(result.finalScore, 0)
  assert.equal(result.bonusAmount, 0)
  assert.equal(result.weightValid, false)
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

test('parseStoredWorkspace memulihkan data rusak ke template standar', () => {
  assert.deepEqual(parseStoredWorkspace(null), createDefaultWorkspace())
  assert.deepEqual(parseStoredWorkspace('{rusak'), createDefaultWorkspace())
  assert.deepEqual(parseStoredWorkspace(JSON.stringify({ version: 99 })), createDefaultWorkspace())
})

test('parseStoredWorkspace memulihkan workspace v2 (longgar) dan membuang sisa realisasi yatim', () => {
  const restored = parseStoredWorkspace(
    JSON.stringify({
      version: 2,
      master: {
        period: 'Q2 2027',
        capMax: 110,
        baseBonus: 7000000,
        kpis: [{ id: 'k1', name: 'Closing', unit: 'Deal', weight: 100, target: '10' }],
      },
      sales: [{ id: 's1', name: 'Rina', actuals: { k1: 9, orphan: '5' } }],
    }),
  )
  assert.equal(restored.master.period, 'Q2 2027')
  assert.equal(restored.master.capMax, '110')
  assert.equal(restored.master.baseBonus, '7000000')
  assert.equal(restored.master.kpis[0].weight, '100')
  assert.equal(restored.sales[0].name, 'Rina')
  assert.deepEqual(restored.sales[0].actuals, { k1: '9' })
})

test('migrasi lembar v1 menjadi workspace v2 dengan satu sales', () => {
  const legacy = {
    version: 1,
    meta: { salesName: 'Tim Alpha', period: 'Q2 2027', capMax: '110', baseBonus: '7000000' },
    kpis: [
      { id: 'a', name: 'Closing', unit: 'Deal', weight: '100', target: '10', actual: '9' },
    ],
  }
  assert.equal(isValidLegacySheet(legacy), true)
  const restored = parseStoredWorkspace(JSON.stringify(legacy))
  assert.equal(restored.version, 2)
  assert.equal(restored.master.period, 'Q2 2027')
  assert.equal(restored.master.capMax, '110')
  assert.equal(restored.master.kpis.length, 1)
  assert.deepEqual(restored.master.kpis[0], {
    id: 'a',
    name: 'Closing',
    unit: 'Deal',
    weight: '100',
    target: '10',
  })
  assert.equal(restored.sales.length, 1)
  assert.equal(restored.sales[0].name, 'Tim Alpha')
  assert.equal(restored.sales[0].actuals.a, '9')

  const computed = computeWorkspace(restored).persons[0].computed
  assert.equal(computed.weightValid, true)
  assert.ok(Math.abs(computed.finalScore - 90) < 1e-9)
  assert.equal(computed.bonusAmount, 6300000)
})

test('isValidWorkspace menerima workspace valid dan menolak payload rusak', () => {
  assert.equal(isValidWorkspace(createDefaultWorkspace()), true)
  assert.equal(isValidWorkspace(null), false)
  assert.equal(isValidWorkspace({ version: 1, meta: {}, kpis: [] }), false)

  const base = createDefaultWorkspace()
  assert.equal(
    isValidWorkspace({ ...base, master: { ...base.master, period: 42 } }),
    false,
  )
  assert.equal(
    isValidWorkspace({ ...base, master: { ...base.master, kpis: [{ ...base.master.kpis[0], weight: 40 }] } }),
    false,
  )
  assert.equal(
    isValidWorkspace({ ...base, master: { ...base.master, kpis: [{ ...base.master.kpis[0], id: '' }] } }),
    false,
  )
  const dupKpi = { ...base.master.kpis[0] }
  assert.equal(
    isValidWorkspace({ ...base, master: { ...base.master, kpis: [dupKpi, { ...dupKpi }] } }),
    false,
  )
  const firstSales = base.sales[0]
  assert.equal(
    isValidWorkspace({
      ...base,
      sales: [{ ...firstSales, actuals: { ...firstSales.actuals, orphan: '1' } }],
    }),
    false,
  )
  assert.equal(
    isValidWorkspace({ ...base, sales: [{ ...firstSales, actuals: { 'kpi-revenue': 460 } }] }),
    false,
  )
  assert.equal(
    isValidWorkspace({
      ...base,
      sales: Array.from({ length: MAX_SALES + 1 }, (_, index) => ({
        id: `s-${index}`,
        name: `Sales ${index}`,
        actuals: {},
      })),
    }),
    false,
  )
  assert.equal(
    isValidWorkspace({
      ...base,
      master: {
        ...base.master,
        kpis: Array.from({ length: 101 }, (_, index) => ({
          ...base.master.kpis[0],
          id: `k-${index}`,
        })),
      },
    }),
    false,
  )
})

test('DEFAULT_SALES contoh konsisten mengikuti master KPI', () => {
  const workspace = createDefaultWorkspace()
  const ids = new Set(workspace.master.kpis.map((kpi) => kpi.id))
  for (const person of DEFAULT_SALES) {
    for (const key of Object.keys(person.actuals)) {
      assert.equal(ids.has(key), true)
    }
  }
})

test('parseNumericField membedakan kosong, tidak valid, negatif, dan nol', () => {
  assert.equal(parseNumericField(''), null)
  assert.equal(parseNumericField('   '), null)
  assert.equal(parseNumericField('abc'), null)
  assert.equal(parseNumericField('-5'), null)
  assert.equal(parseNumericField('12,5'), 12.5)
  assert.equal(parseNumericField('1.000,5'), 1000.5)
  assert.equal(parseNumericField('0'), 0)
})

test('realisasi kosong ditandai belum diisi, bukan sama dengan nol', () => {
  const result = computeKpis(
    { capMax: '120', baseBonus: '5000000' },
    [
      { id: 'k1', weight: '50', target: '100', actual: '' },
      { id: 'k2', weight: '50', target: '100', actual: '0' },
    ],
  )
  assert.equal(result.weightValid, true)
  assert.equal(result.dataComplete, false)
  assert.deepEqual(result.missingKpiIds, ['k1'])
  assert.deepEqual(result.invalidKpiIds, [])
  assert.equal(result.rows[0].actualMissing, true)
  assert.equal(result.rows[0].actualInvalid, false)
  assert.equal(result.rows[1].actualMissing, false)
  assert.equal(result.rows[1].actualInvalid, false)

  const invalid = computeKpis(
    { capMax: '120', baseBonus: '5000000' },
    [{ id: 'k1', weight: '100', target: '100', actual: '-5' }],
  )
  assert.equal(invalid.rows[0].actualInvalid, true)
  assert.equal(invalid.dataComplete, false)
  assert.deepEqual(invalid.invalidKpiIds, ['k1'])
})

test('validateMaster menerima template valid dan menolak aturan yang dilanggar', () => {
  const base = createDefaultWorkspace().master
  const valid = validateMaster(base)
  assert.equal(valid.valid, true)
  assert.equal(valid.issues.length, 0)
  assert.equal(valid.rows['kpi-revenue'], undefined)

  const blankPeriod = validateMaster({ ...base, period: '  ' })
  assert.equal(blankPeriod.periodValid, false)
  assert.equal(blankPeriod.valid, false)
  assert.ok(blankPeriod.issues.some((issue) => issue.code === 'period-missing'))

  const zeroBonus = validateMaster({ ...base, baseBonus: '0' })
  assert.equal(zeroBonus.bonusValid, false)
  assert.ok(zeroBonus.issues.some((issue) => issue.code === 'bonus-invalid'))

  const emptyKpis = validateMaster({ ...base, kpis: [] })
  assert.equal(emptyKpis.valid, false)
  assert.ok(emptyKpis.issues.some((issue) => issue.code === 'master-empty'))

  const duplicateNames = validateMaster({
    ...base,
    kpis: [
      { ...base.kpis[0], weight: '50' },
      { ...base.kpis[1], name: base.kpis[0].name.toUpperCase(), weight: '50' },
    ],
  })
  assert.equal(duplicateNames.valid, false)
  assert.equal(duplicateNames.rows[base.kpis[0].id]?.name, 'duplicate')
  assert.equal(duplicateNames.rows[base.kpis[1].id]?.name, 'duplicate')
  assert.ok(duplicateNames.issues.some((issue) => issue.code === 'kpi-name-duplicate'))

  const invalidRow = validateMaster({
    ...base,
    kpis: [{ id: 'k1', name: ' ', unit: '', weight: '0', target: '0' }],
  })
  assert.equal(invalidRow.valid, false)
  assert.deepEqual(invalidRow.rows.k1, {
    name: 'missing',
    unit: true,
    weight: true,
    target: true,
  })
  assert.ok(invalidRow.issues.some((issue) => issue.code === 'kpi-weight-total'))

  const wrongTotal = validateMaster({
    ...base,
    kpis: [
      { ...base.kpis[0], weight: '60' },
      { ...base.kpis[1], weight: '30' },
    ],
  })
  assert.equal(wrongTotal.weight.weightValid, false)
  assert.ok(wrongTotal.issues.some((issue) => issue.code === 'kpi-weight-total'))
})

test('validateSales mewajibkan nama unik dan seluruh realisasi terisi angka >= 0', () => {
  const workspace = createDefaultWorkspace()
  const master = workspace.master
  const valid = validateSales(master, workspace.sales)
  assert.equal(valid.valid, true)
  assert.equal(valid.persons['sales-andi'].valid, true)

  const fullActuals = { ...workspace.sales[0].actuals }
  const zeroActuals = Object.fromEntries(
    master.kpis.map((kpi) => [kpi.id, '0']),
  )

  const zeroFilled = validateSales(master, [
    { id: 's-zero', name: 'Nol', actuals: zeroActuals },
  ])
  assert.equal(zeroFilled.valid, true)
  assert.deepEqual(zeroFilled.persons['s-zero'].missingKpiIds, [])

  const missing = validateSales(master, [
    { id: 's-miss', name: 'Kurang', actuals: { 'kpi-revenue': '10' } },
  ])
  assert.equal(missing.valid, false)
  assert.equal(missing.persons['s-miss'].valid, false)
  assert.equal(missing.persons['s-miss'].missingKpiIds.length, master.kpis.length - 1)
  assert.ok(missing.issues.some((issue) => issue.code === 'actual-missing'))

  const invalidValue = validateSales(master, [
    { id: 's-bad', name: 'Bad', actuals: { ...fullActuals, 'kpi-revenue': '-5' } },
  ])
  assert.equal(invalidValue.valid, false)
  assert.deepEqual(invalidValue.persons['s-bad'].invalidKpiIds, ['kpi-revenue'])
  assert.ok(invalidValue.issues.some((issue) => issue.code === 'actual-invalid'))

  const duplicateNames = validateSales(master, [
    { id: 's-1', name: 'Andi Pratama', actuals: { ...fullActuals } },
    { id: 's-2', name: '  andi   pratama ', actuals: { ...fullActuals } },
  ])
  assert.equal(duplicateNames.valid, false)
  assert.equal(duplicateNames.persons['s-1'].nameIssue, 'duplicate')
  assert.ok(duplicateNames.issues.some((issue) => issue.code === 'sales-name-duplicate'))

  const blankName = validateSales(master, [
    { id: 's-blank', name: '   ', actuals: { ...fullActuals } },
  ])
  assert.equal(blankName.valid, false)
  assert.equal(blankName.persons['s-blank'].nameIssue, 'missing')
  assert.ok(blankName.issues.some((issue) => issue.code === 'sales-name-missing'))

  const noSales = validateSales(master, [])
  assert.equal(noSales.valid, false)
  assert.ok(noSales.issues.some((issue) => issue.code === 'sales-empty'))
})

test('validateWorkspace menggabungkan aturan master dan sales', () => {
  const workspace = createDefaultWorkspace()
  assert.equal(validateWorkspace(workspace).valid, true)

  const broken = {
    ...workspace,
    master: { ...workspace.master, period: '' },
    sales: [{ id: 's1', name: 'Andi', actuals: {} }],
  }
  const result = validateWorkspace(broken)
  assert.equal(result.valid, false)
  assert.equal(result.master.valid, false)
  assert.equal(result.sales.valid, false)
  assert.ok(result.issues.some((issue) => issue.code === 'period-missing'))
  assert.ok(result.issues.some((issue) => issue.code === 'actual-missing'))
})

test('createUniqueSalesName dan createUniqueKpiName menghindari nama ganda', () => {
  assert.equal(createUniqueSalesName([]), 'Sales 1')
  assert.equal(
    createUniqueSalesName([
      { id: 's1', name: 'Andi', actuals: {} },
      { id: 's2', name: 'Sari', actuals: {} },
    ]),
    'Sales 3',
  )
  assert.equal(
    createUniqueSalesName([
      { id: 's1', name: 'Sales 2', actuals: {} },
      { id: 's2', name: 'Sari', actuals: {} },
      { id: 's3', name: 'Budi', actuals: {} },
    ]),
    'Sales 4',
  )
  assert.equal(
    createUniqueSalesName([
      { id: 's1', name: 'Sales 2', actuals: {} },
      { id: 's2', name: 'Sales 3', actuals: {} },
      { id: 's3', name: 'Budi', actuals: {} },
    ]),
    'Sales 4',
  )
  assert.equal(createUniqueKpiName([]), 'Indikator baru')
  const existing: MasterKpi = { id: 'k1', name: 'Indikator baru', unit: 'Unit', weight: '100', target: '1' }
  assert.equal(createUniqueKpiName([existing]), 'Indikator baru 2')
  assert.equal(
    createUniqueKpiName([existing, { ...existing, id: 'k2', name: 'indikator baru 2' }]),
    'Indikator baru 3',
  )
})
