export type KpiRow = {
  id: string
  name: string
  unit: string
  weight: string
  target: string
  actual: string
}

export type SheetMeta = {
  salesName: string
  period: string
  capMax: string
  baseBonus: string
}

export type SheetState = {
  version: 1
  meta: SheetMeta
  kpis: KpiRow[]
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
}

export const STORAGE_KEY = 'takar.sheet.v1'
export const WEIGHT_TOLERANCE = 1e-6
const SCORE_EPSILON = 1e-9

export const DEFAULT_META: SheetMeta = {
  salesName: 'Tim Sales B2B',
  period: 'Q1 2027',
  capMax: '120',
  baseBonus: '5000000',
}

export const DEFAULT_KPIS: KpiRow[] = [
  { id: 'kpi-revenue', name: 'Revenue / Omzet Penjualan', unit: 'Rp Juta', weight: '40', target: '500', actual: '460' },
  { id: 'kpi-gpm', name: 'Gross Profit Margin (GPM)', unit: '%', weight: '15', target: '20', actual: '21' },
  { id: 'kpi-akuisisi', name: 'Akuisisi Klien Baru (PO Baru)', unit: 'Klien', weight: '15', target: '4', actual: '3' },
  { id: 'kpi-collection', name: 'Collection Rate (Piutang Lancar)', unit: '%', weight: '15', target: '90', actual: '88' },
  { id: 'kpi-conversion', name: 'Conversion Rate (Quotation ke PO)', unit: '%', weight: '10', target: '25', actual: '26' },
  { id: 'kpi-crm', name: 'Kepatuhan CRM & Laporan', unit: 'Minggu', weight: '5', target: '4', actual: '4' },
]

export const STATUS_LABELS: Record<PerformanceStatus, string> = {
  optimal: 'Optimal',
  partial: 'Memenuhi Sebagian',
  below: 'Di Bawah Target',
}

export function createDefaultSheet(): SheetState {
  return {
    version: 1,
    meta: { ...DEFAULT_META },
    kpis: DEFAULT_KPIS.map((row) => ({ ...row })),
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

export function clamp(value: number, min: number, max: number): number {
  return Math.min(Math.max(value, min), max)
}

export function effectiveCapMax(raw: string): number {
  const parsed = parseNumber(raw)
  if (parsed <= 0) return 120
  return clamp(parsed, 100, 200)
}

/** Hitung seluruh lembar KPI. Fungsi murni: tidak menyentuh DOM maupun localStorage. */
export function computeSheet(sheet: SheetState): SheetComputation {
  const capMax = effectiveCapMax(sheet.meta.capMax)
  const baseBonus = Math.max(0, parseNumber(sheet.meta.baseBonus))

  let totalWeight = 0
  let finalScore = 0

  const rows = sheet.kpis.map((kpi) => {
    const weight = Math.max(0, parseNumber(kpi.weight))
    const target = Math.max(0, parseNumber(kpi.target))
    const actual = Math.max(0, parseNumber(kpi.actual))
    const rawPct = target > 0 ? (actual / target) * 100 : 0
    const cappedPct = Math.min(rawPct, capMax)
    const weightedScore = (cappedPct / 100) * weight

    totalWeight += weight
    finalScore += weightedScore

    return {
      id: kpi.id,
      weight,
      target,
      actual,
      rawPct,
      cappedPct,
      weightedScore,
      isCapped: rawPct - capMax > 1e-9,
      gapToTarget: Math.min(rawPct, 100) - 100,
    }
  })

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

export function createKpiId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `kpi-${crypto.randomUUID()}`
  }
  return `kpi-${Date.now()}-${Math.floor(Math.random() * 1e6)}`
}

/** Validasi longgar data localStorage; jika rusak, kembali ke template standar. */
export function parseStoredSheet(raw: string | null): SheetState {
  if (!raw) return createDefaultSheet()
  try {
    const data = JSON.parse(raw) as Partial<SheetState> | null
    if (!data || typeof data !== 'object' || data.version !== 1) return createDefaultSheet()
    const metaInput = (data.meta ?? {}) as Partial<SheetMeta>
    const meta: SheetMeta = {
      salesName: typeof metaInput.salesName === 'string' ? metaInput.salesName : DEFAULT_META.salesName,
      period: typeof metaInput.period === 'string' ? metaInput.period : DEFAULT_META.period,
      capMax: toFieldString(metaInput.capMax, DEFAULT_META.capMax),
      baseBonus: toFieldString(metaInput.baseBonus, DEFAULT_META.baseBonus),
    }
    if (!Array.isArray(data.kpis)) return { version: 1, meta, kpis: DEFAULT_KPIS.map((row) => ({ ...row })) }
    const kpis: KpiRow[] = data.kpis.map((entry, index) => {
      const item = (entry ?? {}) as Partial<KpiRow>
      return {
        id: typeof item.id === 'string' && item.id.length > 0 ? item.id : `kpi-restored-${index}`,
        name: typeof item.name === 'string' ? item.name : '',
        unit: typeof item.unit === 'string' ? item.unit : '',
        weight: toFieldString(item.weight, '0'),
        target: toFieldString(item.target, '0'),
        actual: toFieldString(item.actual, '0'),
      }
    })
    return { version: 1, meta, kpis }
  } catch {
    return createDefaultSheet()
  }
}

export const MAX_KPIS = 100

/** Validasi ketat payload lembar KPI untuk batas API/cloud (bukan pemulihan lunak). */
export function isValidSheet(value: unknown): value is SheetState {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return false
  const data = value as Partial<SheetState>
  if (data.version !== 1) return false
  const meta = data.meta as Partial<SheetMeta> | undefined
  if (!meta || typeof meta !== 'object' || Array.isArray(meta)) return false
  const metaFields = ['salesName', 'period', 'capMax', 'baseBonus'] as const
  for (const field of metaFields) {
    if (typeof meta[field] !== 'string') return false
  }
  if ((meta.salesName as string).length > 160 || (meta.period as string).length > 80) return false
  if ((meta.capMax as string).length > 24 || (meta.baseBonus as string).length > 32) return false
  if (!Array.isArray(data.kpis) || data.kpis.length > MAX_KPIS) return false
  for (const entry of data.kpis) {
    if (!entry || typeof entry !== 'object' || Array.isArray(entry)) return false
    const row = entry as Partial<KpiRow>
    if (typeof row.id !== 'string' || row.id.length < 1 || row.id.length > 80) return false
    if (typeof row.name !== 'string' || row.name.length > 160) return false
    if (typeof row.unit !== 'string' || row.unit.length > 48) return false
    for (const field of ['weight', 'target', 'actual'] as const) {
      if (typeof row[field] !== 'string' || (row[field] as string).length > 32) return false
    }
  }
  return true
}

function toFieldString(value: unknown, fallback: string): string {
  if (typeof value === 'string') return value
  if (typeof value === 'number' && Number.isFinite(value)) return String(value)
  return fallback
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
