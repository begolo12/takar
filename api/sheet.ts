import type { VercelRequest, VercelResponse } from '@vercel/node'
import { neon } from '@neondatabase/serverless'
import {
  isValidLegacySheet,
  isValidWorkspace,
  isValidWorkspaceV2,
  isValidWorkspaceV3,
  isValidWorkspaceV4,
  migrateLegacySheet,
  migrateWorkspaceV2,
  migrateWorkspaceV3,
  migrateWorkspaceV4,
  validateWorkspace,
  MAX_KPIS,
  MAX_SALES,
  type Workspace,
} from '../src/lib/kpi.ts'

const SHEET_ID_PATTERN = /^[a-z0-9]{8,32}$/
const MAX_PAYLOAD_CHARS = 128 * 1024

function normalizeId(raw: unknown): string {
  return typeof raw === 'string' ? raw.trim().toLowerCase() : ''
}

function readWorkspace(payload: unknown): Workspace | null {
  if (isValidWorkspace(payload)) return payload
  if (isValidWorkspaceV4(payload)) return migrateWorkspaceV4(payload)
  if (isValidWorkspaceV3(payload)) return migrateWorkspaceV3(payload)
  if (isValidWorkspaceV2(payload)) return migrateWorkspaceV2(payload)
  if (isValidLegacySheet(payload)) return migrateLegacySheet(payload)
  return null
}

function validationSummary(workspace: Workspace) {
  const validation = validateWorkspace(workspace)
  return {
    valid: validation.valid,
    issueCount: validation.issues.length,
    issueCodes: [...new Set(validation.issues.map((issue) => issue.code))],
  }
}

export default async function handler(req: VercelRequest, res: VercelResponse) {
  res.setHeader('Cache-Control', 'no-store')

  const databaseUrl = process.env.DATABASE_URL
  if (!databaseUrl) {
    res.status(503).json({ error: 'database_not_configured' })
    return
  }
  const sql = neon(databaseUrl)

  if (req.method === 'GET') {
    const id = normalizeId(req.query.id)
    if (!SHEET_ID_PATTERN.test(id)) {
      res.status(400).json({ error: 'invalid_id' })
      return
    }
    try {
      const rows = await sql`SELECT payload, updated_at FROM takar_sheets WHERE id = ${id} LIMIT 1`
      if (rows.length === 0) {
        res.status(404).json({ error: 'not_found' })
        return
      }
      const row = rows[0]
      const workspace = readWorkspace(row.payload)
      if (!workspace) {
        res.status(500).json({ error: 'corrupt_payload' })
        return
      }
      res.status(200).json({
        id,
        workspace,
        updatedAt: new Date(row.updated_at).toISOString(),
        validation: validationSummary(workspace),
      })
    } catch (error) {
      console.error('sheet GET failed:', error instanceof Error ? error.message : error)
      res.status(500).json({ error: 'database_error' })
    }
    return
  }

  if (req.method === 'PUT' || req.method === 'POST') {
    let body: unknown = req.body
    if (typeof body === 'string') {
      try {
        body = JSON.parse(body)
      } catch {
        body = null
      }
    }
    if (!body || typeof body !== 'object' || Array.isArray(body)) {
      res.status(400).json({ error: 'invalid_body' })
      return
    }
    const record = body as { id?: unknown; workspace?: unknown; sheet?: unknown }
    const id = normalizeId(record.id)
    if (!SHEET_ID_PATTERN.test(id)) {
      res.status(400).json({ error: 'invalid_id' })
      return
    }
    const incoming = readWorkspace(record.workspace ?? record.sheet)
    if (!incoming) {
      res.status(400).json({ error: 'invalid_workspace', maxKpis: MAX_KPIS, maxSales: MAX_SALES })
      return
    }
    const payload = JSON.stringify(incoming)
    if (payload.length > MAX_PAYLOAD_CHARS) {
      res.status(413).json({ error: 'payload_too_large' })
      return
    }
    try {
      const rows = await sql`
        INSERT INTO takar_sheets (id, payload, updated_at)
        VALUES (${id}, ${payload}::jsonb, now())
        ON CONFLICT (id) DO UPDATE SET payload = EXCLUDED.payload, updated_at = now()
        RETURNING updated_at
      `
      res.status(200).json({
        id,
        updatedAt: new Date(rows[0].updated_at).toISOString(),
        validation: validationSummary(incoming),
      })
    } catch (error) {
      console.error('sheet PUT failed:', error instanceof Error ? error.message : error)
      res.status(500).json({ error: 'database_error' })
    }
    return
  }

  res.setHeader('Allow', 'GET, PUT')
  res.status(405).json({ error: 'method_not_allowed' })
}
