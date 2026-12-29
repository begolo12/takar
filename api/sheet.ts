import type { VercelRequest, VercelResponse } from '@vercel/node'
import { neon } from '@neondatabase/serverless'
import { isValidSheet, MAX_KPIS } from '../src/lib/kpi.ts'

const SHEET_ID_PATTERN = /^[a-z0-9]{8,32}$/
const MAX_PAYLOAD_CHARS = 64 * 1024

function normalizeId(raw: unknown): string {
  return typeof raw === 'string' ? raw.trim().toLowerCase() : ''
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
      if (!isValidSheet(row.payload)) {
        res.status(500).json({ error: 'corrupt_payload' })
        return
      }
      res.status(200).json({
        id,
        sheet: row.payload,
        updatedAt: new Date(row.updated_at).toISOString(),
      })
    } catch (error) {
      console.error('takar.sheet GET failed:', error instanceof Error ? error.message : error)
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
    const record = body as { id?: unknown; sheet?: unknown }
    const id = normalizeId(record.id)
    if (!SHEET_ID_PATTERN.test(id)) {
      res.status(400).json({ error: 'invalid_id' })
      return
    }
    if (!isValidSheet(record.sheet)) {
      res.status(400).json({ error: 'invalid_sheet', maxKpis: MAX_KPIS })
      return
    }
    const payload = JSON.stringify(record.sheet)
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
      res.status(200).json({ id, updatedAt: new Date(rows[0].updated_at).toISOString() })
    } catch (error) {
      console.error('takar.sheet PUT failed:', error instanceof Error ? error.message : error)
      res.status(500).json({ error: 'database_error' })
    }
    return
  }

  res.setHeader('Allow', 'GET, PUT')
  res.status(405).json({ error: 'method_not_allowed' })
}
