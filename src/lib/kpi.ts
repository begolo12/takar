export type MasterKpi = {
  id: string
  name: string
  unit: string
  weight: string
  target: string
}

export type SalesPerson = {
  id: string
  name: string
  actuals: Record<string, string>
}

export type WorkspaceMaster = {
  period: string
  capMax: string
  baseBonus: string
  kpis: MasterKpi[]
}

export type Workspace = {
  version: 2
  master: WorkspaceMaster
  sales: SalesPerson[]
}

export type PerformanceStatus = 'optimal' | 'partial' | 'below'

export type KpiComputation = {
  id: string
  weight: number
  target: number
  actual: number
  rawPct: number
  cappedPct: number
  weightedScore: number
  isCapped: boolean
  gapToTarget: number
  /** Realisasi kosong tidak sama dengan nol; baris tetap dihitung 0 untuk pratinjau. */
  actualMissing: boolean
  /** Nilai realisasi tersimpan tidak berupa angka >= 0 yang valid. */
  actualInvalid: boolean
}

export type SheetComputation = {
  rows: KpiComputation[]
  totalWeight: number
  weightDelta: number
  weightValid: boolean
  finalScore: number
  status: PerformanceStatus
  statusLabel: string
  multiplier: number
  baseBonus: number
  bonusAmount: number
  bonusNote: string
  missingKpiIds: string[]
  invalidKpiIds: string[]
  dataComplete: boolean
}

export type PersonComputation = {
  salesId: string
  computed: SheetComputation
}

export type WorkspaceComputation = {
  persons: PersonComputation[]
  totalSales: number
  validSalesCount: number
  averageScore: number
  totalBonus: number
}

export type NameIssue = 'missing' | 'duplicate'

export type RuleIssueCode =
  | 'master-empty'
  | 'period-missing'
  | 'bonus-invalid'
  | 'kpi-name-missing'
  | 'kpi-name-duplicate'
  | 'kpi-unit-missing'
  | 'kpi-weight-invalid'
  | 'kpi-weight-total'
  | 'kpi-target-invalid'
  | 'sales-empty'
  | 'sales-name-missing'
  | 'sales-name-duplicate'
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
  weight?: boolean
  target?: boolean
}

export type MasterValidation = {
  valid: boolean
  periodValid: boolean
  bonusValid: boolean
  weight: { totalWeight: number; weightDelta: number; weightValid: boolean }
  rows: Record<string, KpiRuleIssues>
  issues: RuleIssue[]
}

export type PersonValidation = {
  valid: boolean
  nameValid: boolean
  nameIssue?: NameIssue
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

export const STORAGE_KEY = 'kpi-sales-calculator.workspace.v2'
export const LEGACY_STORAGE_KEYS = ['takar.workspace.v2', 'takar.sheet.v1'] as const
export const WEIGHT_TOLERANCE = 1e-6
const SCORE_EPSILON = 1e-9

export const DEFAULT_MASTER_KPIS: MasterKpi[] = [
  { id: 'kpi-revenue', name: 'Revenue / Omzet Penjualan', unit: 'Rp Juta', weight: '40', target: '500' },
  { id: 'kpi-gpm', name: 'Gross Profit Margin (GPM)', unit: '%', weight: '15', target: '20' },
  { id: 'kpi-akuisisi', name: 'Akuisisi Klien Baru (PO Baru)', unit: 'Klien', weight: '15', target: '4' },
  { id: 'kpi-collection', name: 'Collection Rate (Piutang Lancar)', unit: '%', weight: '15', target: '90' },
  { id: 'kpi-conversion', name: 'Conversion Rate (Quotation ke PO)', unit: '%', weight: '10', target: '25' },
  { id: 'kpi-crm', name: 'Kepatuhan CRM & Laporan', unit: 'Minggu', weight: '5', target: '4' },
]

export const DEFAULT_SALES: SalesPerson[] = [
  {
    id: 'sales-andi',
    name: 'Andi Pratama',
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
}

export function createDefaultWorkspace(): Workspace {
  return {
    version: 2,
    master: {
      period: 'Q1 2027',
      capMax: '120',
      baseBonus: '5000000',
      kpis: DEFAULT_MASTER_KPIS.map((row) => ({ ...row })),
    },
    sales: DEFAULT_SALES.map((person) => ({ ...person, actuals: { ...person.actuals } })),
  }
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
  if (raw === '' || !/^[0-9][0-9.,]*$/.test(raw)) return null
  const normalized = raw.includes(',')
    ? raw.includes('.') && raw.lastIndexOf('.') > raw.lastIndexOf(',')
      ? raw.replace(/,/g, '')
      : raw.replace(/\./g, '').replace(',', '.')
    : raw
  if (!/^[0-9]+(\.[0-9]+)?$/.test(normalized)) return null
  const parsed = Number(normalized)
  return Number.isFinite(parsed) ? parsed : null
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
  weight: string
  target: string
  actual: string
}

/** Hitung KPI dari definisi master + nilai realisasi. Fungsi murni tanpa DOM/localStorage. */
export function computeKpis(
  master: Pick<WorkspaceMaster, 'capMax' | 'baseBonus'>,
  items: KpiInput[],
): SheetComputation {
  const capMax = effectiveCapMax(master.capMax)
  const baseBonus = Math.max(0, parseNumber(master.baseBonus))

  let totalWeight = 0
  let finalScore = 0

  const rows = items.map((item) => {
    const weight = Math.max(0, parseNumber(item.weight))
    const target = Math.max(0, parseNumber(item.target))
    const rawActual = String(item.actual ?? '')
    const parsedActual = parseNumericField(rawActual)
    const actualMissing = rawActual.trim() === ''
    const actualInvalid = !actualMissing && (parsedActual === null || parsedActual < 0)
    const actual = Math.max(0, parseNumber(item.actual))
    const rawPct = target > 0 ? (actual / target) * 100 : 0
    const cappedPct = Math.min(rawPct, capMax)
    const weightedScore = (cappedPct / 100) * weight

    totalWeight += weight
    finalScore += weightedScore

    return {
      id: item.id,
      weight,
      target,
      actual,
      rawPct,
      cappedPct,
      weightedScore,
      isCapped: rawPct - capMax > 1e-9,
      gapToTarget: Math.min(rawPct, 100) - 100,
      actualMissing,
      actualInvalid,
    }
  })

  const missingKpiIds = rows.filter((row) => row.actualMissing).map((row) => row.id)
  const invalidKpiIds = rows.filter((row) => row.actualInvalid).map((row) => row.id)
  const dataComplete = rows.length > 0 && missingKpiIds.length === 0 && invalidKpiIds.length === 0
  const weightDelta = totalWeight - 100
  const weightValid = Math.abs(weightDelta) < WEIGHT_TOLERANCE

  let status: PerformanceStatus = 'below'
  if (finalScore >= 100 - SCORE_EPSILON) status = 'optimal'
  else if (finalScore >= 85 - SCORE_EPSILON) status = 'partial'

  const multiplier = status === 'below' ? 0 : finalScore / 100
  const bonusAmount = Math.round(baseBonus * multiplier)

  return {
    rows,
    totalWeight,
    weightDelta,
    weightValid,
    finalScore,
    status,
    statusLabel: STATUS_LABELS[status],
    multiplier,
    baseBonus,
    bonusAmount,
    bonusNote:
      status === 'below'
        ? 'Skor < 85%: belum memenuhi syarat insentif'
        : `Multiplier ${formatPercent(multiplier * 100, 1)} dari bonus dasar`,
    missingKpiIds,
    invalidKpiIds,
    dataComplete,
  }
}

export function computePerson(master: WorkspaceMaster, person: SalesPerson): SheetComputation {
  return computeKpis(
    master,
    master.kpis.map((kpi) => ({
      id: kpi.id,
      weight: kpi.weight,
      target: kpi.target,
      actual: person.actuals[kpi.id] ?? '',
    })),
  )
}

export function computeWorkspace(workspace: Workspace): WorkspaceComputation {
  const persons: PersonComputation[] = workspace.sales.map((person) => ({
    salesId: person.id,
    computed: computePerson(workspace.master, person),
  }))
  const totalSales = persons.length
  const validSalesCount = persons.filter(
    (item) => item.computed.weightValid && item.computed.dataComplete,
  ).length
  const averageScore =
    totalSales > 0 ? persons.reduce((sum, item) => sum + item.computed.finalScore, 0) / totalSales : 0
  const totalBonus = persons.reduce((sum, item) => sum + item.computed.bonusAmount, 0)
  return { persons, totalSales, validSalesCount, averageScore, totalBonus }
}

/** Bobot master dipakai bersama; valid bila totalnya tepat 100%. */
export function masterWeightValid(kpis: MasterKpi[]): { totalWeight: number; weightDelta: number; weightValid: boolean } {
  const totalWeight = kpis.reduce((sum, kpi) => sum + Math.max(0, parseNumber(kpi.weight)), 0)
  const weightDelta = totalWeight - 100
  return { totalWeight, weightDelta, weightValid: Math.abs(weightDelta) < WEIGHT_TOLERANCE }
}

/**
 * Validasi aturan master sebelum hasil KPI boleh difinalkan:
 * periode terisi, target bonus > 0, minimal 1 indikator, nama & satuan terisi,
 * nama unik, bobot > 0 dengan total 100%, dan target > 0.
 */
export function validateMaster(master: WorkspaceMaster): MasterValidation {
  const periodValid = master.period.trim().length > 0
  const bonusValue = parseNumericField(master.baseBonus)
  const bonusValid = bonusValue !== null && bonusValue > 0
  const weight = masterWeightValid(master.kpis)
  const rows: Record<string, KpiRuleIssues> = {}
  const issues: RuleIssue[] = []

  if (master.kpis.length === 0) {
    issues.push({ code: 'master-empty', message: 'Tambahkan minimal satu indikator KPI.' })
  }
  if (!periodValid) {
    issues.push({ code: 'period-missing', message: 'Periode evaluasi wajib diisi.' })
  }
  if (!bonusValid) {
    issues.push({ code: 'bonus-invalid', message: 'Target bonus penuh harus lebih dari Rp 0.' })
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

    if (kpi.unit.trim().length === 0) {
      row.unit = true
      issues.push({
        code: 'kpi-unit-missing',
        message: `Satuan ${label} wajib diisi.`,
        kpiId: kpi.id,
      })
    }

    const weightValue = parseNumericField(kpi.weight)
    if (weightValue === null || weightValue <= 0) {
      row.weight = true
      issues.push({
        code: 'kpi-weight-invalid',
        message: `Bobot ${label} harus berupa angka lebih dari 0%.`,
        kpiId: kpi.id,
      })
    }

    const targetValue = parseNumericField(kpi.target)
    if (targetValue === null || targetValue <= 0) {
      row.target = true
      issues.push({
        code: 'kpi-target-invalid',
        message: `Target ${label} harus berupa angka lebih dari 0.`,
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
    master.kpis.length > 0 &&
    weight.weightValid &&
    rowIssueCount === 0

  return {
    valid,
    periodValid,
    bonusValid,
    weight,
    rows,
    issues,
  }
}

/**
 * Validasi aturan sales: minimal 1 sales, nama wajib & unik (tanpa beda kapital),
 * serta seluruh realisasi tiap indikator wajib diisi angka >= 0.
 * Realisasi kosong tidak dianggap nol.
 */
export function validateSales(master: WorkspaceMaster, sales: SalesPerson[]): SalesValidation {
  const persons: Record<string, PersonValidation> = {}
  const issues: RuleIssue[] = []

  if (sales.length === 0) {
    issues.push({ code: 'sales-empty', message: 'Tambahkan minimal satu sales.' })
  }

  const nameCounts = new Map<string, number>()
  for (const person of sales) {
    const key = normalizeNameKey(person.name)
    if (key) nameCounts.set(key, (nameCounts.get(key) ?? 0) + 1)
  }
  sales.forEach((person, index) => {
    const personIssues: RuleIssue[] = []
    const nameKey = normalizeNameKey(person.name)
    const displayName = person.name.trim() || `sales baris ${index + 1}`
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
      const parsed = parseNumericField(raw)
      if (parsed === null || parsed < 0) {
        invalidKpiIds.push(kpi.id)
        personIssues.push({
          code: 'actual-invalid',
          message: `Realisasi ${label} untuk ${displayName} harus berupa angka >= 0.`,
          salesId: person.id,
          kpiId: kpi.id,
        })
      }
    })

    const valid =
      nameIssue === undefined && master.kpis.length > 0 && missingKpiIds.length === 0 && invalidKpiIds.length === 0

    persons[person.id] = {
      valid,
      nameValid: nameIssue === undefined,
      nameIssue,
      missingKpiIds,
      invalidKpiIds,
      issues: personIssues,
    }
  })

  // Isu nama ganda dicatat sekali di daftar global, tetapi tetap tersedia per sales.
  const seenDuplicateNames = new Set<string>()
  for (const person of sales) {
    for (const issue of persons[person.id]?.issues ?? []) {
      if (issue.code === 'sales-name-duplicate') {
        const key = normalizeNameKey(person.name)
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
  const used = new Set(sales.map((person) => normalizeNameKey(person.name)))
  let index = sales.length + 1
  while (used.has(`sales ${index}`)) index++
  return `Sales ${index}`
}

export const MAX_KPIS = 100
export const MAX_SALES = 50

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

function readKpiList(raw: unknown): MasterKpi[] | null {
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
    out.push({
      id,
      name: typeof item.name === 'string' ? item.name.slice(0, 160) : '',
      unit: typeof item.unit === 'string' ? item.unit.slice(0, 48) : '',
      weight: toFieldString(item.weight, '0').slice(0, 32),
      target: toFieldString(item.target, '0').slice(0, 32),
    })
  }
  return out
}

function readSalesList(raw: unknown, kpiIds: Set<string>): SalesPerson[] {
  if (!Array.isArray(raw)) return []
  const seen = new Set<string>()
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
    out.push({
      id,
      name: typeof item.name === 'string' ? item.name.slice(0, 160) : '',
      actuals,
    })
  }
  return out
}

/** Migrasi lembar v1 (satu tim) menjadi workspace v2: KPI lama jadi master + satu sales. */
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
    kpis.push({
      id,
      name: typeof item.name === 'string' ? item.name.slice(0, 160) : '',
      unit: typeof item.unit === 'string' ? item.unit.slice(0, 48) : '',
      weight: toFieldString(item.weight, '0').slice(0, 32),
      target: toFieldString(item.target, '0').slice(0, 32),
    })
    actuals[id] = toFieldString(item.actual, '0').slice(0, 32)
  }
  const salesName = typeof metaInput.salesName === 'string' ? metaInput.salesName.slice(0, 160) : ''
  return {
    version: 2,
    master: {
      period: typeof metaInput.period === 'string' ? metaInput.period.slice(0, 80) : 'Q1 2027',
      capMax: toFieldString(metaInput.capMax, '120').slice(0, 24),
      baseBonus: toFieldString(metaInput.baseBonus, '5000000').slice(0, 32),
      kpis,
    },
    sales: [
      {
        id: 'sales-migrated-1',
        name: salesName || 'Sales 1',
        actuals,
      },
    ],
  }
}

function parseWorkspaceObject(data: unknown): Workspace | null {
  if (!data || typeof data !== 'object' || Array.isArray(data)) return null
  const record = data as Partial<Workspace> & { master?: unknown }
  const version = (data as { version?: unknown }).version
  if (version === 1) return migrateLegacySheet(data)
  if (version !== 2) return null
  const masterInput =
    record.master && typeof record.master === 'object' && !Array.isArray(record.master)
      ? (record.master as Partial<WorkspaceMaster>)
      : {}
  const kpis = readKpiList(masterInput.kpis)
  const resolvedKpis = kpis ?? DEFAULT_MASTER_KPIS.map((row) => ({ ...row }))
  const kpiIds = new Set(resolvedKpis.map((kpi) => kpi.id))
  return {
    version: 2,
    master: {
      period: typeof masterInput.period === 'string' ? masterInput.period.slice(0, 80) : '',
      capMax: toFieldString(masterInput.capMax, '120').slice(0, 24),
      baseBonus: toFieldString(masterInput.baseBonus, '5000000').slice(0, 32),
      kpis: resolvedKpis,
    },
    sales: readSalesList(record.sales, kpiIds),
  }
}

/** Pulihkan workspace dari localStorage (v2) atau migrasikan lembar v1; rusak → default. */
export function parseStoredWorkspace(raw: string | null): Workspace {
  if (!raw) return createDefaultWorkspace()
  try {
    const parsed = parseWorkspaceObject(JSON.parse(raw))
    return parsed ?? createDefaultWorkspace()
  } catch {
    return createDefaultWorkspace()
  }
}

/** Validasi ketat payload workspace untuk batas API/cloud. */
export function isValidWorkspace(value: unknown): value is Workspace {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return false
  const data = value as Partial<Workspace>
  if (data.version !== 2) return false
  const master = data.master as Partial<WorkspaceMaster> | undefined
  if (!master || typeof master !== 'object' || Array.isArray(master)) return false
  if (typeof master.period !== 'string' || master.period.length > 80) return false
  if (typeof master.capMax !== 'string' || master.capMax.length > 24) return false
  if (typeof master.baseBonus !== 'string' || master.baseBonus.length > 32) return false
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
    for (const field of ['weight', 'target'] as const) {
      if (typeof kpi[field] !== 'string' || (kpi[field] as string).length > 32) return false
    }
  }
  if (!Array.isArray(data.sales) || data.sales.length > MAX_SALES) return false
  const salesIds = new Set<string>()
  for (const entry of data.sales) {
    if (!entry || typeof entry !== 'object' || Array.isArray(entry)) return false
    const person = entry as Partial<SalesPerson>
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

/** Tampilkan string digit Rupiah dengan pemisah ribuan Indonesia. */
export function formatRupiahInput(raw: string): string {
  const digits = raw.replace(/[^0-9]/g, '')
  if (digits === '') return ''
  return integerFormatter.format(Number(digits))
}
