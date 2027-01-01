import test from 'node:test'
import assert from 'node:assert/strict'
import {
  DEFAULT_PAYOUT_POLICY,
  DEFAULT_ROLE_WEIGHTS,
  DEFAULT_SALES,
  MAX_SALES,
  benefitCurveMultiplier,
  buildManagerRollups,
  computeKpis,
  computePerson,
  computeWorkspace,
  createDefaultWorkspace,
  createUniqueKpiName,
  createUniqueSalesCode,
  createUniqueSalesName,
  defaultProrateForKind,
  effectiveCapMax,
  finalizePeriod,
  formatPercent,
  formatRupiah,
  formatWeightDelta,
  isIntegerNumeric,
  isValidLegacySheet,
  isValidWorkspace,
  isValidWorkspaceV2,
  isValidWorkspaceV3,
  isValidWorkspaceV4,
  lockPeriod,
  markEditedAfterFinal,
  masterWeightValid,
  migrateWorkspaceV3,
  migrateWorkspaceV4,
  normalizePayoutPolicy,
  normalizeRoleWeights,
  parseNumber,
  parseNumericField,
  parseStoredWorkspace,
  roleWeightedAverage,
  unlockPeriod,
  validateMaster,
  validateSales,
  validateWorkspace,
  type MasterKpi,
  type SalesPerson,
  type Workspace,
  type WorkspaceMaster,
} from './kpi.ts'

function testKpi(overrides: Partial<MasterKpi> & Pick<MasterKpi, 'id'>): MasterKpi {
  const kind = overrides.kind ?? 'decimal'
  return {
    name: 'KPI',
    unit: 'Unit',
    kind,
    direction: 'higher',
    gate: 'none',
    gateMinPct: '',
    weight: '0',
    target: '10',
    prorate: defaultProrateForKind(kind),
    ...overrides,
  }
}

function testSales(overrides: Partial<SalesPerson> & Pick<SalesPerson, 'id'>): SalesPerson {
  return {
    name: 'Sales 1',
    code: 'SLS-T1',
    role: 'manager',
    parentId: '',
    targetFactor: '1',
    actuals: {},
    ...overrides,
  }
}

function single(weight: string, target: string, actual: string, overrides: Partial<WorkspaceMaster> = {}) {
  const master: WorkspaceMaster = {
    period: 'Q1 2027',
    capMax: '120',
    baseBonus: '5000000',
    payout: { ...DEFAULT_PAYOUT_POLICY },
    roleWeights: { ...DEFAULT_ROLE_WEIGHTS },
    kpis: [testKpi({ id: 'k1', weight, target })],
    ...overrides,
  }
  return computePerson(master, testSales({ id: 's1', actuals: { k1: actual } }))
}

function workspaceWith(kpis: MasterKpi[], actuals: Record<string, string>): Workspace {
  return {
    version: 5,
    master: {
      period: 'Q1 2027',
      capMax: '120',
      baseBonus: '5000000',
      payout: { ...DEFAULT_PAYOUT_POLICY },
      roleWeights: { ...DEFAULT_ROLE_WEIGHTS },
      kpis,
    },
    sales: [testSales({ id: 's1', actuals })],
    periodStatus: 'draft',
    auditLog: [],
    lockSnapshot: null,
  }
}

test('data contoh v5: kurva kontinu, linkage hierarki, diminishing return, dan gate yang lulus', () => {
  const workspace = createDefaultWorkspace()
  const result = computeWorkspace(workspace)
  assert.equal(workspace.version, 5)
  assert.equal(workspace.periodStatus, 'draft')
  assert.equal(result.totalSales, 3)
  assert.equal(result.validSalesCount, 3)
  assert.equal(result.finalSalesCount, 3)

  const maya = result.persons.find((item) => item.salesId === 'sales-maya')!.computed
  assert.equal(maya.status, 'optimal')
  assert.ok(Math.abs(maya.finalScore - 101.2583333333) < 1e-9)
  assert.ok(Math.abs(maya.personalMultiplier - 1.0125833333) < 1e-9)
  assert.ok(Math.abs(maya.teamScore! - 97.6770833333) < 1e-9)
  assert.ok(Math.abs(maya.teamMultiplier! - 0.8451388889) < 1e-9)
  assert.equal(maya.accountabilityPct, 30)
  assert.ok(Math.abs(maya.multiplier - 0.96235) < 1e-9)
  assert.equal(maya.bonusAmount, 4811750)
  assert.deepEqual(maya.gateFailedCriticalIds, [])
  assert.deepEqual(maya.gateFailedRequiredIds, [])

  const andi = result.persons.find((item) => item.salesId === 'sales-andi')!.computed
  assert.equal(andi.weightValid, true)
  assert.equal(andi.totalWeight, 100)
  assert.equal(andi.status, 'partial')
  assert.ok(Math.abs(andi.finalScore - 93.29166666666667) < 1e-9)
  assert.ok(Math.abs(andi.linearScore - 93.86666666666666) < 1e-9)
  // Kurva kontinu dari ambang 85: (93,2917-85)/15 = 0,5528 personal.
  assert.ok(Math.abs(andi.personalMultiplier - 0.5527777777777778) < 1e-9)
  assert.ok(Math.abs(andi.teamScore! - 103.81666666666666) < 1e-9)
  assert.equal(andi.accountabilityPct, 20)
  assert.ok(Math.abs(andi.multiplier - 0.6498555555555556) < 1e-9)
  assert.equal(andi.bonusAmount, 3249278)
  assert.equal(formatPercent(andi.finalScore), '93,3%')
  assert.equal(formatPercent(andi.finalScore, 2), '93,29%')
  assert.equal(formatRupiah(andi.bonusAmount), 'Rp 3.249.278')
  assert.deepEqual(andi.gateFailedCriticalIds, [])
  assert.deepEqual(andi.gateFailedRequiredIds, [])

  const sari = result.persons.find((item) => item.salesId === 'sales-sari')!.computed
  assert.equal(sari.status, 'optimal')
  assert.ok(Math.abs(sari.finalScore - 103.8166666667) < 1e-9)
  assert.equal(sari.accountabilityPct, 0)
  assert.equal(sari.teamScore, null)
  assert.equal(sari.bonusAmount, 5190833)

  // Rata-rata polos 99,4556%; rata-rata tertimbang peran 40/35/25 = 99,1096%.
  assert.ok(Math.abs(result.averageScore - 99.45555555555556) < 1e-9)
  assert.ok(Math.abs(result.weightedAverageScore - 99.10958333333333) < 1e-9)
  assert.equal(result.totalBonus, 13251861)
  assert.equal(result.finalAverageScore, result.averageScore)
  assert.equal(result.finalTotalBonus, result.totalBonus)
  assert.equal(result.statusCounts.optimal, 2)
  assert.equal(result.statusCounts.partial, 1)
})

test('kurva benefit sepenuhnya kontinu tanpa loncatan di ambang (lantai 0)', () => {
  const payout = normalizePayoutPolicy(undefined)
  assert.equal(payout.benefitFloorPct, 0)
  assert.equal(benefitCurveMultiplier(84.99, payout), 0)
  assert.equal(benefitCurveMultiplier(85, payout), 0)
  assert.ok(Math.abs(benefitCurveMultiplier(85.1, payout) - 0.1 / 15) < 1e-9)
  assert.ok(Math.abs(benefitCurveMultiplier(92.5, payout) - 0.5) < 1e-9)
  assert.equal(benefitCurveMultiplier(100, payout), 1)
  assert.ok(Math.abs(benefitCurveMultiplier(84.99, payout) - benefitCurveMultiplier(85.01, payout)) < 0.001)
  // Lantai benefit menaikkan titik awal kurva bila kebijakan disetel.
  const floored = normalizePayoutPolicy({ ...DEFAULT_PAYOUT_POLICY, benefitFloorPct: '40' })
  assert.equal(benefitCurveMultiplier(85, floored), 0.4)
  assert.ok(Math.abs(benefitCurveMultiplier(85.01, floored) - (0.4 + (0.01 / 15) * 0.6)) < 1e-9)
})

test('tier gate berjenjang: gagal tipis dibatasi ringan, gagal berat ditahan penuh', () => {
  const workspace = createDefaultWorkspace()
  const withActual = (salesId: string, kpiId: string, value: string) => ({
    ...workspace,
    sales: workspace.sales.map((person) =>
      person.id === salesId ? { ...person, actuals: { ...person.actuals, [kpiId]: value } } : person,
    ),
  })
  // Maya collection 70/90 = capaian 77,8% vs gate kritis 80% -> severity 0,972 -> tier cap 10%.
  // Linkage tim tidak boleh menembus cap gate personal.
  const mayaGated = computeWorkspace(withActual('sales-maya', 'kpi-collection', '70'))
  const maya = mayaGated.persons.find((item) => item.salesId === 'sales-maya')!.computed
  assert.deepEqual(maya.gateFailedCriticalIds, ['kpi-collection'])
  assert.equal(maya.gateCapMultiplier, 0.1)
  assert.equal(maya.multiplier, 0.1)
  assert.equal(maya.bonusAmount, 500000)
  assert.ok(maya.punishmentReasons.some((r) => r.includes('hasil gabungan') || r.includes('dibatasi cap gate')))
})

test('linkage hierarki tidak memberi bonus bila multiplier personal nol', () => {
  const workspace = createDefaultWorkspace()
  const weakManager: Workspace = {
    ...workspace,
    sales: workspace.sales.map((person) =>
      person.id === 'sales-maya'
        ? { ...person, actuals: Object.fromEntries(Object.keys(person.actuals).map((id) => [id, '0'])) }
        : person,
    ),
  }
  const result = computeWorkspace(weakManager)
  const maya = result.persons.find((item) => item.salesId === 'sales-maya')!.computed
  assert.equal(maya.personalMultiplier, 0)
  assert.equal(maya.multiplier, 0)
  assert.equal(maya.bonusAmount, 0)
  assert.equal(maya.teamScore, null)
})

test('bobot peran Manager > SPV > Staff dipakai pada rata-rata level, bukan per kepala', () => {
  // Dua staff tidak mengencerkan bobot manager: rata-rata tiap level dulu, baru dibobot.
  const entries = [
    { role: 'manager' as const, score: 100 },
    { role: 'spv' as const, score: 80 },
    { role: 'staff' as const, score: 40 },
    { role: 'staff' as const, score: 60 },
  ]
  const weighted = roleWeightedAverage(entries, { ...DEFAULT_ROLE_WEIGHTS })
  // 0,40*100 + 0,35*80 + 0,25*50 = 80,5 (rata-rata per kepala akan 70)
  assert.equal(weighted, 80.5)
  assert.deepEqual(normalizeRoleWeights(undefined), { manager: 40, spv: 35, staff: 25 })
  assert.equal(roleWeightedAverage([], undefined), null)
})

test('validasi bobot peran menuntut total 100% dan urutan Manager > SPV > Staff', () => {
  const base = createDefaultWorkspace().master
  assert.equal(validateMaster(base).roleWeightsValid, true)

  const wrongOrder = validateMaster({ ...base, roleWeights: { manager: '25', spv: '35', staff: '40' } })
  assert.equal(wrongOrder.roleWeightsValid, false)
  assert.equal(wrongOrder.valid, false)
  assert.ok(wrongOrder.issues.some((issue) => issue.code === 'role-weights-invalid'))

  const wrongTotal = validateMaster({ ...base, roleWeights: { manager: '50', spv: '30', staff: '10' } })
  assert.equal(wrongTotal.roleWeightsValid, false)

  const zeroLevel = validateMaster({ ...base, roleWeights: { manager: '60', spv: '40', staff: '0' } })
  assert.equal(zeroLevel.roleWeightsValid, false)
})

test('hierarki wajib Manager → SPV → Staff: atasan hilang/salah level ditolak', () => {
  const workspace = createDefaultWorkspace()
  const master = workspace.master
  const fullActuals = { ...workspace.sales[0].actuals }
  const manager = testSales({ id: 'm1', name: 'Mgr', code: 'MGR-T1', role: 'manager', parentId: '', actuals: { ...fullActuals } })
  const spv = testSales({ id: 'sp1', name: 'Spv', code: 'SPV-T1', role: 'spv', parentId: 'm1', actuals: { ...fullActuals } })
  const staff = testSales({ id: 'st1', name: 'Stf', code: 'STF-T1', role: 'staff', parentId: 'sp1', actuals: { ...fullActuals } })

  const valid = validateSales(master, [manager, spv, staff])
  assert.equal(valid.valid, true)

  const spvNoParent = validateSales(master, [manager, { ...spv, parentId: '' }, staff])
  assert.equal(spvNoParent.valid, false)
  assert.equal(spvNoParent.persons['sp1'].managerIssue, 'missing')
  assert.ok(spvNoParent.issues.some((issue) => issue.code === 'sales-manager-missing'))

  // Staff langsung di bawah Manager dilarang: harus lewat SPV.
  const staffUnderManager = validateSales(master, [manager, spv, { ...staff, parentId: 'm1' }])
  assert.equal(staffUnderManager.persons['st1'].managerIssue, 'invalid')
  assert.ok(staffUnderManager.issues.some((issue) => issue.code === 'sales-manager-invalid'))

  // SPV di bawah Staff juga salah level.
  const spvUnderStaff = validateSales(master, [manager, { ...spv, parentId: 'st1' }, staff])
  assert.equal(spvUnderStaff.persons['sp1'].managerIssue, 'invalid')

  // Manager dengan atasan ditolak.
  const managerWithParent = validateSales(master, [{ ...manager, parentId: 'sp1' }, spv, staff])
  assert.equal(managerWithParent.persons['m1'].managerIssue, 'invalid')

  // Atasan tidak terdaftar ditolak.
  const ghostParent = validateSales(master, [manager, { ...spv, parentId: 'tidak-ada' }, staff])
  assert.equal(ghostParent.persons['sp1'].managerIssue, 'invalid')
})

test('rekap per manager menjumlahkan subtree dan memakai skor tertimbang level', () => {
  const workspace = createDefaultWorkspace()
  const computed = computeWorkspace(workspace)
  const computedMap = new Map(computed.persons.map((item) => [item.salesId, item.computed]))
  const rollups = buildManagerRollups(workspace, computedMap, validateWorkspace(workspace))
  assert.equal(rollups.length, 1)
  const rollup = rollups[0]
  assert.equal(rollup.managerName, 'Maya Anggraini')
  assert.equal(rollup.directSpvCount, 1)
  assert.equal(rollup.directStaffCount, 0)
  assert.equal(rollup.descendantCount, 2)
  assert.equal(rollup.finalCount, 3)
  assert.equal(rollup.totalBonus, 13251861)
  assert.equal(rollup.optimalCount, 2)
  assert.equal(rollup.partialCount, 1)
  assert.ok(rollup.weightedScore !== null && Math.abs(rollup.weightedScore - 99.10958333333333) < 1e-9)
  assert.ok(Math.abs(rollup.levelAverages.manager.average! - 101.25833333333333) < 1e-9)
  assert.ok(Math.abs(rollup.levelAverages.spv.average! - 93.29166666666667) < 1e-9)
  assert.ok(Math.abs(rollup.levelAverages.staff.average! - 103.8166666667) < 1e-9)
})

test('migrasi v3 ke v4 memberi peran staff dan bobot peran default', () => {
  const v3: Parameters<typeof migrateWorkspaceV3>[0] = {
    version: 3,
    master: {
      period: 'Q1 2027',
      capMax: '120',
      baseBonus: '5000000',
      payout: { ...DEFAULT_PAYOUT_POLICY },
      kpis: [
        { id: 'k1', name: 'Closing', unit: 'Deal', kind: 'count', direction: 'higher', gate: 'none', gateMinPct: '', weight: '100', target: '10' },
      ],
    },
    sales: [{ id: 's1', name: 'Rina', code: 'SLS-009', targetFactor: '1', actuals: { k1: '9' } }],
  }
  assert.equal(isValidWorkspaceV3(v3), true)
  const migrated = migrateWorkspaceV3(v3)
  assert.equal(migrated.version, 5)
  assert.deepEqual(migrated.master.roleWeights, { manager: '40', spv: '35', staff: '25' })
  assert.equal(migrated.sales[0].role, 'staff')
  assert.equal(migrated.sales[0].parentId, '')
  assert.equal(migrated.sales[0].code, 'SLS-009')
})

test('migrasi v4 ke v5 memberi prorata terinferensi, kebijakan baru default, dan status draft', () => {
  const v4 = {
    version: 4 as const,
    master: {
      period: 'Q1 2027',
      capMax: '120',
      baseBonus: '5000000',
      payout: {
        bonusThresholdPct: '85',
        maxMultiplierPct: '120',
        overTargetFactorPct: '50',
        requiredGateCapPct: '50',
      },
      roleWeights: { manager: '40', spv: '35', staff: '25' },
      kpis: [
        { id: 'k1', name: 'Revenue', unit: 'Rp Juta', kind: 'money' as const, direction: 'higher' as const, gate: 'critical' as const, gateMinPct: '70', weight: '60', target: '500' },
        { id: 'k2', name: 'GPM', unit: '%', kind: 'percent' as const, direction: 'higher' as const, gate: 'required' as const, gateMinPct: '80', weight: '40', target: '20' },
      ],
    },
    sales: [
      { id: 's1', name: 'Rina', code: 'MGR-010', role: 'manager' as const, parentId: '', targetFactor: '1', actuals: { k1: '500', k2: '20' } },
    ],
  }
  assert.equal(isValidWorkspaceV4(v4), true)
  const migrated = migrateWorkspaceV4(v4)
  assert.equal(migrated.version, 5)
  assert.equal(migrated.master.payout.benefitFloorPct, '0')
  assert.equal(migrated.master.payout.managerAccountabilityPct, '30')
  assert.equal(migrated.master.payout.spvAccountabilityPct, '20')
  assert.equal(migrated.master.kpis[0].prorate, true)
  assert.equal(migrated.master.kpis[1].prorate, false)
  assert.equal(migrated.periodStatus, 'draft')
  assert.deepEqual(migrated.auditLog, [])
  assert.equal(migrated.lockSnapshot, null)
  assert.equal(migrated.sales[0].role, 'manager')
  // Payload v5 tanpa prorate atau dengan status periode asing ditolak validator struktural.
  const missingProrate = {
    ...migrated,
    master: {
      ...migrated.master,
      kpis: migrated.master.kpis.map((kpi, i) => (i === 0 ? ({ ...kpi, prorate: undefined } as never) : kpi)),
    },
  }
  assert.equal(isValidWorkspace(missingProrate), false)
  assert.equal(isValidWorkspace({ ...migrated, periodStatus: 'x' }), false)
})

test('validasi master menolak prorata pada persen dan rentang kebijakan baru', () => {
  const base = createDefaultWorkspace().master
  const badProrate = validateMaster({
    ...base,
    kpis: base.kpis.map((kpi) => (kpi.id === 'kpi-gpm' ? { ...kpi, prorate: true } : kpi)),
  })
  assert.equal(badProrate.valid, false)
  assert.equal(badProrate.rows['kpi-gpm']?.prorate, true)
  assert.ok(badProrate.issues.some((issue) => issue.code === 'kpi-prorate-invalid'))

  const badFloor = validateMaster({ ...base, payout: { ...base.payout, benefitFloorPct: '41' } })
  assert.equal(badFloor.payoutValid, false)
  const badAccountability = validateMaster({
    ...base,
    payout: { ...base.payout, managerAccountabilityPct: '51' },
  })
  assert.equal(badAccountability.payoutValid, false)
  assert.ok(badAccountability.issues.some((issue) => issue.code === 'payout-invalid'))
})

test('transisi status periode Draft -> Final -> Terkunci dengan snapshot dan audit', () => {
  const at = '2027-01-15T08:00:00.000Z'
  const draft = createDefaultWorkspace()
  assert.equal(lockPeriod(draft, at).periodStatus, 'draft')

  const finalized = finalizePeriod(draft, at)
  assert.equal(finalized.periodStatus, 'final')
  assert.equal(finalized.auditLog.length, 1)
  assert.equal(finalized.auditLog[0].action, 'finalized')
  assert.equal(finalized.auditLog[0].at, at)

  const edited = markEditedAfterFinal(finalized, at)
  assert.equal(edited.periodStatus, 'draft')
  assert.equal(edited.auditLog.length, 2)
  assert.equal(edited.auditLog[1].action, 'edited-after-final')

  const locked = lockPeriod(finalized, at)
  assert.equal(locked.periodStatus, 'locked')
  assert.equal(locked.lockSnapshot?.at, at)
  assert.equal(locked.lockSnapshot?.finalSalesCount, 3)
  assert.equal(locked.lockSnapshot?.finalTotalBonus, 13251861)
  assert.ok(locked.auditLog.some((entry) => entry.action === 'locked'))

  const unlocked = unlockPeriod(locked, at)
  assert.equal(unlocked.periodStatus, 'final')
  assert.ok(unlocked.auditLog.some((entry) => entry.action === 'unlocked'))
  // Mengubah draft biasa tidak menambah audit.
  assert.equal(markEditedAfterFinal(draft, at).auditLog.length, 0)
})

test('poin di atas target bernilai 50% (diminishing return) dan multiplier tetap dibawah cap', () => {
  const result = single('100', '100', '120')
  assert.equal(result.status, 'optimal')
  assert.equal(result.rows[0].rawPct, 120)
  assert.equal(result.rows[0].effectivePct, 110)
  assert.ok(Math.abs(result.finalScore - 110) < 1e-9)
  assert.ok(Math.abs(result.multiplier - 1.1) < 1e-9)
  assert.equal(result.bonusAmount, 5500000)
})

test('kurva benefit kontinu: tepat di ambang bonus nol, menanjak linear menuju 100 di skor 100', () => {
  const atThreshold = single('100', '100', '85')
  assert.equal(atThreshold.multiplier, 0)
  assert.equal(atThreshold.bonusAmount, 0)
  assert.equal(atThreshold.status, 'below')

  const mid = single('100', '100', '92.5')
  assert.equal(mid.status, 'partial')
  assert.equal(mid.multiplier, 0.5)
  assert.equal(mid.bonusAmount, 2500000)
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
      { id: 'k1', name: 'A', unit: 'U', weight: '50', target: '0', kind: 'decimal', direction: 'higher', gate: 'none', gateMinPct: '', prorate: false },
      { id: 'k2', name: 'B', unit: 'U', weight: '50', target: '-5', kind: 'decimal', direction: 'higher', gate: 'none', gateMinPct: '', prorate: false },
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
  assert.equal(result.rows[0].effectivePct, 110)
  assert.ok(Math.abs(result.rows[0].weightedScore - 110) < 1e-9)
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
    { id: 'k1', name: 'A', unit: 'U', weight: '40', target: '100', kind: 'decimal', direction: 'higher', gate: 'none', gateMinPct: '', prorate: false },
    { id: 'k2', name: 'B', unit: 'U', weight: '50', target: '100', kind: 'decimal', direction: 'higher', gate: 'none', gateMinPct: '', prorate: false },
  ])
  assert.equal(invalid.weightValid, false)
  assert.equal(invalid.weightDelta, -10)
  assert.equal(formatWeightDelta(invalid.weightDelta), '−10%')

  const decimalValid = masterWeightValid([
    { id: 'k1', name: 'A', unit: 'U', weight: '33.33', target: '100', kind: 'decimal', direction: 'higher', gate: 'none', gateMinPct: '', prorate: false },
    { id: 'k2', name: 'B', unit: 'U', weight: '33.33', target: '100', kind: 'decimal', direction: 'higher', gate: 'none', gateMinPct: '', prorate: false },
    { id: 'k3', name: 'C', unit: 'U', weight: '33.34', target: '100', kind: 'decimal', direction: 'higher', gate: 'none', gateMinPct: '', prorate: false },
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
      sales: [{ id: 's1', name: 'Rina', code: 'SLS-T2', role: 'manager', parentId: '', targetFactor: '1', actuals: { k1: 9, orphan: '5' } }],
    }),
  )
  assert.equal(restored.master.period, 'Q2 2027')
  assert.equal(restored.master.capMax, '110')
  assert.equal(restored.master.baseBonus, '7000000')
  assert.equal(restored.master.kpis[0].weight, '100')
  assert.equal(restored.master.kpis[0].kind, 'count')
  assert.equal(restored.master.kpis[0].prorate, true)
  assert.equal(restored.version, 5)
  assert.equal(restored.periodStatus, 'draft')
  assert.equal(restored.sales[0].name, 'Rina')
  assert.equal(restored.sales[0].code, 'STF-001')
  assert.equal(restored.sales[0].targetFactor, '1')
  assert.deepEqual(restored.sales[0].actuals, { k1: '9' })
})

test('migrasi lembar v1 menjadi workspace v5 dengan satu sales', () => {
  const legacy = {
    version: 1,
    meta: { salesName: 'Tim Alpha', period: 'Q2 2027', capMax: '110', baseBonus: '7000000' },
    kpis: [
      { id: 'a', name: 'Closing', unit: 'Deal', weight: '100', target: '10', actual: '9' },
    ],
  }
  assert.equal(isValidLegacySheet(legacy), true)
  const restored = parseStoredWorkspace(JSON.stringify(legacy))
  assert.equal(restored.version, 5)
  assert.equal(restored.master.period, 'Q2 2027')
  assert.equal(restored.master.capMax, '110')
  assert.equal(restored.master.kpis.length, 1)
  assert.deepEqual(restored.master.kpis[0], {
    id: 'a',
    name: 'Closing',
    unit: 'Deal',
    kind: 'count',
    direction: 'higher',
    gate: 'none',
    gateMinPct: '',
    weight: '100',
    target: '10',
    prorate: true,
  })
  assert.equal(restored.sales.length, 1)
  assert.equal(restored.sales[0].name, 'Tim Alpha')
  assert.equal(restored.sales[0].code, 'STF-001')
  assert.equal(restored.sales[0].targetFactor, '1')
  assert.equal(restored.sales[0].actuals.a, '9')

  const computed = computeWorkspace(restored).persons[0].computed
  assert.equal(computed.weightValid, true)
  assert.ok(Math.abs(computed.finalScore - 90) < 1e-9)
  // Kurva kontinu: skor 90 -> (90-85)/15 = 1/3 dari bonus dasar.
  assert.equal(computed.bonusAmount, 2333333)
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
        code: `SLS-${index}`, role: 'manager', parentId: '',
        targetFactor: '1',
        actuals: {},
      })),
    }),
    false,
  )
  assert.equal(isValidWorkspace({ ...base, version: 2 }), false)
  assert.equal(
    isValidWorkspace({
      ...base,
      master: {
        ...base.master,
        kpis: base.master.kpis.map((kpi, index) =>
          index === 0 ? { ...kpi, kind: 'unknown' as never } : kpi,
        ),
      },
    }),
    false,
  )
  assert.equal(
    isValidWorkspaceV2({
      version: 2,
      master: {
        period: 'Q1 2027',
        capMax: '120',
        baseBonus: '5000000',
        kpis: [{ id: 'k1', name: 'Closing', unit: 'Deal', weight: '100', target: '10' }],
      },
      sales: [{ id: 's1', name: 'Rina', actuals: { k1: '9' } }],
    }),
    true,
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
    kpis: [{ id: 'k1', name: ' ', unit: '', weight: '0', target: '0', kind: 'decimal', direction: 'higher', gate: 'none', gateMinPct: '', prorate: false }],
  })
  assert.equal(invalidRow.valid, false)
  assert.deepEqual(invalidRow.rows.k1, {
    name: 'missing',
    unit: true,
    weight: true,
    target: true,
  })
  assert.ok(invalidRow.issues.some((issue) => issue.code === 'kpi-weight-total'))
  assert.ok(invalidRow.issues.some((issue) => issue.code === 'master-too-few'))

  const badPayout = validateMaster({
    ...base,
    payout: { ...base.payout, bonusThresholdPct: '100' },
  })
  assert.equal(badPayout.payoutValid, false)
  assert.ok(badPayout.issues.some((issue) => issue.code === 'payout-invalid'))

  const percentTarget = validateMaster({
    ...base,
    kpis: base.kpis.map((kpi, index) => (index === 1 ? { ...kpi, target: '101' } : kpi)),
  })
  assert.equal(percentTarget.rows['kpi-gpm']?.target, true)

  const tooHeavy = validateMaster({
    ...base,
    kpis: base.kpis.map((kpi, index) =>
      index === 0 ? { ...kpi, weight: '61' } : index === 1 ? { ...kpi, weight: '39' } : { ...kpi, weight: '0' },
    ),
  })
  assert.equal(tooHeavy.rows['kpi-revenue']?.weightTooHigh, true)
  assert.ok(tooHeavy.issues.some((issue) => issue.code === 'kpi-weight-too-high'))

  const badGate = validateMaster({
    ...base,
    kpis: base.kpis.map((kpi, index) => (index === 0 ? { ...kpi, gateMinPct: '0' } : kpi)),
  })
  assert.equal(badGate.rows['kpi-revenue']?.gateMin, true)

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
    { id: 's-zero', name: 'Nol', code: 'SLS-T3', role: 'manager', parentId: '', targetFactor: '1', actuals: zeroActuals },
  ])
  assert.equal(zeroFilled.valid, true)
  assert.deepEqual(zeroFilled.persons['s-zero'].missingKpiIds, [])

  const missing = validateSales(master, [
    { id: 's-miss', name: 'Kurang', code: 'SLS-T4', role: 'manager', parentId: '', targetFactor: '1', actuals: { 'kpi-revenue': '10' } },
  ])
  assert.equal(missing.valid, false)
  assert.equal(missing.persons['s-miss'].valid, false)
  assert.equal(missing.persons['s-miss'].missingKpiIds.length, master.kpis.length - 1)
  assert.ok(missing.issues.some((issue) => issue.code === 'actual-missing'))

  const invalidValue = validateSales(master, [
    { id: 's-bad', name: 'Bad', code: 'SLS-T5', role: 'manager', parentId: '', targetFactor: '1', actuals: { ...fullActuals, 'kpi-revenue': '-5' } },
  ])
  assert.equal(invalidValue.valid, false)
  assert.deepEqual(invalidValue.persons['s-bad'].invalidKpiIds, ['kpi-revenue'])
  assert.ok(invalidValue.issues.some((issue) => issue.code === 'actual-invalid'))

  const duplicateNames = validateSales(master, [
    { id: 's-1', name: 'Andi Pratama', code: 'SLS-T6', role: 'manager', parentId: '', targetFactor: '1', actuals: { ...fullActuals } },
    { id: 's-2', name: '  andi   pratama ', code: 'SLS-T7', role: 'manager', parentId: '', targetFactor: '1', actuals: { ...fullActuals } },
  ])
  assert.equal(duplicateNames.valid, false)
  assert.equal(duplicateNames.persons['s-1'].nameIssue, 'duplicate')
  assert.ok(duplicateNames.issues.some((issue) => issue.code === 'sales-name-duplicate'))

  const blankName = validateSales(master, [
    { id: 's-blank', name: '   ', code: 'SLS-T8', role: 'manager', parentId: '', targetFactor: '1', actuals: { ...fullActuals } },
  ])
  assert.equal(blankName.valid, false)
  assert.equal(blankName.persons['s-blank'].nameIssue, 'missing')
  assert.ok(blankName.issues.some((issue) => issue.code === 'sales-name-missing'))

  const noSales = validateSales(master, [])
  assert.equal(noSales.valid, false)
  assert.ok(noSales.issues.some((issue) => issue.code === 'sales-empty'))

  const duplicateCode = validateSales(master, [
    { id: 's-c1', name: 'Satu', code: 'SLS-DUP', role: 'manager', parentId: '', targetFactor: '1', actuals: { ...fullActuals } },
    { id: 's-c2', name: 'Dua', code: 'sls-dup', role: 'manager', parentId: '', targetFactor: '1', actuals: { ...fullActuals } },
  ])
  assert.equal(duplicateCode.valid, false)
  assert.equal(duplicateCode.persons['s-c1'].codeIssue, 'duplicate')
  assert.ok(duplicateCode.issues.some((issue) => issue.code === 'sales-code-duplicate'))

  const badFactor = validateSales(master, [
    { id: 's-f', name: 'Faktor', code: 'SLS-F', role: 'manager', parentId: '', targetFactor: '0', actuals: { ...fullActuals } },
  ])
  assert.equal(badFactor.valid, false)
  assert.equal(badFactor.persons['s-f'].factorValid, false)
  assert.ok(badFactor.issues.some((issue) => issue.code === 'sales-factor-invalid'))

  const badKinds = validateSales(master, [
    {
      id: 's-kind',
      name: 'Kind',
      code: 'SLS-K',
      role: 'manager',
      parentId: '',
      targetFactor: '1',
      actuals: { ...fullActuals, 'kpi-gpm': '101', 'kpi-akuisisi': '2.5' },
    },
  ])
  assert.equal(badKinds.valid, false)
  assert.deepEqual(badKinds.persons['s-kind'].invalidKpiIds, ['kpi-gpm', 'kpi-akuisisi'])
})

test('validateWorkspace menggabungkan aturan master dan sales', () => {
  const workspace = createDefaultWorkspace()
  assert.equal(validateWorkspace(workspace).valid, true)

  const broken = {
    ...workspace,
    master: { ...workspace.master, period: '' },
    sales: [{ id: 's1', name: 'Andi', code: 'SLS-T9', role: 'manager' as const, parentId: '', targetFactor: '1', actuals: {} }],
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
      { id: 's1', name: 'Andi', code: 'SLS-T10', role: 'manager', parentId: '', targetFactor: '1', actuals: {} },
      { id: 's2', name: 'Sari', code: 'SLS-T11', role: 'manager', parentId: '', targetFactor: '1', actuals: {} },
    ]),
    'Sales 3',
  )
  assert.equal(
    createUniqueSalesName([
      { id: 's1', name: 'Sales 2', code: 'SLS-T12', role: 'manager', parentId: '', targetFactor: '1', actuals: {} },
      { id: 's2', name: 'Sari', code: 'SLS-T13', role: 'manager', parentId: '', targetFactor: '1', actuals: {} },
      { id: 's3', name: 'Budi', code: 'SLS-T14', role: 'manager', parentId: '', targetFactor: '1', actuals: {} },
    ]),
    'Sales 4',
  )
  assert.equal(
    createUniqueSalesName([
      { id: 's1', name: 'Sales 2', code: 'SLS-T15', role: 'manager', parentId: '', targetFactor: '1', actuals: {} },
      { id: 's2', name: 'Sales 3', code: 'SLS-T16', role: 'manager', parentId: '', targetFactor: '1', actuals: {} },
      { id: 's3', name: 'Budi', code: 'SLS-T17', role: 'manager', parentId: '', targetFactor: '1', actuals: {} },
    ]),
    'Sales 4',
  )
  assert.equal(createUniqueSalesCode([]), 'STF-001')
  assert.equal(createUniqueSalesCode([], 'manager'), 'MGR-001')
  assert.equal(createUniqueSalesCode([], 'spv'), 'SPV-001')
  assert.equal(
    createUniqueSalesCode([
      testSales({ id: 's1', name: 'Andi', code: 'STF-001', role: 'staff' }),
      testSales({ id: 's2', name: 'Sari', code: 'STF-002', role: 'staff' }),
    ]),
    'STF-003',
  )
  assert.equal(createUniqueKpiName([]), 'Indikator baru')
  const existing: MasterKpi = { id: 'k1', name: 'Indikator baru', unit: 'Unit', weight: '100', target: '1', kind: 'decimal', direction: 'higher', gate: 'none', gateMinPct: '', prorate: false }
  assert.equal(createUniqueKpiName([existing]), 'Indikator baru 2')
  assert.equal(
    createUniqueKpiName([existing, { ...existing, id: 'k2', name: 'indikator baru 2' }]),
    'Indikator baru 3',
  )
})

test('gate kritis gagal tipis dibatasi 10%, gagal berat ditahan penuh (berjenjang)', () => {
  const master: WorkspaceMaster = {
    period: 'Q1 2027',
    capMax: '120',
    baseBonus: '5000000',
    payout: { ...DEFAULT_PAYOUT_POLICY },
    roleWeights: { ...DEFAULT_ROLE_WEIGHTS },
    kpis: [
      testKpi({ id: 'k1', weight: '50', target: '100', gate: 'critical', gateMinPct: '70' }),
      testKpi({ id: 'k2', weight: '50', target: '100' }),
    ],
  }
  // k1 capaian 65% vs gate 70% -> severity 0,929 -> tier cap 10%.
  const tipis = computePerson(
    master,
    testSales({ id: 's1', actuals: { k1: '65', k2: '200' } }),
  )
  assert.equal(tipis.finalScore, 87.5)
  assert.equal(tipis.status, 'partial')
  assert.equal(tipis.gateCapMultiplier, 0.1)
  assert.equal(tipis.multiplier, 0.1)
  assert.equal(tipis.bonusAmount, 500000)
  assert.deepEqual(tipis.gateFailedCriticalIds, ['k1'])
  assert.ok(tipis.punishmentReasons.some((reason) => reason.includes('92,9%') || reason.includes('dibatasi 10,0%')))

  // k1 capaian 50% vs gate 70% -> severity 0,714 -> tier terendah: ditahan penuh.
  const berat = computePerson(
    master,
    testSales({ id: 's1', actuals: { k1: '50', k2: '200' } }),
  )
  assert.equal(berat.status, 'gated')
  assert.equal(berat.gateCapMultiplier, 0)
  assert.equal(berat.multiplier, 0)
  assert.equal(berat.bonusAmount, 0)
  assert.ok(berat.punishmentReasons.some((reason) => reason.includes('ditahan penuh')))
})

test('gate wajib gagal berjenjang: severity 0,875 dibatasi 35%, gagal tipis tetap 50%', () => {
  const master: WorkspaceMaster = {
    period: 'Q1 2027',
    capMax: '120',
    baseBonus: '5000000',
    payout: { ...DEFAULT_PAYOUT_POLICY },
    roleWeights: { ...DEFAULT_ROLE_WEIGHTS },
    kpis: [
      testKpi({ id: 'k1', weight: '20', target: '100', gate: 'required', gateMinPct: '80' }),
      testKpi({ id: 'k2', weight: '80', target: '100' }),
    ],
  }
  // k1 70% vs gate 80% -> severity 0,875 -> tier 35%. Skor 102 -> kurva 1,02 lalu dibatasi gate.
  const result = computePerson(
    master,
    testSales({ id: 's1', actuals: { k1: '70', k2: '130' } }),
  )
  assert.equal(result.finalScore, 102)
  assert.equal(result.status, 'partial')
  assert.equal(result.scoreMultiplier, 1.02)
  assert.equal(result.gateCapMultiplier, 0.35)
  assert.equal(result.multiplier, 0.35)
  assert.equal(result.bonusAmount, 1750000)
  assert.equal(result.withheldAmount, 3350000)

  // k1 76% vs gate 80% -> severity 0,95 -> tier teratas: cap wajib 50%.
  const tipis = computePerson(
    master,
    testSales({ id: 's1', actuals: { k1: '76', k2: '124' } }),
  )
  assert.equal(tipis.finalScore, 103.2)
  assert.equal(tipis.gateCapMultiplier, 0.5)
  assert.equal(tipis.multiplier, 0.5)
  assert.equal(tipis.bonusAmount, 2500000)
})

test('KPI lower-better dan faktor target prorata dihitung pada target efektif', () => {
  const master: WorkspaceMaster = {
    period: 'Q1 2027',
    capMax: '120',
    baseBonus: '5000000',
    payout: { ...DEFAULT_PAYOUT_POLICY },
    roleWeights: { ...DEFAULT_ROLE_WEIGHTS },
    kpis: [
      testKpi({ id: 'k1', kind: 'count', direction: 'lower', weight: '50', target: '10' }),
      testKpi({ id: 'k2', kind: 'percent', weight: '50', target: '100' }),
    ],
  }
  const lower = computePerson(
    master,
    testSales({ id: 's1', actuals: { k1: '5', k2: '100' } }),
  )
  assert.equal(lower.rows[0].rawPct, 200)
  assert.equal(lower.rows[0].cappedPct, 120)
  assert.equal(lower.rows[0].effectivePct, 110)
  assert.equal(lower.finalScore, 105)

  const prorated = computePerson(
    master,
    testSales({ id: 's2', targetFactor: '0.5', actuals: { k1: '5', k2: '50' } }),
  )
  // k1 count dip prorata (10 -> 5); k2 persen TIDAK dip prorata (target tetap 100).
  assert.equal(prorated.rows[0].target, 5)
  assert.equal(prorated.rows[0].prorate, true)
  assert.equal(prorated.rows[1].target, 100)
  assert.equal(prorated.rows[1].prorate, false)
  assert.equal(prorated.rows[0].rawPct, 100)
  assert.equal(prorated.rows[1].rawPct, 50)
  assert.equal(prorated.finalScore, 75)
})

test('prorata tidak berlaku untuk KPI persen: faktor 0,5 tidak mengecilkan target persen', () => {
  const master: WorkspaceMaster = {
    period: 'Q1 2027',
    capMax: '120',
    baseBonus: '5000000',
    payout: { ...DEFAULT_PAYOUT_POLICY },
    roleWeights: { ...DEFAULT_ROLE_WEIGHTS },
    kpis: [testKpi({ id: 'k1', kind: 'percent', weight: '100', target: '20' })],
  }
  const result = computePerson(
    master,
    testSales({ id: 's1', targetFactor: '0.5', actuals: { k1: '10' } }),
  )
  assert.equal(result.rows[0].target, 20)
  assert.equal(result.rows[0].masterTarget, 20)
  assert.equal(result.finalScore, 50)
})

test('tipe persen dan jumlah menolak nilai yang mustahil secara fisik', () => {
  const result = computeKpis(
    { capMax: '120', baseBonus: '5000000' },
    [
      { id: 'k1', weight: '50', target: '20', actual: '101', kind: 'percent' },
      { id: 'k2', weight: '50', target: '4', actual: '2.5', kind: 'count' },
    ],
  )
  assert.equal(result.rows[0].actualInvalid, true)
  assert.equal(result.rows[1].actualInvalid, true)
  assert.equal(result.dataComplete, false)
  assert.deepEqual(result.invalidKpiIds, ['k1', 'k2'])
})

test('computeWorkspace hanya meratakan sales final pada agregat utama', () => {
  const workspace = createDefaultWorkspace()
  const withDraft: Workspace = {
    ...workspace,
    sales: [
      ...workspace.sales,
      testSales({ id: 's-draft', name: 'Draft', code: 'SLS-DRAFT', actuals: { 'kpi-revenue': '10' } }),
    ],
  }
  const result = computeWorkspace(withDraft)
  assert.equal(result.totalSales, 4)
  assert.equal(result.validSalesCount, 3)
  assert.equal(result.invalidSalesCount, 1)
  assert.ok(Math.abs(result.averageScore - 99.45555555555556) < 1e-9)
  assert.ok(result.provisionalAverageScore < result.averageScore)
  assert.equal(result.finalTotalBonus, 13251861)
  assert.equal(result.statusCounts.optimal + result.statusCounts.partial, 3)
})

test('parser angka lokal menerima pemisah ribuan ganda dan helper bilangan bulat bekerja', () => {
  assert.equal(parseNumericField('1.000.000'), 1000000)
  assert.equal(parseNumericField('1.000.000,5'), 1000000.5)
  assert.equal(parseNumericField('1,000,000'), 1000000)
  assert.equal(isIntegerNumeric('4'), true)
  assert.equal(isIntegerNumeric('4.5'), false)
})

test('pointsToBonus menunjukkan kekurangan poin menuju ambang benefit', () => {
  const result = single('100', '100', '80')
  assert.equal(result.status, 'below')
  assert.equal(result.pointsToBonus, 5)
  assert.equal(result.pointsToOptimal, 20)
  assert.equal(result.bonusAmount, 0)
  assert.ok(result.punishmentReasons.some((reason) => reason.includes('belum melewati ambang')))
})
