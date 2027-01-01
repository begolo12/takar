export type KpiKind = 'percent' | 'count' | 'money' | 'decimal'
export type KpiDirection = 'higher' | 'lower'
export type GateLevel = 'none' | 'required' | 'critical'

export type MasterKpi = {
  id: string
  name: string
  unit: string
  kind: KpiKind
  direction: KpiDirection
  gate: GateLevel
  gateMinPct: string
  weight: string
  target: string
  /** Target ikut dikali faktor target sales. Hanya untuk tipe absolut (nominal/jumlah). */
  prorate: boolean
}

export type PeriodStatus = 'draft' | 'final' | 'locked'

export type AuditEntry = {
  at: string
  actor: string
  action: string
  detail: string
}

/** Ringkasan keadaan workspace pada saat periode dikunci. */
export type LockSnapshot = {
  at: string
  period: string
  totalSales: number
  finalSalesCount: number
  weightedAverageScore: number
  finalTotalBonus: number
}

export type SalesRole = 'manager' | 'spv' | 'staff'

export type SalesPerson = {
  id: string
  name: string
  code: string
  role: SalesRole
  /** Atasan langsung: Manager untuk SPV, SPV untuk Staff, kosong untuk Manager. */
  parentId: string
  targetFactor: string
  actuals: Record<string, string>
}

export type RoleWeights = {
  manager: string
  spv: string
  staff: string
}

export type PayoutPolicy = {
  bonusThresholdPct: string
  maxMultiplierPct: string
  overTargetFactorPct: string
  requiredGateCapPct: string
  /** Lantai multiplier pada ambang benefit (0 = kurva sepenuhnya kontinu). */
  benefitFloorPct: string
  /** Porsi multiplier Manager yang berasal dari skor tim bawahan (0–50%). */
  managerAccountabilityPct: string
  /** Porsi multiplier SPV yang berasal dari skor tim bawahan (0–50%). */
  spvAccountabilityPct: string
}

export type WorkspaceMaster = {
  period: string
  capMax: string
  baseBonus: string
  payout: PayoutPolicy
  roleWeights: RoleWeights
  kpis: MasterKpi[]
}

export type Workspace = {
  version: 5
  master: WorkspaceMaster
  sales: SalesPerson[]
  periodStatus: PeriodStatus
  auditLog: AuditEntry[]
  lockSnapshot: LockSnapshot | null
}

export type PerformanceStatus = 'optimal' | 'partial' | 'below' | 'gated'

export type KpiComputation = {
  id: string
  kind: KpiKind
  direction: KpiDirection
  gate: GateLevel
  gateMinPct: number | null
  gateStatus: 'pass' | 'fail-required' | 'fail-critical' | 'none' | 'missing' | 'invalid'
  weight: number
  /** Target efektif sesudah faktor target sales; sama dengan masterTarget bila faktor 1 atau prorata nonaktif. */
  target: number
  masterTarget: number
  /** Apakah faktor target sales diterapkan ke baris ini. */
  prorate: boolean
  actual: number
  rawPct: number
  cappedPct: number
  effectivePct: number
  weightedScore: number
  isCapped: boolean
  isAnomaly: boolean
  gapToTarget: number
  unitsToTarget: number
  unitsToGate: number
  /** Realisasi kosong tidak sama dengan nol; baris tetap dihitung 0 untuk pratinjau. */
  actualMissing: boolean
  /** Realisasi tidak valid untuk tipe satuannya (termasuk persen > 100% / hitungan desimal). */
  actualInvalid: boolean
}

export type SheetComputation = {
  rows: KpiComputation[]
  totalWeight: number
  weightDelta: number
  weightValid: boolean
  /** Skor sesudah diminishing return di atas target. */
  finalScore: number
  /** Skor linear lama (tanpa diminishing) untuk audit perbandingan. */
  linearScore: number
  status: PerformanceStatus
  statusLabel: string
  /** Multiplier sesudah ambang, cap payout, dan punishment gate; inilah yang dibayar. */
  multiplier: number
  /** Multiplier personal sebelum linkage hierarki (hasil kurva benefit + gate). */
  personalMultiplier: number
  /** Skor tertimbang bawahan final untuk komponen akuntabilitas; null bila tidak ada/tidak berlaku. */
  teamScore: number | null
  /** Multiplier dari kurva benefit atas teamScore (sebelum digabung). */
  teamMultiplier: number | null
  /** Bobot akuntabilitas peran ini dalam persen (Manager 30 / SPV 20 / Staff 0 secara default). */
  accountabilityPct: number
  scoreMultiplier: number
  maxMultiplier: number
  gateCapMultiplier: number
  baseBonus: number
  bonusAmount: number
  withheldAmount: number
  unearnedAmount: number
  bonusNote: string
  benefitReasons: string[]
  punishmentReasons: string[]
  missingKpiIds: string[]
  invalidKpiIds: string[]
  gateFailedRequiredIds: string[]
  gateFailedCriticalIds: string[]
  pointsToBonus: number
  pointsToOptimal: number
  dataComplete: boolean
}

export type PersonComputation = {
  salesId: string
  computed: SheetComputation
}

export type WorkspaceComputation = {
  persons: PersonComputation[]
  totalSales: number
  /** Hanya sales yang master + datanya valid (final). */
  validSalesCount: number
  finalSalesCount: number
  invalidSalesCount: number
  /** Rata-rata hitung dari sales final saja. */
  averageScore: number
  /** Total insentif dari sales final saja. */
  totalBonus: number
  finalAverageScore: number
  finalTotalBonus: number
  provisionalAverageScore: number
  provisionalTotalBonus: number
  /** Rata-rata final tertimbang peran (level Manager > SPV > Staff). */
  weightedAverageScore: number
  provisionalWeightedAverageScore: number
  statusCounts: Record<PerformanceStatus, number>
}

export type ManagerRollup = {
  managerId: string
  managerName: string
  managerCode: string
  directSpvCount: number
  directStaffCount: number
  descendantCount: number
  finalCount: number
  weightedScore: number | null
  levelAverages: Record<SalesRole, { average: number | null; count: number }>
  totalBonus: number
  gatedCount: number
  optimalCount: number
  partialCount: number
  belowCount: number
}

export type NameIssue = 'missing' | 'duplicate'

export type RuleIssueCode =
  | 'master-empty'
  | 'master-too-few'
  | 'period-missing'
  | 'bonus-invalid'
  | 'payout-invalid'
  | 'kpi-name-missing'
  | 'kpi-name-duplicate'
  | 'kpi-unit-missing'
  | 'kpi-kind-invalid'
  | 'kpi-direction-invalid'
  | 'kpi-gate-invalid'
  | 'kpi-gate-min-invalid'
  | 'kpi-weight-invalid'
  | 'kpi-weight-too-high'
  | 'kpi-weight-total'
  | 'kpi-target-invalid'
  | 'kpi-prorate-invalid'
  | 'sales-empty'
  | 'sales-name-missing'
  | 'sales-name-duplicate'
  | 'sales-code-missing'
  | 'sales-code-duplicate'
  | 'sales-factor-invalid'
  | 'sales-role-invalid'
  | 'sales-manager-missing'
  | 'sales-manager-invalid'
  | 'role-weights-invalid'
  | 'actual-missing'
  | 'actual-invalid'

export type RuleIssue = {
  code: RuleIssueCode
  message: string
  kpiId?: string
  salesId?: string
}

export type KpiRuleIssues = {
  name?: NameIssue
  unit?: boolean
  kind?: boolean
  direction?: boolean
  gate?: boolean
  gateMin?: boolean
  weight?: boolean
  weightTooHigh?: boolean
  target?: boolean
  prorate?: boolean
}

export type MasterValidation = {
  valid: boolean
  periodValid: boolean
  bonusValid: boolean
  payoutValid: boolean
  roleWeightsValid: boolean
  weight: { totalWeight: number; weightDelta: number; weightValid: boolean }
  rows: Record<string, KpiRuleIssues>
  issues: RuleIssue[]
}

export type PersonValidation = {
  valid: boolean
  nameValid: boolean
  nameIssue?: NameIssue
  codeIssue?: NameIssue
  factorValid: boolean
  roleIssue?: 'invalid'
  managerIssue?: 'missing' | 'invalid'
  missingKpiIds: string[]
  invalidKpiIds: string[]
  issues: RuleIssue[]
}

export type SalesValidation = {
  valid: boolean
  persons: Record<string, PersonValidation>
  issues: RuleIssue[]
}

export type WorkspaceValidation = {
  valid: boolean
  master: MasterValidation
  sales: SalesValidation
  issues: RuleIssue[]
}

export const STORAGE_KEY = 'kpi-sales-calculator.workspace.v5'
export const LEGACY_STORAGE_KEYS = [
  'kpi-sales-calculator.workspace.v4',
  'kpi-sales-calculator.workspace.v3',
  'kpi-sales-calculator.workspace.v2',
  'takar.workspace.v2',
  'takar.sheet.v1',
] as const

export const ROLE_LABELS: Record<SalesRole, string> = {
  manager: 'Manager',
  spv: 'SPV',
  staff: 'Staff',
}

export const ROLE_RANK: Record<SalesRole, number> = {
  manager: 0,
  spv: 1,
  staff: 2,
}

export const DEFAULT_ROLE_WEIGHTS: RoleWeights = {
  manager: '40',
  spv: '35',
  staff: '25',
}
export const WEIGHT_TOLERANCE = 1e-6
const SCORE_EPSILON = 1e-9

export const MIN_KPIS = 3
export const MAX_WEIGHT_PER_KPI = 60

export const DEFAULT_PAYOUT_POLICY: PayoutPolicy = {
  bonusThresholdPct: '85',
  maxMultiplierPct: '120',
  overTargetFactorPct: '50',
  requiredGateCapPct: '50',
  benefitFloorPct: '0',
  managerAccountabilityPct: '30',
  spvAccountabilityPct: '20',
}

export const MAX_AUDIT_ENTRIES = 100

/** Prorata hanya masuk akal untuk target absolut (nominal/jumlah). */
export function defaultProrateForKind(kind: KpiKind): boolean {
  return kind === 'money' || kind === 'count'
}

export const KPI_KIND_LABELS: Record<KpiKind, string> = {
  percent: 'Persen (%)',
  count: 'Jumlah (bulat)',
  money: 'Nominal / uang',
  decimal: 'Desimal',
}

export const KPI_DIRECTION_LABELS: Record<KpiDirection, string> = {
  higher: 'Lebih besar lebih baik',
  lower: 'Lebih kecil lebih baik',
}

export const GATE_LABELS: Record<GateLevel, string> = {
  none: 'Tanpa gate',
  required: 'Wajib',
  critical: 'Kritis',
}

export const DEFAULT_MASTER_KPIS: MasterKpi[] = [
  {
    id: 'kpi-revenue',
    name: 'Revenue / Omzet Penjualan',
    unit: 'Rp Juta',
    kind: 'money',
    direction: 'higher',
    gate: 'critical',
    gateMinPct: '70',
    weight: '40',
    target: '500',
    prorate: true,
  },
  {
    id: 'kpi-gpm',
    name: 'Gross Profit Margin (GPM)',
    unit: '%',
    kind: 'percent',
    direction: 'higher',
    gate: 'required',
    gateMinPct: '80',
    weight: '15',
    target: '20',
    prorate: false,
  },
  {
    id: 'kpi-akuisisi',
    name: 'Akuisisi Klien Baru (PO Baru)',
    unit: 'Klien',
    kind: 'count',
    direction: 'higher',
    gate: 'required',
    gateMinPct: '50',
    weight: '15',
    target: '4',
    prorate: true,
  },
  {
    id: 'kpi-collection',
    name: 'Collection Rate (Piutang Lancar)',
    unit: '%',
    kind: 'percent',
    direction: 'higher',
    gate: 'critical',
    gateMinPct: '80',
    weight: '15',
    target: '90',
    prorate: false,
  },
  {
    id: 'kpi-conversion',
    name: 'Conversion Rate (Quotation ke PO)',
    unit: '%',
    kind: 'percent',
    direction: 'higher',
    gate: 'required',
    gateMinPct: '50',
    weight: '10',
    target: '25',
    prorate: false,
  },
  {
    id: 'kpi-crm',
    name: 'Kepatuhan CRM & Laporan',
    unit: 'Minggu',
    kind: 'count',
    direction: 'higher',
    gate: 'none',
    gateMinPct: '',
    weight: '5',
    target: '4',
    prorate: true,
  },
]

export const DEFAULT_SALES: SalesPerson[] = [
  {
    id: 'sales-maya',
    name: 'Maya Anggraini',
    code: 'MGR-001',
    role: 'manager',
    parentId: '',
    targetFactor: '1',
    actuals: {
      'kpi-revenue': '510',
      'kpi-gpm': '21',
      'kpi-akuisisi': '4',
      'kpi-collection': '91',
      'kpi-conversion': '27',
      'kpi-crm': '4',
    },
  },
  {
    id: 'sales-andi',
    name: 'Andi Pratama',
    code: 'SPV-001',
    role: 'spv',
    parentId: 'sales-maya',
    targetFactor: '1',
    actuals: {
      'kpi-revenue': '460',
      'kpi-gpm': '21',
      'kpi-akuisisi': '3',
      'kpi-collection': '88',
      'kpi-conversion': '26',
      'kpi-crm': '4',
    },
  },
  {
    id: 'sales-sari',
    name: 'Sari Dewi',
    code: 'STF-001',
    role: 'staff',
    parentId: 'sales-andi',
    targetFactor: '1',
    actuals: {
      'kpi-revenue': '520',
      'kpi-gpm': '22',
      'kpi-akuisisi': '5',
      'kpi-collection': '92',
      'kpi-conversion': '28',
      'kpi-crm': '4',
    },
  },
]

export const STATUS_LABELS: Record<PerformanceStatus, string> = {
  optimal: 'Optimal',
  partial: 'Memenuhi Sebagian',
  below: 'Di Bawah Target',
  gated: 'Dibatasi Gate',
}

export function createDefaultWorkspace(): Workspace {
  return {
    version: 5,
    master: {
      period: 'Q1 2027',
      capMax: '120',
      baseBonus: '5000000',
      payout: { ...DEFAULT_PAYOUT_POLICY },
      roleWeights: { ...DEFAULT_ROLE_WEIGHTS },
      kpis: DEFAULT_MASTER_KPIS.map((row) => ({ ...row })),
    },
    sales: DEFAULT_SALES.map((person) => ({ ...person, actuals: { ...person.actuals } })),
    periodStatus: 'draft',
    auditLog: [],
    lockSnapshot: null,
  }
}

export const PERIOD_STATUS_LABELS: Record<PeriodStatus, string> = {
  draft: 'Draft',
  final: 'Final',
  locked: 'Terkunci',
}

/** Parse angka dari string input; kosong / tidak valid dianggap 0. Menerima koma desimal. */
export function parseNumber(value: string | number | null | undefined): number {
  if (typeof value === 'number') return Number.isFinite(value) ? value : 0
  if (value == null) return 0
  const raw = String(value).trim()
  if (raw === '') return 0
  const normalized = raw.includes(',')
    ? raw.includes('.') && raw.lastIndexOf('.') > raw.lastIndexOf(',')
      ? raw.replace(/,/g, '')
      : raw.replace(/\./g, '').replace(',', '.')
    : raw
  const parsed = Number(normalized)
  return Number.isFinite(parsed) ? parsed : 0
}

/** Seperti parseNumber, tetapi mengembalikan null untuk kosong/bukan angka/negatif. */
export function parseNumericField(value: string | null | undefined): number | null {
  if (value == null) return null
  const raw = String(value).trim()
  if (raw === '' || !/^[0-9][0-9.,]*$/.test(raw) || /[.,]$/.test(raw)) return null
  const hasDot = raw.includes('.')
  const hasComma = raw.includes(',')
  let normalized: string
  if (hasDot && hasComma) {
    // Pemisah terakhir adalah desimal; pemisah lain adalah ribuan.
    const decimalAt = Math.max(raw.lastIndexOf('.'), raw.lastIndexOf(','))
    normalized = raw.slice(0, decimalAt).replace(/[.,]/g, '') + '.' + raw.slice(decimalAt + 1)
  } else if (hasComma) {
    normalized = raw.split(',').length > 2 ? raw.replace(/,/g, '') : raw.replace(',', '.')
  } else if (hasDot) {
    normalized = raw.split('.').length > 2 ? raw.replace(/\./g, '') : raw
  } else {
    normalized = raw
  }
  if (!/^[0-9]+(\.[0-9]+)?$/.test(normalized)) return null
  const parsed = Number(normalized)
  return Number.isFinite(parsed) ? parsed : null
}

export function isIntegerNumeric(value: string | null | undefined): boolean {
  const parsed = parseNumericField(value)
  return parsed !== null && Number.isInteger(parsed)
}

/** Nilai >= 0 yang sah untuk satu tipe KPI; persen <= 100 dan hitungan harus bulat. */
export function isValidValueForKind(value: string | null | undefined, kind: KpiKind): boolean {
  const parsed = parseNumericField(value)
  if (parsed === null || parsed < 0) return false
  if (kind === 'percent' && parsed > 100) return false
  if (kind === 'count' && !Number.isInteger(parsed)) return false
  return true
}

export function isValidTargetForKind(value: string | null | undefined, kind: KpiKind): boolean {
  const parsed = parseNumericField(value)
  if (parsed === null || parsed <= 0) return false
  if (kind === 'percent' && parsed > 100) return false
  if (kind === 'count' && !Number.isInteger(parsed)) return false
  return true
}

export type NormalizedPayout = {
  bonusThresholdPct: number
  maxMultiplierPct: number
  overTargetFactorPct: number
  requiredGateCapPct: number
  benefitFloorPct: number
  managerAccountabilityPct: number
  spvAccountabilityPct: number
}

/** Kebijakan payout efektif untuk komputasi; nilai master yang tidak valid kembali ke default (validasi tetap memblokir final). */
export function normalizePayoutPolicy(payout: Partial<PayoutPolicy> | undefined): NormalizedPayout {
  const pick = (raw: string | undefined, fallback: number, min: number, max: number) => {
    const parsed = raw == null ? null : parseNumericField(raw)
    return parsed === null ? fallback : clamp(parsed, min, max)
  }
  return {
    bonusThresholdPct: pick(payout?.bonusThresholdPct, 85, 50, 99),
    maxMultiplierPct: pick(payout?.maxMultiplierPct, 120, 100, 200),
    overTargetFactorPct: pick(payout?.overTargetFactorPct, 50, 0, 100),
    requiredGateCapPct: pick(payout?.requiredGateCapPct, 50, 0, 100),
    benefitFloorPct: pick(payout?.benefitFloorPct, 0, 0, 40),
    managerAccountabilityPct: pick(payout?.managerAccountabilityPct, 30, 0, 50),
    spvAccountabilityPct: pick(payout?.spvAccountabilityPct, 20, 0, 50),
  }
}

export type NormalizedRoleWeights = Record<SalesRole, number>

/** Bobot peran efektif untuk rekap; nilai yang tidak valid kembali ke default 40/35/25. */
export function normalizeRoleWeights(roleWeights: Partial<RoleWeights> | undefined): NormalizedRoleWeights {
  const pick = (raw: string | undefined, fallback: number) => {
    const parsed = raw == null ? null : parseNumericField(raw)
    return parsed === null ? fallback : clamp(parsed, 0, 100)
  }
  return {
    manager: pick(roleWeights?.manager, 40),
    spv: pick(roleWeights?.spv, 35),
    staff: pick(roleWeights?.staff, 25),
  }
}

/**
 * Rata-rata tertimbang berbasis level peran: rata-rata tiap peran dihitung dulu,
 * lalu dibobotkan (Manager > SPV > Staff). Level tanpa orang dinormalisasi ulang.
 */
export function roleWeightedAverage(
  entries: Array<{ role: SalesRole; score: number }>,
  roleWeights: Partial<RoleWeights> | undefined,
): number | null {
  const weights = normalizeRoleWeights(roleWeights)
  const roles: SalesRole[] = ['manager', 'spv', 'staff']
  let weightedSum = 0
  let weightTotal = 0
  for (const role of roles) {
    const roleEntries = entries.filter((entry) => entry.role === role && Number.isFinite(entry.score))
    if (roleEntries.length === 0 || weights[role] <= 0) continue
    const avg = roleEntries.reduce((sum, entry) => sum + entry.score, 0) / roleEntries.length
    weightedSum += avg * weights[role]
    weightTotal += weights[role]
  }
  return weightTotal > 0 ? weightedSum / weightTotal : null
}

export function getDirectParent(person: SalesPerson, sales: SalesPerson[]): SalesPerson | null {
  if (!person.parentId) return null
  return sales.find((item) => item.id === person.parentId) ?? null
}

/** Manager root di puncak rantai atasan (aman dari siklus data rusak). */
export function getRootManager(person: SalesPerson, sales: SalesPerson[]): SalesPerson | null {
  const byId = new Map(sales.map((item) => [item.id, item]))
  const seen = new Set<string>()
  let current: SalesPerson | undefined = person
  while (current && !seen.has(current.id)) {
    seen.add(current.id)
    if (current.role === 'manager') return current
    current = current.parentId ? byId.get(current.parentId) : undefined
  }
  return null
}

/** Nama dinormalisasi untuk aturan wajib isi & unik (tanpa beda kapital/spasi). */
export function normalizeNameKey(value: string): string {
  return value.trim().replace(/\s+/g, ' ').toLowerCase()
}

export function clamp(value: number, min: number, max: number): number {
  return Math.min(Math.max(value, min), max)
}

export function effectiveCapMax(raw: string): number {
  const parsed = parseNumber(raw)
  if (parsed <= 0) return 120
  return clamp(parsed, 100, 200)
}

type KpiInput = {
  id: string
  name?: string
  weight: string
  target: string
  actual: string
  kind?: KpiKind
  direction?: KpiDirection
  gate?: GateLevel
  gateMinPct?: string
  /** Faktor prorata target sales; 1 = target master penuh. */
  targetFactor?: string | number
  /** Bila false, target selalu target master (KPI persen/desimal). Default true. */
  prorate?: boolean
}

type ComputationMaster = Pick<WorkspaceMaster, 'capMax' | 'baseBonus'> & {
  payout?: Partial<PayoutPolicy>
}

function directionalRawPct(
  actual: number,
  effectiveTarget: number,
  direction: KpiDirection,
  capMax: number,
): number {
  if (direction === 'lower') {
    if (effectiveTarget <= 0) return actual <= 0 ? capMax : 0
    if (actual <= 0) return capMax
    return (effectiveTarget / actual) * 100
  }
  return effectiveTarget > 0 ? (actual / effectiveTarget) * 100 : 0
}

/** Poin di atas 100 hanya bernilai sebagian (diminishing return) agar over-target satu KPI tidak menutupi kegagalan KPI lain. */
export function effectiveAchievementPct(cappedPct: number, overTargetFactorPct: number): number {
  if (cappedPct <= 100) return cappedPct
  return 100 + ((cappedPct - 100) * overTargetFactorPct) / 100
}

/**
 * Kurva benefit yang kontinu: di bawah ambang 0, lalu menanjak linear dari
 * lantai benefit (default 0) menuju 100% pada skor 100, dan proporsional di atasnya.
 * Dengan lantai 0 tidak ada loncatan rupiah di titik ambang berapa pun.
 */
export function benefitCurveMultiplier(score: number, payout: NormalizedPayout): number {
  const threshold = payout.bonusThresholdPct
  if (!Number.isFinite(score) || score <= threshold - SCORE_EPSILON) return 0
  if (score >= 100) return score / 100
  const span = 100 - threshold
  if (span <= SCORE_EPSILON) return score / 100
  const floor = payout.benefitFloorPct / 100
  const progress = clamp((score - threshold) / span, 0, 1)
  return floor + progress * (1 - floor)
}

/** Multiplier sesudah dibatasi cap payout maksimum. */
export function benefitMultiplier(score: number, payout: NormalizedPayout): number {
  return Math.min(benefitCurveMultiplier(score, payout), payout.maxMultiplierPct / 100)
}

/** Tingkat kegagalan gate: 1 = tepat di batas minimum, lebih kecil = lebih jauh gagal. */
export function gateSeverity(row: KpiComputation): number | null {
  if (row.gate === 'none' || row.gateStatus !== 'fail-required' && row.gateStatus !== 'fail-critical') return null
  if (row.gateMinPct === null || row.gateMinPct <= 0) return null
  if (!Number.isFinite(row.rawPct)) return null
  return Math.max(0, row.rawPct / row.gateMinPct)
}

/**
 * Cap multiplier berjenjang untuk satu gate yang gagal.
 * Gate wajib: gagal tipis tetap 50% (atau cap wajib master bila lebih kecil), makin jauh makin kecil.
 * Gate kritis: jauh lebih keras — gagal tipis pun hanya 10%, di bawah severity 0,75 nol.
 */
export function gateTierCap(gate: GateLevel, severity: number, requiredGateCapPct: number): number {
  const sev = clamp(Number.isFinite(severity) ? severity : 0, 0, 1)
  if (gate === 'critical') {
    if (sev >= 0.9) return 0.1
    if (sev >= 0.75) return 0.05
    return 0
  }
  if (gate === 'required') {
    const topCap = clamp(requiredGateCapPct / 100, 0, 1)
    if (sev >= 0.9) return topCap
    if (sev >= 0.75) return Math.min(0.35, topCap)
    if (sev >= 0.5) return Math.min(0.15, topCap)
    return 0
  }
  return 1
}

/** Hitung KPI v3 dari definisi master + realisasi. Fungsi murni tanpa DOM/localStorage. */
export function computeKpis(master: ComputationMaster, items: KpiInput[]): SheetComputation {
  const capMax = effectiveCapMax(master.capMax)
  const baseBonus = Math.max(0, parseNumber(master.baseBonus))
  const payout = normalizePayoutPolicy(master.payout)

  let totalWeight = 0
  let finalScore = 0
  let linearScore = 0

  const rows = items.map((item): KpiComputation => {
    const kind: KpiKind = item.kind ?? 'decimal'
    const direction: KpiDirection = item.direction ?? 'higher'
    const gate: GateLevel = item.gate ?? 'none'
    const gateMinPct = gate === 'none' ? null : parseNumericField(item.gateMinPct ?? '')
    const factorRaw =
      typeof item.targetFactor === 'number' ? item.targetFactor : parseNumber(item.targetFactor ?? '1')
    const targetFactor = factorRaw > 0 ? factorRaw : 1
    const weight = Math.max(0, parseNumber(item.weight))
    const masterTarget = Math.max(0, parseNumber(item.target))
    const target = item.prorate === false ? masterTarget : masterTarget * targetFactor
    const rawActual = String(item.actual ?? '')
    const parsedActual = parseNumericField(rawActual)
    const actualMissing = rawActual.trim() === ''
    const actualInvalid =
      !actualMissing && (parsedActual === null || !isValidValueForKind(rawActual, kind))
    const actual = Math.max(0, parseNumber(item.actual))
    const rawPct = directionalRawPct(actual, target, direction, capMax)
    const cappedPct = Math.min(rawPct, capMax)
    const effectivePct = effectiveAchievementPct(cappedPct, payout.overTargetFactorPct)
    const weightedScore = (effectivePct / 100) * weight

    totalWeight += weight
    finalScore += weightedScore
    linearScore += (cappedPct / 100) * weight

    let gateStatus: KpiComputation['gateStatus'] = 'none'
    if (actualMissing) gateStatus = 'missing'
    else if (actualInvalid) gateStatus = 'invalid'
    else if (gate !== 'none') {
      const min = gateMinPct ?? 0
      gateStatus =
        rawPct + SCORE_EPSILON >= min
          ? 'pass'
          : gate === 'critical'
            ? 'fail-critical'
            : 'fail-required'
    }

    let unitsToGate = 0
    if (gate !== 'none' && gateMinPct !== null && gateMinPct > 0 && !actualMissing && !actualInvalid) {
      if (direction === 'higher') {
        unitsToGate = Math.max(0, (target * gateMinPct) / 100 - actual)
      } else {
        unitsToGate = Math.max(0, actual - target / (gateMinPct / 100))
      }
    }

    return {
      id: item.id,
      kind,
      direction,
      gate,
      gateMinPct,
      gateStatus,
      weight,
      target,
      masterTarget,
      prorate: item.prorate !== false,
      actual,
      rawPct,
      cappedPct,
      effectivePct,
      weightedScore,
      isCapped: rawPct - capMax > 1e-9,
      isAnomaly: rawPct - capMax > 1e-9 || rawPct > 300,
      gapToTarget: Math.min(rawPct, 100) - 100,
      unitsToTarget:
        direction === 'higher' ? Math.max(0, target - actual) : Math.max(0, actual - target),
      unitsToGate,
      actualMissing,
      actualInvalid,
    }
  })

  const missingKpiIds = rows.filter((row) => row.actualMissing).map((row) => row.id)
  const invalidKpiIds = rows.filter((row) => row.actualInvalid).map((row) => row.id)
  const gateFailedCriticalIds = rows
    .filter((row) => row.gateStatus === 'fail-critical')
    .map((row) => row.id)
  const gateFailedRequiredIds = rows
    .filter((row) => row.gateStatus === 'fail-required')
    .map((row) => row.id)
  const dataComplete = rows.length > 0 && missingKpiIds.length === 0 && invalidKpiIds.length === 0
  const weightDelta = totalWeight - 100
  const weightValid = Math.abs(weightDelta) < WEIGHT_TOLERANCE

  const maxMultiplier = payout.maxMultiplierPct / 100
  const scoreMultiplier = benefitCurveMultiplier(finalScore, payout)
  const preliminaryMultiplier = Math.min(scoreMultiplier, maxMultiplier)

  const failedGateRows = rows.filter(
    (row) => row.gateStatus === 'fail-critical' || row.gateStatus === 'fail-required',
  )
  const tierCapFor = (row: KpiComputation): number => {
    const severity = gateSeverity(row) ?? 0
    return gateTierCap(row.gate, severity, payout.requiredGateCapPct)
  }
  const gateCapMultiplier =
    failedGateRows.length > 0
      ? Math.min(...failedGateRows.map(tierCapFor))
      : maxMultiplier
  const multiplier = Math.min(preliminaryMultiplier, gateCapMultiplier)
  const bonusAmount = Math.round(baseBonus * multiplier)
  const withheldAmount = Math.max(0, Math.round(baseBonus * preliminaryMultiplier) - bonusAmount)
  const unearnedAmount = Math.max(0, Math.round(baseBonus) - bonusAmount)
  const hasGateFailure = failedGateRows.length > 0

  let status: PerformanceStatus = 'below'
  if (hasGateFailure && gateCapMultiplier <= SCORE_EPSILON) status = 'gated'
  else if (
    finalScore >= 100 - SCORE_EPSILON &&
    gateFailedRequiredIds.length === 0 &&
    gateFailedCriticalIds.length === 0
  ) {
    status = 'optimal'
  } else if (multiplier > SCORE_EPSILON) {
    status = 'partial'
  }

  const nameById = new Map(items.map((item) => [item.id, item.name?.trim() || item.id]))
  const benefitReasons: string[] = []
  const punishmentReasons: string[] = []
  if (multiplier > 0) {
    benefitReasons.push(
      `Benefit ${formatPercent(multiplier * 100, 1)} dari bonus dasar pada skor final ${formatPercent(finalScore, 1)}.`,
    )
  }
  if (scoreMultiplier > maxMultiplier + SCORE_EPSILON) {
    benefitReasons.push(`Multiplier dibatasi maksimal ${formatPercent(payout.maxMultiplierPct, 1)}.`)
  }
  if (rows.some((row) => row.cappedPct > 100)) {
    benefitReasons.push(
      `Poin di atas target hanya bernilai ${formatPercent(payout.overTargetFactorPct, 1)} (diminishing return).`,
    )
  }
  const describeGateFailures = (ids: string[]) =>
    ids
      .map((id) => {
        const row = rows.find((item) => item.id === id)
        const severity = row ? gateSeverity(row) : null
        const name = nameById.get(id) ?? id
        return severity === null ? name : `${name} (capaian gate ${formatPercent(severity * 100, 1)})`
      })
      .join(', ')
  if (gateFailedCriticalIds.length > 0) {
    punishmentReasons.push(
      gateCapMultiplier <= SCORE_EPSILON
        ? `Gate kritis gagal (${describeGateFailures(gateFailedCriticalIds)}): insentif ditahan penuh.`
        : `Gate kritis gagal (${describeGateFailures(gateFailedCriticalIds)}): multiplier dibatasi ${formatPercent(gateCapMultiplier * 100, 1)} sesuai tingkat kegagalan.`,
    )
  }
  if (gateFailedRequiredIds.length > 0) {
    punishmentReasons.push(
      gateCapMultiplier <= SCORE_EPSILON && gateFailedCriticalIds.length === 0
        ? `Gate wajib gagal berat (${describeGateFailures(gateFailedRequiredIds)}): insentif ditahan penuh.`
        : `Gate wajib gagal (${describeGateFailures(gateFailedRequiredIds)}): multiplier dibatasi ${formatPercent(gateCapMultiplier * 100, 1)} sesuai tingkat kegagalan.`,
    )
  }
  if (status === 'below') {
    punishmentReasons.push(
      `Skor belum melewati ambang benefit ${formatPercent(payout.bonusThresholdPct, 1)}: insentif belum diperoleh.`,
    )
  }
  if (withheldAmount > 0) {
    punishmentReasons.push(`Bagian yang ditahan oleh cap/gate: ${formatRupiah(withheldAmount)}.`)
  }
  const bonusNote =
    benefitReasons.length > 0 || punishmentReasons.length > 0
      ? [...benefitReasons, ...punishmentReasons].join(' ')
      : `Multiplier ${formatPercent(multiplier * 100, 1)} dari bonus dasar`

  return {
    rows,
    totalWeight,
    weightDelta,
    weightValid,
    finalScore,
    linearScore,
    status,
    statusLabel: STATUS_LABELS[status],
    multiplier,
    personalMultiplier: multiplier,
    teamScore: null,
    teamMultiplier: null,
    accountabilityPct: 0,
    scoreMultiplier,
    maxMultiplier,
    gateCapMultiplier,
    baseBonus,
    bonusAmount,
    withheldAmount,
    unearnedAmount,
    bonusNote,
    benefitReasons,
    punishmentReasons,
    missingKpiIds,
    invalidKpiIds,
    gateFailedRequiredIds,
    gateFailedCriticalIds,
    pointsToBonus: Math.max(0, payout.bonusThresholdPct - finalScore),
    pointsToOptimal: Math.max(0, 100 - finalScore),
    dataComplete,
  }
}

export function computePerson(master: WorkspaceMaster, person: SalesPerson): SheetComputation {
  return computeKpis(
    master,
    master.kpis.map((kpi) => ({
      id: kpi.id,
      name: kpi.name,
      weight: kpi.weight,
      target: kpi.target,
      actual: person.actuals[kpi.id] ?? '',
      kind: kpi.kind,
      direction: kpi.direction,
      gate: kpi.gate,
      gateMinPct: kpi.gateMinPct,
      prorate: kpi.prorate,
      targetFactor: person.targetFactor ?? '1',
    })),
  )
}

/** Seluruh bawahan di subtree seseorang (aman dari siklus data rusak). */
export function getDescendants(person: SalesPerson, sales: SalesPerson[]): SalesPerson[] {
  const childrenByParent = new Map<string, SalesPerson[]>()
  for (const item of sales) {
    if (!item.parentId) continue
    const list = childrenByParent.get(item.parentId) ?? []
    list.push(item)
    childrenByParent.set(item.parentId, list)
  }
  const out: SalesPerson[] = []
  const visited = new Set<string>([person.id])
  const queue: SalesPerson[] = [...(childrenByParent.get(person.id) ?? [])]
  while (queue.length > 0) {
    const current = queue.shift()!
    if (visited.has(current.id)) continue
    visited.add(current.id)
    out.push(current)
    queue.push(...(childrenByParent.get(current.id) ?? []))
  }
  return out
}

export function computeWorkspace(workspace: Workspace): WorkspaceComputation {
  const personalPersons: PersonComputation[] = workspace.sales.map((person) => ({
    salesId: person.id,
    computed: computePerson(workspace.master, person),
  }))
  const validation = validateWorkspace(workspace)
  const isFinalId = (salesId: string) =>
    validation.master.valid && validation.sales.persons[salesId]?.valid === true
  const personalById = new Map(personalPersons.map((item) => [item.salesId, item.computed]))
  const payout = normalizePayoutPolicy(workspace.master.payout)

  // Linkage hierarki: sebagian multiplier Manager/SPV berasal dari skor tim bawahan final.
  // Hanya berlaku bila multiplier personal > 0, dan hasil gabungan tidak boleh melampaui cap gate personal.
  const persons: PersonComputation[] = personalPersons.map((item) => {
    const person = workspace.sales.find((candidate) => candidate.id === item.salesId)
    const computed = item.computed
    if (!person) return item
    const accountabilityPct =
      person.role === 'manager'
        ? payout.managerAccountabilityPct
        : person.role === 'spv'
          ? payout.spvAccountabilityPct
          : 0
    if (accountabilityPct <= 0 || computed.multiplier <= SCORE_EPSILON) {
      return { ...item, computed: { ...computed, accountabilityPct } }
    }
    const finalDescendants = getDescendants(person, workspace.sales).filter((descendant) =>
      isFinalId(descendant.id),
    )
    if (finalDescendants.length === 0) {
      return { ...item, computed: { ...computed, accountabilityPct } }
    }
    const teamScore = roleWeightedAverage(
      finalDescendants.map((descendant) => ({
        role: descendant.role,
        score: personalById.get(descendant.id)?.finalScore ?? Number.NaN,
      })),
      workspace.master.roleWeights,
    )
    if (teamScore === null) {
      return { ...item, computed: { ...computed, accountabilityPct } }
    }
    const teamMultiplier = benefitMultiplier(teamScore, payout)
    const weight = accountabilityPct / 100
    const blended = (1 - weight) * computed.multiplier + weight * teamMultiplier
    const finalMultiplier = Math.min(blended, computed.gateCapMultiplier, payout.maxMultiplierPct / 100)
    const bonusAmount = Math.round(computed.baseBonus * finalMultiplier)
    const preliminary = Math.min(computed.scoreMultiplier, computed.maxMultiplier)
    const withheldAmount = Math.max(
      0,
      Math.round(computed.baseBonus * preliminary) - bonusAmount,
    )
    const benefitReasons = [...computed.benefitReasons]
    benefitReasons.push(
      `Akuntabilitas hierarki: ${formatNumberId(accountabilityPct, 1)}% dari multiplier tim bawahan ${formatPercent(teamMultiplier * 100, 1)} (skor tim ${formatPercent(teamScore, 1)}) digabung ke multiplier personal ${formatPercent(computed.multiplier * 100, 1)} → ${formatPercent(finalMultiplier * 100, 1)}.`,
    )
    const punishmentReasons = [...computed.punishmentReasons]
    if (finalMultiplier < blended - SCORE_EPSILON) {
      punishmentReasons.push(
        `Hasil gabungan tim tetap dibatasi cap gate ${formatPercent(computed.gateCapMultiplier * 100, 1)}.`,
      )
    }
    return {
      ...item,
      computed: {
        ...computed,
        multiplier: finalMultiplier,
        personalMultiplier: computed.multiplier,
        teamScore,
        teamMultiplier,
        accountabilityPct,
        bonusAmount,
        withheldAmount,
        unearnedAmount: Math.max(0, Math.round(computed.baseBonus) - bonusAmount),
        benefitReasons,
        punishmentReasons,
        bonusNote: [...benefitReasons, ...punishmentReasons].join(' '),
      },
    }
  })

  const finalPersons = persons.filter((item) => isFinalId(item.salesId))
  const totalSales = persons.length
  const validSalesCount = finalPersons.length
  const finalAverageScore =
    finalPersons.length > 0
      ? finalPersons.reduce((sum, item) => sum + item.computed.finalScore, 0) / finalPersons.length
      : 0
  const finalTotalBonus = finalPersons.reduce((sum, item) => sum + item.computed.bonusAmount, 0)
  const provisionalAverageScore =
    totalSales > 0
      ? persons.reduce((sum, item) => sum + item.computed.finalScore, 0) / totalSales
      : 0
  const provisionalTotalBonus = persons.reduce((sum, item) => sum + item.computed.bonusAmount, 0)
  const roleById = new Map(workspace.sales.map((person) => [person.id, person.role]))
  const weightedAverageScore =
    roleWeightedAverage(
      finalPersons.map((item) => ({
        role: roleById.get(item.salesId) ?? 'staff',
        score: item.computed.finalScore,
      })),
      workspace.master.roleWeights,
    ) ?? 0
  const provisionalWeightedAverageScore =
    roleWeightedAverage(
      persons.map((item) => ({
        role: roleById.get(item.salesId) ?? 'staff',
        score: item.computed.finalScore,
      })),
      workspace.master.roleWeights,
    ) ?? 0
  const statusCounts: Record<PerformanceStatus, number> = {
    optimal: 0,
    partial: 0,
    below: 0,
    gated: 0,
  }
  for (const person of finalPersons) statusCounts[person.computed.status]++
  return {
    persons,
    totalSales,
    validSalesCount,
    finalSalesCount: validSalesCount,
    invalidSalesCount: totalSales - validSalesCount,
    averageScore: finalAverageScore,
    totalBonus: finalTotalBonus,
    finalAverageScore,
    finalTotalBonus,
    provisionalAverageScore,
    provisionalTotalBonus,
    weightedAverageScore,
    provisionalWeightedAverageScore,
    statusCounts,
  }
}

/** Bobot master dipakai bersama; valid bila totalnya tepat 100%. */
export function masterWeightValid(kpis: MasterKpi[]): { totalWeight: number; weightDelta: number; weightValid: boolean } {
  const totalWeight = kpis.reduce((sum, kpi) => sum + Math.max(0, parseNumber(kpi.weight)), 0)
  const weightDelta = totalWeight - 100
  return { totalWeight, weightDelta, weightValid: Math.abs(weightDelta) < WEIGHT_TOLERANCE }
}

const KPI_KINDS: KpiKind[] = ['percent', 'count', 'money', 'decimal']
const KPI_DIRECTIONS: KpiDirection[] = ['higher', 'lower']
const GATE_LEVELS: GateLevel[] = ['none', 'required', 'critical']

/**
 * Validasi aturan master sebelum hasil KPI boleh difinalkan:
 * periode dan bonus valid, kebijakan payout masuk akal, minimal 3 indikator,
 * nama & satuan terisi, nama unik, tipe/arah/gate valid, bobot > 0 (maks 60%)
 * dengan total 100%, dan target sah menurut tipenya.
 */
export function validateMaster(master: WorkspaceMaster): MasterValidation {
  const periodValid = (master.period ?? '').trim().length > 0
  const bonusValue = parseNumericField(master.baseBonus)
  const bonusValid = bonusValue !== null && bonusValue > 0
  const payout = master.payout
  const threshold = parseNumericField(payout?.bonusThresholdPct ?? '')
  const maxMultiplier = parseNumericField(payout?.maxMultiplierPct ?? '')
  const overTargetFactor = parseNumericField(payout?.overTargetFactorPct ?? '')
  const requiredGateCap = parseNumericField(payout?.requiredGateCapPct ?? '')
  const benefitFloor = parseNumericField(payout?.benefitFloorPct ?? '')
  const managerAccountability = parseNumericField(payout?.managerAccountabilityPct ?? '')
  const spvAccountability = parseNumericField(payout?.spvAccountabilityPct ?? '')
  const payoutValid =
    threshold !== null &&
    threshold >= 50 &&
    threshold <= 99 &&
    maxMultiplier !== null &&
    maxMultiplier >= 100 &&
    maxMultiplier <= 200 &&
    overTargetFactor !== null &&
    overTargetFactor >= 0 &&
    overTargetFactor <= 100 &&
    requiredGateCap !== null &&
    requiredGateCap >= 0 &&
    requiredGateCap <= 100 &&
    benefitFloor !== null &&
    benefitFloor >= 0 &&
    benefitFloor <= 40 &&
    managerAccountability !== null &&
    managerAccountability >= 0 &&
    managerAccountability <= 50 &&
    spvAccountability !== null &&
    spvAccountability >= 0 &&
    spvAccountability <= 50
  const roleWeightManager = parseNumericField(master.roleWeights?.manager ?? '')
  const roleWeightSpv = parseNumericField(master.roleWeights?.spv ?? '')
  const roleWeightStaff = parseNumericField(master.roleWeights?.staff ?? '')
  const roleWeightsValid =
    roleWeightManager !== null &&
    roleWeightSpv !== null &&
    roleWeightStaff !== null &&
    roleWeightManager > 0 &&
    roleWeightSpv > 0 &&
    roleWeightStaff > 0 &&
    Math.abs(roleWeightManager + roleWeightSpv + roleWeightStaff - 100) < WEIGHT_TOLERANCE &&
    roleWeightManager > roleWeightSpv &&
    roleWeightSpv > roleWeightStaff
  const weight = masterWeightValid(master.kpis)
  const rows: Record<string, KpiRuleIssues> = {}
  const issues: RuleIssue[] = []

  if (master.kpis.length === 0) {
    issues.push({ code: 'master-empty', message: `Tambahkan minimal ${MIN_KPIS} indikator KPI.` })
  } else if (master.kpis.length < MIN_KPIS) {
    issues.push({
      code: 'master-too-few',
      message: `Minimal ${MIN_KPIS} indikator KPI agar penilaian berimbang (saat ini ${master.kpis.length}).`,
    })
  }
  if (!periodValid) {
    issues.push({ code: 'period-missing', message: 'Periode evaluasi wajib diisi.' })
  }
  if (!bonusValid) {
    issues.push({ code: 'bonus-invalid', message: 'Target bonus penuh harus lebih dari Rp 0.' })
  }
  if (!payoutValid) {
    issues.push({
      code: 'payout-invalid',
      message:
        'Kebijakan payout tidak valid: ambang benefit 50–99%, lantai benefit 0–40%, multiplier maks 100–200%, nilai lebih target dan cap gate wajib 0–100%, akuntabilitas Manager/SPV 0–50%.',
    })
  }
  if (!roleWeightsValid) {
    issues.push({
      code: 'role-weights-invalid',
      message:
        'Bobot peran tidak valid: total harus 100% dengan urutan Manager > SPV > Staff (default 40/35/25).',
    })
  }

  const nameCounts = new Map<string, number>()
  for (const kpi of master.kpis) {
    const key = normalizeNameKey(kpi.name)
    if (key) nameCounts.set(key, (nameCounts.get(key) ?? 0) + 1)
  }
  const reportedDuplicateNames = new Set<string>()

  master.kpis.forEach((kpi, index) => {
    const row: KpiRuleIssues = {}
    const label = kpi.name.trim() || `Indikator baris ${index + 1}`
    const nameKey = normalizeNameKey(kpi.name)

    if (!nameKey) {
      row.name = 'missing'
      issues.push({
        code: 'kpi-name-missing',
        message: `Nama indikator baris ${index + 1} wajib diisi.`,
        kpiId: kpi.id,
      })
    } else if ((nameCounts.get(nameKey) ?? 0) > 1) {
      row.name = 'duplicate'
      if (!reportedDuplicateNames.has(nameKey)) {
        reportedDuplicateNames.add(nameKey)
        issues.push({
          code: 'kpi-name-duplicate',
          message: `Nama indikator "${kpi.name.trim()}" dipakai lebih dari sekali.`,
          kpiId: kpi.id,
        })
      }
    }

    if ((kpi.unit ?? '').trim().length === 0) {
      row.unit = true
      issues.push({
        code: 'kpi-unit-missing',
        message: `Satuan ${label} wajib diisi.`,
        kpiId: kpi.id,
      })
    }

    const kindValid = KPI_KINDS.includes(kpi.kind)
    if (!kindValid) {
      row.kind = true
      issues.push({
        code: 'kpi-kind-invalid',
        message: `Tipe ${label} harus dipilih (persen, jumlah, nominal, atau desimal).`,
        kpiId: kpi.id,
      })
    }
    if (!KPI_DIRECTIONS.includes(kpi.direction)) {
      row.direction = true
      issues.push({
        code: 'kpi-direction-invalid',
        message: `Arah ${label} harus dipilih (lebih besar atau lebih kecil yang lebih baik).`,
        kpiId: kpi.id,
      })
    }
    const gateValid = GATE_LEVELS.includes(kpi.gate)
    if (!gateValid) {
      row.gate = true
      issues.push({
        code: 'kpi-gate-invalid',
        message: `Gate ${label} harus dipilih (tanpa gate, wajib, atau kritis).`,
        kpiId: kpi.id,
      })
    } else if (kpi.gate !== 'none') {
      const gateMin = parseNumericField(kpi.gateMinPct ?? '')
      if (gateMin === null || gateMin <= 0 || gateMin > 100) {
        row.gateMin = true
        issues.push({
          code: 'kpi-gate-min-invalid',
          message: `Batas gate ${label} harus berupa capaian 1–100%.`,
          kpiId: kpi.id,
        })
      }
    }

    const weightValue = parseNumericField(kpi.weight)
    if (weightValue === null || weightValue <= 0) {
      row.weight = true
      issues.push({
        code: 'kpi-weight-invalid',
        message: `Bobot ${label} harus berupa angka lebih dari 0%.`,
        kpiId: kpi.id,
      })
    } else if (weightValue > MAX_WEIGHT_PER_KPI) {
      row.weightTooHigh = true
      issues.push({
        code: 'kpi-weight-too-high',
        message: `Bobot ${label} maksimal ${MAX_WEIGHT_PER_KPI}% agar tidak mendominasi skor.`,
        kpiId: kpi.id,
      })
    }

    if (
      typeof kpi.prorate !== 'boolean' ||
      (kindValid && (kpi.kind === 'percent' || kpi.kind === 'decimal') && kpi.prorate === true)
    ) {
      row.prorate = true
      issues.push({
        code: 'kpi-prorate-invalid',
        message: `Prorata ${label} tidak berlaku untuk tipe persen/desimal; target selalu target master.`,
        kpiId: kpi.id,
      })
    }

    const targetValid = kindValid && isValidTargetForKind(kpi.target, kpi.kind)
    if (!targetValid) {
      row.target = true
      issues.push({
        code: 'kpi-target-invalid',
        message: kindValid && kpi.kind === 'percent'
          ? `Target ${label} harus 1–100%.`
          : kindValid && kpi.kind === 'count'
            ? `Target ${label} harus bilangan bulat lebih dari 0.`
            : `Target ${label} harus berupa angka lebih dari 0.`,
        kpiId: kpi.id,
      })
    }

    if (Object.keys(row).length > 0) rows[kpi.id] = row
  })

  if (master.kpis.length > 0 && !weight.weightValid) {
    issues.push({
      code: 'kpi-weight-total',
      message: `Total bobot master ${formatNumberId(weight.totalWeight)}% (selisih ${formatWeightDelta(weight.weightDelta)}) — harus tepat 100%.`,
    })
  }

  const rowIssueCount = Object.keys(rows).length
  const valid =
    periodValid &&
    bonusValid &&
    payoutValid &&
    roleWeightsValid &&
    master.kpis.length >= MIN_KPIS &&
    weight.weightValid &&
    rowIssueCount === 0

  return {
    valid,
    periodValid,
    bonusValid,
    payoutValid,
    roleWeightsValid,
    weight,
    rows,
    issues,
  }
}

/**
 * Validasi aturan sales: minimal 1 sales, nama dan kode wajib & unik,
 * faktor target prorata 0,01–2, serta seluruh realisasi sah menurut tipe KPI.
 * Realisasi kosong tidak dianggap nol.
 */
export function validateSales(master: WorkspaceMaster, sales: SalesPerson[]): SalesValidation {
  const persons: Record<string, PersonValidation> = {}
  const issues: RuleIssue[] = []

  if (sales.length === 0) {
    issues.push({ code: 'sales-empty', message: 'Tambahkan minimal satu sales.' })
  }

  const nameCounts = new Map<string, number>()
  const codeCounts = new Map<string, number>()
  const salesById = new Map(sales.map((person) => [person.id, person]))
  const SALES_ROLES: SalesRole[] = ['manager', 'spv', 'staff']
  for (const person of sales) {
    const key = normalizeNameKey(person.name ?? '')
    if (key) nameCounts.set(key, (nameCounts.get(key) ?? 0) + 1)
    const codeKey = normalizeNameKey(person.code ?? '')
    if (codeKey) codeCounts.set(codeKey, (codeCounts.get(codeKey) ?? 0) + 1)
  }
  sales.forEach((person, index) => {
    const personIssues: RuleIssue[] = []
    const nameKey = normalizeNameKey(person.name ?? '')
    const displayName = (person.name ?? '').trim() || `sales baris ${index + 1}`
    let nameIssue: NameIssue | undefined

    if (!nameKey) {
      nameIssue = 'missing'
      personIssues.push({
        code: 'sales-name-missing',
        message: `Nama sales baris ${index + 1} wajib diisi.`,
        salesId: person.id,
      })
    } else if ((nameCounts.get(nameKey) ?? 0) > 1) {
      nameIssue = 'duplicate'
      personIssues.push({
        code: 'sales-name-duplicate',
        message: `Nama sales "${person.name.trim()}" dipakai lebih dari sekali.`,
        salesId: person.id,
      })
    }

    const codeKey = normalizeNameKey(person.code ?? '')
    let codeIssue: NameIssue | undefined
    if (!codeKey) {
      codeIssue = 'missing'
      personIssues.push({
        code: 'sales-code-missing',
        message: `Kode sales baris ${index + 1} wajib diisi.`,
        salesId: person.id,
      })
    } else if ((codeCounts.get(codeKey) ?? 0) > 1) {
      codeIssue = 'duplicate'
      personIssues.push({
        code: 'sales-code-duplicate',
        message: `Kode sales "${person.code.trim()}" dipakai lebih dari sekali.`,
        salesId: person.id,
      })
    }

    const factorValue = parseNumericField(person.targetFactor ?? '')
    const factorValid = factorValue !== null && factorValue > 0 && factorValue <= 2
    if (!factorValid) {
      personIssues.push({
        code: 'sales-factor-invalid',
        message: `Faktor target ${displayName} harus berupa angka 0,01–2 (1 = target penuh).`,
        salesId: person.id,
      })
    }

    const roleValid = SALES_ROLES.includes(person.role)
    let roleIssue: PersonValidation['roleIssue']
    let managerIssue: PersonValidation['managerIssue']
    const parentId = person.parentId ?? ''
    if (!roleValid) {
      roleIssue = 'invalid'
      managerIssue = 'invalid'
      personIssues.push({
        code: 'sales-role-invalid',
        message: `Peran sales baris ${index + 1} harus Manager, SPV, atau Staff.`,
        salesId: person.id,
      })
    } else if (person.role === 'manager') {
      if (parentId !== '') {
        managerIssue = 'invalid'
        personIssues.push({
          code: 'sales-manager-invalid',
          message: `Manager ${displayName} harus tanpa atasan.`,
          salesId: person.id,
        })
      }
    } else {
      const parent = parentId ? salesById.get(parentId) : undefined
      const requiredParentRole: SalesRole = person.role === 'spv' ? 'manager' : 'spv'
      if (!parentId) {
        managerIssue = 'missing'
        personIssues.push({
          code: 'sales-manager-missing',
          message: `${ROLE_LABELS[person.role]} ${displayName} wajib memiliki atasan langsung (${ROLE_LABELS[requiredParentRole]}).`,
          salesId: person.id,
        })
      } else if (!parent || parent.id === person.id || parent.role !== requiredParentRole) {
        managerIssue = 'invalid'
        personIssues.push({
          code: 'sales-manager-invalid',
          message: `Atasan ${displayName} harus ${ROLE_LABELS[requiredParentRole]} yang terdaftar.`,
          salesId: person.id,
        })
      }
    }

    const missingKpiIds: string[] = []
    const invalidKpiIds: string[] = []

    master.kpis.forEach((kpi, kpiIndex) => {
      const label = kpi.name.trim() || `indikator baris ${kpiIndex + 1}`
      const raw = person.actuals[kpi.id] ?? ''
      if (raw.trim() === '') {
        missingKpiIds.push(kpi.id)
        personIssues.push({
          code: 'actual-missing',
          message: `Realisasi ${label} untuk ${displayName} belum diisi.`,
          salesId: person.id,
          kpiId: kpi.id,
        })
        return
      }
      const kindValid = KPI_KINDS.includes(kpi.kind)
      const parsed = parseNumericField(raw)
      const invalid =
        parsed === null ||
        parsed < 0 ||
        (kindValid && !isValidValueForKind(raw, kpi.kind))
      if (invalid) {
        invalidKpiIds.push(kpi.id)
        personIssues.push({
          code: 'actual-invalid',
          message:
            kindValid && kpi.kind === 'percent'
              ? `Realisasi ${label} untuk ${displayName} harus 0–100%.`
              : kindValid && kpi.kind === 'count'
                ? `Realisasi ${label} untuk ${displayName} harus bilangan bulat >= 0.`
                : `Realisasi ${label} untuk ${displayName} harus berupa angka >= 0.`,
          salesId: person.id,
          kpiId: kpi.id,
        })
      }
    })

    const valid =
      nameIssue === undefined &&
      codeIssue === undefined &&
      factorValid &&
      roleIssue === undefined &&
      managerIssue === undefined &&
      master.kpis.length > 0 &&
      missingKpiIds.length === 0 &&
      invalidKpiIds.length === 0

    persons[person.id] = {
      valid,
      nameValid: nameIssue === undefined,
      nameIssue,
      codeIssue,
      factorValid,
      roleIssue,
      managerIssue,
      missingKpiIds,
      invalidKpiIds,
      issues: personIssues,
    }
  })

  // Isu nama/kode ganda dicatat sekali di daftar global, tetapi tetap tersedia per sales.
  const seenDuplicateNames = new Set<string>()
  for (const person of sales) {
    for (const issue of persons[person.id]?.issues ?? []) {
      if (issue.code === 'sales-name-duplicate' || issue.code === 'sales-code-duplicate') {
        const key = `${issue.code}:${normalizeNameKey(
          issue.code === 'sales-name-duplicate' ? person.name ?? '' : person.code ?? '',
        )}`
        if (seenDuplicateNames.has(key)) continue
        seenDuplicateNames.add(key)
      }
      issues.push(issue)
    }
  }

  const valid = sales.length > 0 && sales.every((person) => persons[person.id]?.valid === true)
  return { valid, persons, issues }
}

export function validateWorkspace(workspace: Workspace): WorkspaceValidation {
  const master = validateMaster(workspace.master)
  const sales = validateSales(workspace.master, workspace.sales)
  return {
    valid: master.valid && sales.valid,
    master,
    sales,
    issues: [...master.issues, ...sales.issues],
  }
}

/**
 * Rekap per Manager: subtree Manager → SPV → Staff.
 * Skor tim adalah rata-rata tertimbang level (Manager > SPV > Staff) dari sales final
 * di subtree; total insentif adalah jumlah insentif final apa adanya.
 */
export function buildManagerRollups(
  workspace: Workspace,
  computedMap: Map<string, SheetComputation>,
  validation: WorkspaceValidation,
): ManagerRollup[] {
  const childrenByParent = new Map<string, SalesPerson[]>()
  for (const person of workspace.sales) {
    if (!person.parentId) continue
    const list = childrenByParent.get(person.parentId) ?? []
    list.push(person)
    childrenByParent.set(person.parentId, list)
  }
  const isFinal = (person: SalesPerson) =>
    validation.master.valid && validation.sales.persons[person.id]?.valid === true

  return workspace.sales
    .filter((person) => person.role === 'manager')
    .map((manager) => {
      const descendants: SalesPerson[] = []
      const visited = new Set<string>([manager.id])
      const queue: SalesPerson[] = [...(childrenByParent.get(manager.id) ?? [])]
      while (queue.length > 0) {
        const current = queue.shift()!
        if (visited.has(current.id)) continue
        visited.add(current.id)
        descendants.push(current)
        queue.push(...(childrenByParent.get(current.id) ?? []))
      }
      const subtree = [manager, ...descendants]
      const finalPersons = subtree.filter(isFinal)
      const levelAverages = {} as ManagerRollup['levelAverages']
      const roles: SalesRole[] = ['manager', 'spv', 'staff']
      for (const role of roles) {
        const rolePersons = finalPersons.filter((person) => person.role === role)
        const scores = rolePersons
          .map((person) => computedMap.get(person.id)?.finalScore)
          .filter((score): score is number => typeof score === 'number' && Number.isFinite(score))
        levelAverages[role] = {
          average: scores.length > 0 ? scores.reduce((sum, score) => sum + score, 0) / scores.length : null,
          count: rolePersons.length,
        }
      }
      const weightedScore = roleWeightedAverage(
        finalPersons
          .map((person) => ({
            role: person.role,
            score: computedMap.get(person.id)?.finalScore ?? Number.NaN,
          }))
          .filter((entry) => Number.isFinite(entry.score)),
        workspace.master.roleWeights,
      )
      const statusCounts = { optimal: 0, partial: 0, below: 0, gated: 0 }
      let totalBonus = 0
      for (const person of finalPersons) {
        const computed = computedMap.get(person.id)
        if (!computed) continue
        totalBonus += computed.bonusAmount
        statusCounts[computed.status]++
      }
      return {
        managerId: manager.id,
        managerName: manager.name.trim() || 'Manager tanpa nama',
        managerCode: manager.code.trim(),
        directSpvCount: (childrenByParent.get(manager.id) ?? []).filter((c) => c.role === 'spv').length,
        directStaffCount: (childrenByParent.get(manager.id) ?? []).filter((c) => c.role === 'staff').length,
        descendantCount: descendants.length,
        finalCount: finalPersons.length,
        weightedScore,
        levelAverages,
        totalBonus,
        gatedCount: statusCounts.gated,
        optimalCount: statusCounts.optimal,
        partialCount: statusCounts.partial,
        belowCount: statusCounts.below,
      }
    })
}

const idFormatter = new Intl.NumberFormat('id-ID', { maximumFractionDigits: 2 })
const integerFormatter = new Intl.NumberFormat('id-ID', { maximumFractionDigits: 0 })

export function formatNumberId(value: number, fractionDigits?: number): string {
  if (!Number.isFinite(value)) return '0'
  if (fractionDigits != null) {
    return new Intl.NumberFormat('id-ID', {
      minimumFractionDigits: fractionDigits,
      maximumFractionDigits: fractionDigits,
    }).format(value)
  }
  return idFormatter.format(value)
}

export function formatPercent(value: number, fractionDigits = 1): string {
  if (!Number.isFinite(value)) return '0%'
  return `${formatNumberId(value, fractionDigits)}%`
}

export function formatRupiah(value: number): string {
  if (!Number.isFinite(value)) return 'Rp 0'
  const rounded = Math.round(value)
  const sign = rounded < 0 ? '−' : ''
  return `${sign}Rp ${integerFormatter.format(Math.abs(rounded))}`
}

/** Format delta bobot dengan tanda + / − agar selisih langsung terbaca. */
export function formatWeightDelta(delta: number): string {
  if (Math.abs(delta) < WEIGHT_TOLERANCE) return '0%'
  const rounded = Math.round(delta * 100) / 100
  const sign = rounded > 0 ? '+' : '−'
  return `${sign}${formatNumberId(Math.abs(rounded))}%`
}

function randomId(prefix: string): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `${prefix}-${crypto.randomUUID()}`
  }
  return `${prefix}-${Date.now()}-${Math.floor(Math.random() * 1e6)}`
}

export function createKpiId(): string {
  return randomId('kpi')
}

export function createSalesId(): string {
  return randomId('sales')
}

/** Nama default indikator baru yang dijamin belum dipakai (tanpa beda kapital). */
export function createUniqueKpiName(kpis: MasterKpi[]): string {
  const used = new Set(kpis.map((kpi) => normalizeNameKey(kpi.name)))
  if (!used.has('indikator baru')) return 'Indikator baru'
  let index = 2
  while (used.has(`indikator baru ${index}`)) index++
  return `Indikator baru ${index}`
}

/** Nama default sales baru yang dijamin belum dipakai (tanpa beda kapital). */
export function createUniqueSalesName(sales: SalesPerson[]): string {
  const used = new Set(sales.map((person) => normalizeNameKey(person.name ?? '')))
  let index = sales.length + 1
  while (used.has(`sales ${index}`)) index++
  return `Sales ${index}`
}

/** Kode sales default yang dijamin belum dipakai (tanpa beda kapital), berdasarkan peran. */
export function createUniqueSalesCode(sales: SalesPerson[], role: SalesRole = 'staff'): string {
  const prefix: Record<SalesRole, string> = { manager: 'MGR', spv: 'SPV', staff: 'STF' }
  const used = new Set(sales.map((person) => normalizeNameKey(person.code ?? '')))
  let index = sales.length + 1
  while (used.has(`${prefix[role].toLowerCase()}-${String(index).padStart(3, '0')}`)) index++
  return `${prefix[role]}-${String(index).padStart(3, '0')}`
}

export const MAX_KPIS = 100
export const MAX_SALES = 50

const AUDIT_ACTOR = 'Pengguna lembar ini'

function withAuditEntry(
  workspace: Workspace,
  action: string,
  detail: string,
  at: string,
): Workspace {
  const entry: AuditEntry = { at, actor: AUDIT_ACTOR, action, detail }
  return { ...workspace, auditLog: [...workspace.auditLog, entry].slice(-MAX_AUDIT_ENTRIES) }
}

/** Perubahan data setelah periode Final menurunkan status kembali ke Draft (sekali, tercatat di log). */
export function markEditedAfterFinal(workspace: Workspace, at: string = new Date().toISOString()): Workspace {
  if (workspace.periodStatus !== 'final') return workspace
  return withAuditEntry({ ...workspace, periodStatus: 'draft' }, 'edited-after-final', 'Data diubah setelah status Final; status kembali ke Draft.', at)
}

/** Tetapkan periode Final. Pemanggil wajib memastikan validateWorkspace(workspace).valid. */
export function finalizePeriod(workspace: Workspace, at: string = new Date().toISOString()): Workspace {
  if (workspace.periodStatus === 'locked') return workspace
  return withAuditEntry({ ...workspace, periodStatus: 'final' }, 'finalized', 'Periode ditetapkan Final.', at)
}

/** Kunci periode dengan snapshot ringkasan keadaan saat dikunci. Hanya dari status Final. */
export function lockPeriod(workspace: Workspace, at: string = new Date().toISOString()): Workspace {
  if (workspace.periodStatus !== 'final') return workspace
  const computed = computeWorkspace(workspace)
  const snapshot: LockSnapshot = {
    at,
    period: workspace.master.period,
    totalSales: computed.totalSales,
    finalSalesCount: computed.finalSalesCount,
    weightedAverageScore: computed.weightedAverageScore,
    finalTotalBonus: computed.finalTotalBonus,
  }
  return withAuditEntry(
    { ...workspace, periodStatus: 'locked', lockSnapshot: snapshot },
    'locked',
    `Periode dikunci. ${snapshot.finalSalesCount} sales final, total insentif ${formatRupiah(snapshot.finalTotalBonus)}.`,
    at,
  )
}

/** Buka kunci: kembali ke Final (data dapat diubah lagi dan otomatis turun ke Draft saat diubah). */
export function unlockPeriod(workspace: Workspace, at: string = new Date().toISOString()): Workspace {
  if (workspace.periodStatus !== 'locked') return workspace
  return withAuditEntry({ ...workspace, periodStatus: 'final' }, 'unlocked', 'Kunci periode dibuka; status kembali ke Final.', at)
}

type LegacyKpi = {
  id: string
  name: string
  unit: string
  weight: string
  target: string
  actual: string
}

function toFieldString(value: unknown, fallback: string): string {
  if (typeof value === 'string') return value
  if (typeof value === 'number' && Number.isFinite(value)) return String(value)
  return fallback
}

function inferKpiKind(name: string, unit: string): KpiKind {
  const unitText = unit.trim().toLowerCase()
  const text = `${name} ${unit}`.toLowerCase()
  if (unitText === '%' || unitText === 'persen') return 'percent'
  if (/(klien|deal|po\b|unit|pcs|item|minggu|hari|orang|transaksi|call|kunjungan)/.test(text)) {
    return 'count'
  }
  if (/(rp|rupiah|juta|miliar|idr|omzet|revenue|penjualan)/.test(text)) return 'money'
  return 'decimal'
}

function inferGate(id: string, name: string): { gate: GateLevel; gateMinPct: string } {
  const known: Record<string, { gate: GateLevel; gateMinPct: string }> = {
    'kpi-revenue': { gate: 'critical', gateMinPct: '70' },
    'kpi-gpm': { gate: 'required', gateMinPct: '80' },
    'kpi-collection': { gate: 'critical', gateMinPct: '80' },
  }
  if (known[id]) return known[id]
  const text = name.toLowerCase()
  if (/(collection|piutang)/.test(text)) return { gate: 'critical', gateMinPct: '80' }
  if (/(revenue|omzet)/.test(text)) return { gate: 'critical', gateMinPct: '70' }
  if (/(margin|gpm)/.test(text)) return { gate: 'required', gateMinPct: '80' }
  return { gate: 'none', gateMinPct: '' }
}

function readPayout(raw: unknown): PayoutPolicy {
  const input =
    raw && typeof raw === 'object' && !Array.isArray(raw) ? (raw as Partial<PayoutPolicy>) : {}
  return {
    bonusThresholdPct: toFieldString(input.bonusThresholdPct, DEFAULT_PAYOUT_POLICY.bonusThresholdPct).slice(0, 24),
    maxMultiplierPct: toFieldString(input.maxMultiplierPct, DEFAULT_PAYOUT_POLICY.maxMultiplierPct).slice(0, 24),
    overTargetFactorPct: toFieldString(input.overTargetFactorPct, DEFAULT_PAYOUT_POLICY.overTargetFactorPct).slice(0, 24),
    requiredGateCapPct: toFieldString(input.requiredGateCapPct, DEFAULT_PAYOUT_POLICY.requiredGateCapPct).slice(0, 24),
    benefitFloorPct: toFieldString(input.benefitFloorPct, DEFAULT_PAYOUT_POLICY.benefitFloorPct).slice(0, 24),
    managerAccountabilityPct: toFieldString(input.managerAccountabilityPct, DEFAULT_PAYOUT_POLICY.managerAccountabilityPct).slice(0, 24),
    spvAccountabilityPct: toFieldString(input.spvAccountabilityPct, DEFAULT_PAYOUT_POLICY.spvAccountabilityPct).slice(0, 24),
  }
}

function readRoleWeights(raw: unknown): RoleWeights {
  const input =
    raw && typeof raw === 'object' && !Array.isArray(raw) ? (raw as Partial<RoleWeights>) : {}
  return {
    manager: toFieldString(input.manager, DEFAULT_ROLE_WEIGHTS.manager).slice(0, 24),
    spv: toFieldString(input.spv, DEFAULT_ROLE_WEIGHTS.spv).slice(0, 24),
    staff: toFieldString(input.staff, DEFAULT_ROLE_WEIGHTS.staff).slice(0, 24),
  }
}

function readPeriodFields(record: Record<string, unknown>, version: number): Pick<Workspace, 'periodStatus' | 'auditLog' | 'lockSnapshot'> {
  const periodStatus: PeriodStatus =
    version === 5 &&
    (record.periodStatus === 'draft' || record.periodStatus === 'final' || record.periodStatus === 'locked')
      ? record.periodStatus
      : 'draft'
  const auditLog: AuditEntry[] = []
  if (version === 5 && Array.isArray(record.auditLog)) {
    for (const entry of record.auditLog.slice(-MAX_AUDIT_ENTRIES)) {
      if (!entry || typeof entry !== 'object' || Array.isArray(entry)) continue
      const item = entry as Partial<AuditEntry>
      auditLog.push({
        at: typeof item.at === 'string' ? item.at.slice(0, 40) : '',
        actor: typeof item.actor === 'string' ? item.actor.slice(0, 80) : '',
        action: typeof item.action === 'string' ? item.action.slice(0, 48) : '',
        detail: typeof item.detail === 'string' ? item.detail.slice(0, 240) : '',
      })
    }
  }
  let lockSnapshot: LockSnapshot | null = null
  if (
    version === 5 &&
    record.lockSnapshot &&
    typeof record.lockSnapshot === 'object' &&
    !Array.isArray(record.lockSnapshot)
  ) {
    const snap = record.lockSnapshot as Partial<LockSnapshot>
    lockSnapshot = {
      at: typeof snap.at === 'string' ? snap.at.slice(0, 40) : '',
      period: typeof snap.period === 'string' ? snap.period.slice(0, 80) : '',
      totalSales: typeof snap.totalSales === 'number' && Number.isFinite(snap.totalSales) ? snap.totalSales : 0,
      finalSalesCount:
        typeof snap.finalSalesCount === 'number' && Number.isFinite(snap.finalSalesCount) ? snap.finalSalesCount : 0,
      weightedAverageScore:
        typeof snap.weightedAverageScore === 'number' && Number.isFinite(snap.weightedAverageScore)
          ? snap.weightedAverageScore
          : 0,
      finalTotalBonus:
        typeof snap.finalTotalBonus === 'number' && Number.isFinite(snap.finalTotalBonus) ? snap.finalTotalBonus : 0,
    }
  }
  return { periodStatus, auditLog, lockSnapshot }
}

function readKpiList(raw: unknown, version: 2 | 3 | 4 | 5 = 5): MasterKpi[] | null {
  if (!Array.isArray(raw)) return null
  const seen = new Set<string>()
  const out: MasterKpi[] = []
  for (let index = 0; index < raw.length && out.length < MAX_KPIS; index++) {
    const entry = raw[index]
    if (!entry || typeof entry !== 'object' || Array.isArray(entry)) continue
    const item = entry as Partial<MasterKpi>
    let id = typeof item.id === 'string' && item.id.length > 0 ? item.id.slice(0, 80) : `kpi-restored-${index}`
    if (seen.has(id)) id = `${id}-${index}`
    seen.add(id)
    const name = typeof item.name === 'string' ? item.name.slice(0, 160) : ''
    const unit = typeof item.unit === 'string' ? item.unit.slice(0, 48) : ''
    const kind = KPI_KINDS.includes(item.kind as KpiKind)
      ? (item.kind as KpiKind)
      : inferKpiKind(name, unit)
    const direction = KPI_DIRECTIONS.includes(item.direction as KpiDirection)
      ? (item.direction as KpiDirection)
      : 'higher'
    const inferredGate = inferGate(id, name)
    const gate = GATE_LEVELS.includes(item.gate as GateLevel)
      ? (item.gate as GateLevel)
      : version === 2
        ? inferredGate.gate
        : 'none'
    out.push({
      id,
      name,
      unit,
      kind,
      direction,
      gate,
      gateMinPct:
        gate === 'none'
          ? ''
          : toFieldString(item.gateMinPct, version === 2 ? inferredGate.gateMinPct : '').slice(0, 24),
      weight: toFieldString(item.weight, '0').slice(0, 32),
      target: toFieldString(item.target, '0').slice(0, 32),
      prorate:
        version === 5 && typeof item.prorate === 'boolean'
          ? item.prorate
          : defaultProrateForKind(kind),
    })
  }
  return out
}

function readSalesList(raw: unknown, kpiIds: Set<string>, version: 2 | 3 | 4 | 5 = 5): SalesPerson[] {
  if (!Array.isArray(raw)) return []
  const seen = new Set<string>()
  const usedCodes = new Set<string>()
  const out: SalesPerson[] = []
  for (let index = 0; index < raw.length && out.length < MAX_SALES; index++) {
    const entry = raw[index]
    if (!entry || typeof entry !== 'object' || Array.isArray(entry)) continue
    const item = entry as Partial<SalesPerson> & { actuals?: unknown }
    let id =
      typeof item.id === 'string' && item.id.length > 0 ? item.id.slice(0, 80) : `sales-restored-${index}`
    if (seen.has(id)) id = `${id}-${index}`
    seen.add(id)
    const actuals: Record<string, string> = {}
    if (item.actuals && typeof item.actuals === 'object' && !Array.isArray(item.actuals)) {
      for (const [key, value] of Object.entries(item.actuals as Record<string, unknown>)) {
        if (!kpiIds.has(key)) continue
        actuals[key] = toFieldString(value, '').slice(0, 32)
      }
    }
    // Lengkapi kode yang hilang/ganda (data lama) agar tersimpan sebagai kode unik.
    const role: SalesRole =
      version >= 4 && (item.role === 'manager' || item.role === 'spv' || item.role === 'staff')
        ? item.role
        : 'staff'
    const prefix: Record<SalesRole, string> = { manager: 'MGR', spv: 'SPV', staff: 'STF' }
    const rawCode =
      version === 2 ? '' : toFieldString(item.code, '').trim().slice(0, 32)
    const codeKey = normalizeNameKey(rawCode)
    let code = rawCode
    if (!code || usedCodes.has(codeKey)) {
      let next = out.length + 1
      while (usedCodes.has(`${prefix[role].toLowerCase()}-${String(next).padStart(3, '0')}`)) next++
      code = `${prefix[role]}-${String(next).padStart(3, '0')}`
    }
    usedCodes.add(normalizeNameKey(code))
    out.push({
      id,
      name: typeof item.name === 'string' ? item.name.slice(0, 160) : '',
      code,
      role,
      parentId:
        version >= 4 && typeof item.parentId === 'string' ? item.parentId.slice(0, 80) : '',
      targetFactor:
        version === 2 ? '1' : toFieldString(item.targetFactor, '1').slice(0, 24) || '1',
      actuals,
    })
  }
  return out
}

/** Migrasi lembar v1 (satu tim) menjadi workspace v5: KPI lama jadi master + satu sales. */
export function migrateLegacySheet(raw: unknown): Workspace | null {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null
  const data = raw as {
    version?: unknown
    meta?: Record<string, unknown>
    kpis?: unknown
  }
  if (data.version !== 1) return null
  const metaInput = data.meta && typeof data.meta === 'object' ? data.meta : {}
  const kpisRaw = Array.isArray(data.kpis) ? (data.kpis as Partial<LegacyKpi>[]) : []
  const kpis: MasterKpi[] = []
  const actuals: Record<string, string> = {}
  const seen = new Set<string>()
  for (let index = 0; index < kpisRaw.length && kpis.length < MAX_KPIS; index++) {
    const item = kpisRaw[index] ?? {}
    let id = typeof item.id === 'string' && item.id.length > 0 ? item.id.slice(0, 80) : `kpi-restored-${index}`
    if (seen.has(id)) id = `${id}-${index}`
    seen.add(id)
    const legacyName = typeof item.name === 'string' ? item.name.slice(0, 160) : ''
    const legacyUnit = typeof item.unit === 'string' ? item.unit.slice(0, 48) : ''
    const inferredGate = inferGate(id, legacyName)
    const inferredKind = inferKpiKind(legacyName, legacyUnit)
    kpis.push({
      id,
      name: legacyName,
      unit: legacyUnit,
      kind: inferredKind,
      direction: 'higher',
      gate: inferredGate.gate,
      gateMinPct: inferredGate.gateMinPct,
      weight: toFieldString(item.weight, '0').slice(0, 32),
      target: toFieldString(item.target, '0').slice(0, 32),
      prorate: defaultProrateForKind(inferredKind),
    })
    actuals[id] = toFieldString(item.actual, '0').slice(0, 32)
  }
  const salesName = typeof metaInput.salesName === 'string' ? metaInput.salesName.slice(0, 160) : ''
  return {
    version: 5,
    master: {
      period: typeof metaInput.period === 'string' ? metaInput.period.slice(0, 80) : 'Q1 2027',
      capMax: toFieldString(metaInput.capMax, '120').slice(0, 24),
      baseBonus: toFieldString(metaInput.baseBonus, '5000000').slice(0, 32),
      payout: { ...DEFAULT_PAYOUT_POLICY },
      roleWeights: { ...DEFAULT_ROLE_WEIGHTS },
      kpis,
    },
    sales: [
      {
        id: 'sales-migrated-1',
        name: salesName || 'Sales 1',
        code: 'STF-001',
        role: 'staff',
        parentId: '',
        targetFactor: '1',
        actuals,
      },
    ],
    periodStatus: 'draft',
    auditLog: [],
    lockSnapshot: null,
  }
}

export function parseWorkspaceObject(data: unknown): Workspace | null {
  if (!data || typeof data !== 'object' || Array.isArray(data)) return null
  const record = data as Partial<Workspace> & { master?: unknown }
  const version = (data as { version?: unknown }).version
  if (version === 1) return migrateLegacySheet(data)
  if (version !== 2 && version !== 3 && version !== 4 && version !== 5) return null
  const masterInput =
    record.master && typeof record.master === 'object' && !Array.isArray(record.master)
      ? (record.master as Partial<WorkspaceMaster>)
      : {}
  const kpis = readKpiList(masterInput.kpis, version as 2 | 3 | 4 | 5)
  const resolvedKpis = kpis ?? DEFAULT_MASTER_KPIS.map((row) => ({ ...row }))
  const kpiIds = new Set(resolvedKpis.map((kpi) => kpi.id))
  return {
    version: 5,
    master: {
      period: typeof masterInput.period === 'string' ? masterInput.period.slice(0, 80) : '',
      capMax: toFieldString(masterInput.capMax, '120').slice(0, 24),
      baseBonus: toFieldString(masterInput.baseBonus, '5000000').slice(0, 32),
      payout: readPayout(masterInput.payout),
      roleWeights: readRoleWeights(masterInput.roleWeights),
      kpis: resolvedKpis,
    },
    sales: readSalesList(record.sales, kpiIds, version as 2 | 3 | 4 | 5),
    ...readPeriodFields(record as Record<string, unknown>, version as number),
  }
}

/** Normalisasi payload v1/v2/v3/v4/v5 menjadi workspace v5 (untuk cloud/API). */
export function normalizeWorkspacePayload(value: unknown): Workspace | null {
  return parseWorkspaceObject(value)
}

/** Pulihkan workspace dari localStorage (v5/v4/v3/v2) atau migrasikan lembar v1; rusak → default. */
export function parseStoredWorkspace(raw: string | null): Workspace {
  if (!raw) return createDefaultWorkspace()
  try {
    const parsed = parseWorkspaceObject(JSON.parse(raw))
    return parsed ?? createDefaultWorkspace()
  } catch {
    return createDefaultWorkspace()
  }
}

export type WorkspaceV3 = {
  version: 3
  master: Omit<WorkspaceMaster, 'roleWeights' | 'payout' | 'kpis'> & {
    payout: Pick<PayoutPolicy, 'bonusThresholdPct' | 'maxMultiplierPct' | 'overTargetFactorPct' | 'requiredGateCapPct'>
    kpis: Array<Omit<MasterKpi, 'prorate'>>
  }
  sales: Array<Omit<SalesPerson, 'role' | 'parentId'>>
}

export type WorkspaceV4 = {
  version: 4
  master: Omit<WorkspaceMaster, 'payout' | 'kpis'> & {
    payout: Pick<PayoutPolicy, 'bonusThresholdPct' | 'maxMultiplierPct' | 'overTargetFactorPct' | 'requiredGateCapPct'>
    kpis: Array<Omit<MasterKpi, 'prorate'>>
  }
  sales: SalesPerson[]
}

export type WorkspaceV2 = {
  version: 2
  master: {
    period: string
    capMax: string
    baseBonus: string
    kpis: Array<{ id: string; name: string; unit: string; weight: string; target: string }>
  }
  sales: Array<{ id: string; name: string; actuals: Record<string, string> }>
}

/** Validasi struktural ketat payload v2 lama agar bisa dimigrasikan ke v3 server-side. */
export function isValidWorkspaceV2(value: unknown): value is WorkspaceV2 {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return false
  const data = value as Partial<WorkspaceV2>
  if (data.version !== 2) return false
  const master = data.master as WorkspaceV2['master'] | undefined
  if (!master || typeof master !== 'object' || Array.isArray(master)) return false
  if (typeof master.period !== 'string' || master.period.length > 80) return false
  if (typeof master.capMax !== 'string' || master.capMax.length > 24) return false
  if (typeof master.baseBonus !== 'string' || master.baseBonus.length > 32) return false
  if (!Array.isArray(master.kpis) || master.kpis.length > MAX_KPIS) return false
  const kpiIds = new Set<string>()
  for (const entry of master.kpis) {
    if (!entry || typeof entry !== 'object' || Array.isArray(entry)) return false
    const kpi = entry as Partial<WorkspaceV2['master']['kpis'][number]>
    if (typeof kpi.id !== 'string' || kpi.id.length < 1 || kpi.id.length > 80) return false
    if (kpiIds.has(kpi.id)) return false
    kpiIds.add(kpi.id)
    if (typeof kpi.name !== 'string' || kpi.name.length > 160) return false
    if (typeof kpi.unit !== 'string' || kpi.unit.length > 48) return false
    for (const field of ['weight', 'target'] as const) {
      if (typeof kpi[field] !== 'string' || (kpi[field] as string).length > 32) return false
    }
  }
  if (!Array.isArray(data.sales) || data.sales.length > MAX_SALES) return false
  const salesIds = new Set<string>()
  for (const entry of data.sales) {
    if (!entry || typeof entry !== 'object' || Array.isArray(entry)) return false
    const person = entry as Partial<WorkspaceV2['sales'][number]>
    if (typeof person.id !== 'string' || person.id.length < 1 || person.id.length > 80) return false
    if (salesIds.has(person.id)) return false
    salesIds.add(person.id)
    if (typeof person.name !== 'string' || person.name.length > 160) return false
    if (!person.actuals || typeof person.actuals !== 'object' || Array.isArray(person.actuals)) return false
    const entries = Object.entries(person.actuals as Record<string, unknown>)
    if (entries.length > kpiIds.size) return false
    for (const [key, val] of entries) {
      if (!kpiIds.has(key)) return false
      if (typeof val !== 'string' || val.length > 32) return false
    }
  }
  return true
}

export function migrateWorkspaceV2(value: WorkspaceV2): Workspace {
  return parseWorkspaceObject(value) ?? createDefaultWorkspace()
}

export function migrateWorkspaceV3(value: WorkspaceV3): Workspace {
  return parseWorkspaceObject(value) ?? createDefaultWorkspace()
}

export function migrateWorkspaceV4(value: WorkspaceV4): Workspace {
  return parseWorkspaceObject(value) ?? createDefaultWorkspace()
}

/** Validasi struktural ketat payload v3 untuk migrasi ke v4. */
export function isValidWorkspaceV3(value: unknown): value is WorkspaceV3 {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return false
  const data = value as Partial<WorkspaceV3>
  if (data.version !== 3) return false
  const master = data.master as Partial<WorkspaceV3['master']> | undefined
  if (!master || typeof master !== 'object' || Array.isArray(master)) return false
  if (typeof master.period !== 'string' || master.period.length > 80) return false
  if (typeof master.capMax !== 'string' || master.capMax.length > 24) return false
  if (typeof master.baseBonus !== 'string' || master.baseBonus.length > 32) return false
  const payout = master.payout as Partial<PayoutPolicy> | undefined
  if (!payout || typeof payout !== 'object' || Array.isArray(payout)) return false
  for (const field of [
    'bonusThresholdPct',
    'maxMultiplierPct',
    'overTargetFactorPct',
    'requiredGateCapPct',
  ] as const) {
    if (typeof payout[field] !== 'string' || payout[field].length > 24) return false
  }
  if (!Array.isArray(master.kpis) || master.kpis.length > MAX_KPIS) return false
  const kpiIds = new Set<string>()
  for (const entry of master.kpis) {
    if (!entry || typeof entry !== 'object' || Array.isArray(entry)) return false
    const kpi = entry as Partial<MasterKpi>
    if (typeof kpi.id !== 'string' || kpi.id.length < 1 || kpi.id.length > 80) return false
    if (kpiIds.has(kpi.id)) return false
    kpiIds.add(kpi.id)
    if (typeof kpi.name !== 'string' || kpi.name.length > 160) return false
    if (typeof kpi.unit !== 'string' || kpi.unit.length > 48) return false
    if (!KPI_KINDS.includes(kpi.kind as KpiKind)) return false
    if (!KPI_DIRECTIONS.includes(kpi.direction as KpiDirection)) return false
    if (!GATE_LEVELS.includes(kpi.gate as GateLevel)) return false
    if (typeof kpi.gateMinPct !== 'string' || kpi.gateMinPct.length > 24) return false
    for (const field of ['weight', 'target'] as const) {
      if (typeof kpi[field] !== 'string' || (kpi[field] as string).length > 32) return false
    }
  }
  if (!Array.isArray(data.sales) || data.sales.length > MAX_SALES) return false
  const salesIds = new Set<string>()
  for (const entry of data.sales) {
    if (!entry || typeof entry !== 'object' || Array.isArray(entry)) return false
    const person = entry as Partial<WorkspaceV3['sales'][number]>
    if (typeof person.id !== 'string' || person.id.length < 1 || person.id.length > 80) return false
    if (salesIds.has(person.id)) return false
    salesIds.add(person.id)
    if (typeof person.name !== 'string' || person.name.length > 160) return false
    if (typeof person.code !== 'string' || person.code.length > 32) return false
    if (typeof person.targetFactor !== 'string' || person.targetFactor.length > 24) return false
    if (!person.actuals || typeof person.actuals !== 'object' || Array.isArray(person.actuals)) return false
    const entries = Object.entries(person.actuals as Record<string, unknown>)
    if (entries.length > kpiIds.size) return false
    for (const [key, val] of entries) {
      if (!kpiIds.has(key)) return false
      if (typeof val !== 'string' || val.length > 32) return false
    }
  }
  return true
}

/** Validasi struktural ketat payload v4 untuk migrasi ke v5. */
export function isValidWorkspaceV4(value: unknown): value is WorkspaceV4 {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return false
  const data = value as Partial<WorkspaceV4>
  if (data.version !== 4) return false
  const master = data.master as Partial<WorkspaceV4['master']> | undefined
  if (!master || typeof master !== 'object' || Array.isArray(master)) return false
  if (typeof master.period !== 'string' || master.period.length > 80) return false
  if (typeof master.capMax !== 'string' || master.capMax.length > 24) return false
  if (typeof master.baseBonus !== 'string' || master.baseBonus.length > 32) return false
  const payout = master.payout as Partial<PayoutPolicy> | undefined
  if (!payout || typeof payout !== 'object' || Array.isArray(payout)) return false
  for (const field of [
    'bonusThresholdPct',
    'maxMultiplierPct',
    'overTargetFactorPct',
    'requiredGateCapPct',
  ] as const) {
    if (typeof payout[field] !== 'string' || payout[field].length > 24) return false
  }
  const roleWeights = master.roleWeights as Partial<RoleWeights> | undefined
  if (!roleWeights || typeof roleWeights !== 'object' || Array.isArray(roleWeights)) return false
  for (const field of ['manager', 'spv', 'staff'] as const) {
    if (typeof roleWeights[field] !== 'string' || roleWeights[field].length > 24) return false
  }
  if (!Array.isArray(master.kpis) || master.kpis.length > MAX_KPIS) return false
  const kpiIds = new Set<string>()
  for (const entry of master.kpis) {
    if (!entry || typeof entry !== 'object' || Array.isArray(entry)) return false
    const kpi = entry as Partial<MasterKpi>
    if (typeof kpi.id !== 'string' || kpi.id.length < 1 || kpi.id.length > 80) return false
    if (kpiIds.has(kpi.id)) return false
    kpiIds.add(kpi.id)
    if (typeof kpi.name !== 'string' || kpi.name.length > 160) return false
    if (typeof kpi.unit !== 'string' || kpi.unit.length > 48) return false
    if (!KPI_KINDS.includes(kpi.kind as KpiKind)) return false
    if (!KPI_DIRECTIONS.includes(kpi.direction as KpiDirection)) return false
    if (!GATE_LEVELS.includes(kpi.gate as GateLevel)) return false
    if (typeof kpi.gateMinPct !== 'string' || kpi.gateMinPct.length > 24) return false
    for (const field of ['weight', 'target'] as const) {
      if (typeof kpi[field] !== 'string' || (kpi[field] as string).length > 32) return false
    }
  }
  if (!Array.isArray(data.sales) || data.sales.length > MAX_SALES) return false
  const salesIds = new Set<string>()
  const SALES_ROLES: SalesRole[] = ['manager', 'spv', 'staff']
  for (const entry of data.sales) {
    if (!entry || typeof entry !== 'object' || Array.isArray(entry)) return false
    const person = entry as Partial<SalesPerson>
    if (typeof person.id !== 'string' || person.id.length < 1 || person.id.length > 80) return false
    if (salesIds.has(person.id)) return false
    salesIds.add(person.id)
    if (typeof person.name !== 'string' || person.name.length > 160) return false
    if (typeof person.code !== 'string' || person.code.length > 32) return false
    if (!SALES_ROLES.includes(person.role as SalesRole)) return false
    if (typeof person.parentId !== 'string' || person.parentId.length > 80) return false
    if (typeof person.targetFactor !== 'string' || person.targetFactor.length > 24) return false
    if (!person.actuals || typeof person.actuals !== 'object' || Array.isArray(person.actuals)) return false
    const entries = Object.entries(person.actuals as Record<string, unknown>)
    if (entries.length > kpiIds.size) return false
    for (const [key, val] of entries) {
      if (!kpiIds.has(key)) return false
      if (typeof val !== 'string' || val.length > 32) return false
    }
  }
  return true
}

/** Validasi struktural ketat payload v5 untuk batas API/cloud. Nilai bisnis yang tidak valid tetap lolos sebagai draft. */
export function isValidWorkspace(value: unknown): value is Workspace {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return false
  const data = value as Partial<Workspace>
  if (data.version !== 5) return false
  const PERIOD_STATUSES: PeriodStatus[] = ['draft', 'final', 'locked']
  if (!PERIOD_STATUSES.includes(data.periodStatus as PeriodStatus)) return false
  if (!Array.isArray(data.auditLog) || data.auditLog.length > MAX_AUDIT_ENTRIES) return false
  for (const entry of data.auditLog) {
    if (!entry || typeof entry !== 'object' || Array.isArray(entry)) return false
    const item = entry as Partial<AuditEntry>
    for (const field of ['at', 'actor', 'action', 'detail'] as const) {
      if (typeof item[field] !== 'string' || (item[field] as string).length > 240) return false
    }
  }
  if (data.lockSnapshot !== null) {
    const snap = data.lockSnapshot as Partial<LockSnapshot> | undefined
    if (!snap || typeof snap !== 'object' || Array.isArray(snap)) return false
    if (typeof snap.at !== 'string' || snap.at.length > 40) return false
    if (typeof snap.period !== 'string' || snap.period.length > 80) return false
    for (const field of ['totalSales', 'finalSalesCount', 'weightedAverageScore', 'finalTotalBonus'] as const) {
      if (typeof snap[field] !== 'number' || !Number.isFinite(snap[field])) return false
    }
  }
  const master = data.master as Partial<WorkspaceMaster> | undefined
  if (!master || typeof master !== 'object' || Array.isArray(master)) return false
  if (typeof master.period !== 'string' || master.period.length > 80) return false
  if (typeof master.capMax !== 'string' || master.capMax.length > 24) return false
  if (typeof master.baseBonus !== 'string' || master.baseBonus.length > 32) return false
  const payout = master.payout as Partial<PayoutPolicy> | undefined
  if (!payout || typeof payout !== 'object' || Array.isArray(payout)) return false
  for (const field of [
    'bonusThresholdPct',
    'maxMultiplierPct',
    'overTargetFactorPct',
    'requiredGateCapPct',
    'benefitFloorPct',
    'managerAccountabilityPct',
    'spvAccountabilityPct',
  ] as const) {
    if (typeof payout[field] !== 'string' || payout[field].length > 24) return false
  }
  const roleWeights = master.roleWeights as Partial<RoleWeights> | undefined
  if (!roleWeights || typeof roleWeights !== 'object' || Array.isArray(roleWeights)) return false
  for (const field of ['manager', 'spv', 'staff'] as const) {
    if (typeof roleWeights[field] !== 'string' || roleWeights[field].length > 24) return false
  }
  if (!Array.isArray(master.kpis) || master.kpis.length > MAX_KPIS) return false
  const kpiIds = new Set<string>()
  for (const entry of master.kpis) {
    if (!entry || typeof entry !== 'object' || Array.isArray(entry)) return false
    const kpi = entry as Partial<MasterKpi>
    if (typeof kpi.id !== 'string' || kpi.id.length < 1 || kpi.id.length > 80) return false
    if (kpiIds.has(kpi.id)) return false
    kpiIds.add(kpi.id)
    if (typeof kpi.name !== 'string' || kpi.name.length > 160) return false
    if (typeof kpi.unit !== 'string' || kpi.unit.length > 48) return false
    if (!KPI_KINDS.includes(kpi.kind as KpiKind)) return false
    if (!KPI_DIRECTIONS.includes(kpi.direction as KpiDirection)) return false
    if (!GATE_LEVELS.includes(kpi.gate as GateLevel)) return false
    if (typeof kpi.gateMinPct !== 'string' || kpi.gateMinPct.length > 24) return false
    if (typeof kpi.prorate !== 'boolean') return false
    for (const field of ['weight', 'target'] as const) {
      if (typeof kpi[field] !== 'string' || (kpi[field] as string).length > 32) return false
    }
  }
  if (!Array.isArray(data.sales) || data.sales.length > MAX_SALES) return false
  const salesIds = new Set<string>()
  const SALES_ROLES: SalesRole[] = ['manager', 'spv', 'staff']
  for (const entry of data.sales) {
    if (!entry || typeof entry !== 'object' || Array.isArray(entry)) return false
    const person = entry as Partial<SalesPerson>
    if (typeof person.id !== 'string' || person.id.length < 1 || person.id.length > 80) return false
    if (salesIds.has(person.id)) return false
    salesIds.add(person.id)
    if (typeof person.name !== 'string' || person.name.length > 160) return false
    if (typeof person.code !== 'string' || person.code.length > 32) return false
    if (!SALES_ROLES.includes(person.role as SalesRole)) return false
    if (typeof person.parentId !== 'string' || person.parentId.length > 80) return false
    if (typeof person.targetFactor !== 'string' || person.targetFactor.length > 24) return false
    if (!person.actuals || typeof person.actuals !== 'object' || Array.isArray(person.actuals)) return false
    const entries = Object.entries(person.actuals as Record<string, unknown>)
    if (entries.length > kpiIds.size) return false
    for (const [key, val] of entries) {
      if (!kpiIds.has(key)) return false
      if (typeof val !== 'string' || val.length > 32) return false
    }
  }
  return true
}

/** Validasi longgar payload v1 lama agar baris cloud lama tetap bisa dimigrasikan. */
export function isValidLegacySheet(value: unknown): boolean {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return false
  const data = value as { version?: unknown; meta?: unknown; kpis?: unknown }
  if (data.version !== 1) return false
  if (!data.meta || typeof data.meta !== 'object' || Array.isArray(data.meta)) return false
  if (!Array.isArray(data.kpis) || data.kpis.length > MAX_KPIS) return false
  const meta = data.meta as Record<string, unknown>
  for (const field of ['salesName', 'period', 'capMax', 'baseBonus']) {
    if (typeof meta[field] !== 'string') return false
  }
  for (const entry of data.kpis) {
    if (!entry || typeof entry !== 'object' || Array.isArray(entry)) return false
    const row = entry as Record<string, unknown>
    if (typeof row.id !== 'string' || row.id.length < 1 || row.id.length > 80) return false
    if (typeof row.name !== 'string' || row.name.length > 160) return false
    if (typeof row.unit !== 'string' || row.unit.length > 48) return false
    for (const field of ['weight', 'target', 'actual']) {
      if (typeof row[field] !== 'string' || (row[field] as string).length > 32) return false
    }
  }
  return true
}

/** Izinkan hanya angka dan satu pemisah desimal (titik atau koma). */
export function sanitizeDecimalInput(input: string): string {
  let out = ''
  let hasSeparator = false
  for (const ch of input) {
    if (ch >= '0' && ch <= '9') {
      out += ch
    } else if ((ch === '.' || ch === ',') && !hasSeparator) {
      out += ch
      hasSeparator = true
    }
  }
  return out.slice(0, 15)
}

/** Izinkan hanya digit untuk input Rupiah. */
export function sanitizeDigitsInput(input: string): string {
  return input.replace(/[^0-9]/g, '').slice(0, 15)
}

/** Input bilangan bulat (tipe jumlah): hanya digit. */
export function sanitizeIntegerInput(input: string): string {
  return sanitizeDigitsInput(input)
}

/** Sanitasi input menurut tipe KPI: jumlah hanya digit, tipe lain desimal. */
export function sanitizeKindInput(input: string, kind: KpiKind): string {
  return kind === 'count' ? sanitizeIntegerInput(input) : sanitizeDecimalInput(input)
}

/** Tampilkan string digit Rupiah dengan pemisah ribuan Indonesia. */
export function formatRupiahInput(raw: string): string {
  const digits = raw.replace(/[^0-9]/g, '')
  if (digits === '') return ''
  return integerFormatter.format(Number(digits))
}
