import {
  isValidLegacySheet,
  isValidWorkspace,
  isValidWorkspaceV3,
  isValidWorkspaceV4,
  migrateLegacySheet,
  migrateWorkspaceV2,
  migrateWorkspaceV3,
  migrateWorkspaceV4,
  isValidWorkspaceV2,
  normalizeWorkspacePayload,
  type Workspace,
} from './kpi.ts'

export const SHEET_ID_PATTERN = /^[a-z0-9]{8,32}$/
export const SYNC_DEBOUNCE_MS = 700

export type CloudSheet = {
  id: string
  workspace: Workspace
  updatedAt: string
}

export type FetchCloudResult =
  | { status: 'ok'; data: CloudSheet }
  | { status: 'not_found' }
  | { status: 'unavailable' }

export type SaveCloudResult =
  | { ok: true; updatedAt: string }
  | { ok: false; reason: 'unavailable' | 'rejected' }

export function readSheetIdFromLocation(search: string): string | null {
  try {
    const raw = new URLSearchParams(search).get('s')
    const id = raw ? raw.trim().toLowerCase() : ''
    return SHEET_ID_PATTERN.test(id) ? id : null
  } catch {
    return null
  }
}

/** ID acak URL-safe (13 karakter: 's' + 12 digit base36) untuk tautan lembar cloud. */
export function createSheetId(): string {
  const bytes = new Uint8Array(12)
  globalThis.crypto.getRandomValues(bytes)
  let body = ''
  for (const byte of bytes) body += (byte % 36).toString(36)
  return `s${body}`
}

export async function fetchCloudSheet(id: string): Promise<FetchCloudResult> {
  if (!SHEET_ID_PATTERN.test(id)) return { status: 'unavailable' }
  try {
    const res = await fetch(`/api/sheet?id=${encodeURIComponent(id)}`, {
      headers: { Accept: 'application/json' },
      cache: 'no-store',
    })
    if (res.status === 404) return { status: 'not_found' }
    const type = res.headers.get('content-type') ?? ''
    if (!res.ok || !type.includes('application/json')) return { status: 'unavailable' }
    const body = (await res.json()) as { workspace?: unknown; sheet?: unknown; updatedAt?: unknown }
    let workspace: Workspace | null = null
    if (isValidWorkspace(body.workspace)) {
      workspace = body.workspace
    } else if (isValidWorkspaceV4(body.workspace)) {
      workspace = migrateWorkspaceV4(body.workspace)
    } else if (isValidWorkspaceV3(body.workspace)) {
      workspace = migrateWorkspaceV3(body.workspace)
    } else if (isValidWorkspaceV2(body.workspace)) {
      workspace = migrateWorkspaceV2(body.workspace)
    } else if (isValidLegacySheet(body.sheet) || isValidLegacySheet(body.workspace)) {
      workspace = migrateLegacySheet(body.sheet ?? body.workspace)
    } else if (body.workspace !== undefined) {
      workspace = normalizeWorkspacePayload(body.workspace)
    }
    if (!workspace) return { status: 'unavailable' }
    return {
      status: 'ok',
      data: {
        id,
        workspace,
        updatedAt: typeof body.updatedAt === 'string' ? body.updatedAt : '',
      },
    }
  } catch {
    return { status: 'unavailable' }
  }
}

export async function saveCloudSheet(id: string, workspace: Workspace): Promise<SaveCloudResult> {
  if (!SHEET_ID_PATTERN.test(id) || !isValidWorkspace(workspace)) {
    return { ok: false, reason: 'rejected' }
  }
  try {
    const res = await fetch('/api/sheet', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify({ id, workspace }),
    })
    const type = res.headers.get('content-type') ?? ''
    if (!type.includes('application/json')) return { ok: false, reason: 'unavailable' }
    const body = (await res.json()) as { updatedAt?: unknown }
    if (!res.ok) {
      return {
        ok: false,
        reason: res.status === 400 || res.status === 413 ? 'rejected' : 'unavailable',
      }
    }
    if (typeof body.updatedAt !== 'string') return { ok: false, reason: 'unavailable' }
    return { ok: true, updatedAt: body.updatedAt }
  } catch {
    return { ok: false, reason: 'unavailable' }
  }
}
