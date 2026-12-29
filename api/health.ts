import type { VercelRequest, VercelResponse } from '@vercel/node'
import { neon } from '@neondatabase/serverless'

export default async function handler(_req: VercelRequest, res: VercelResponse) {
  res.setHeader('Cache-Control', 'no-store')
  const databaseUrl = process.env.DATABASE_URL
  if (!databaseUrl) {
    res.status(503).json({ ok: false, db: false, error: 'database_not_configured' })
    return
  }
  try {
    const sql = neon(databaseUrl)
    await sql`SELECT 1`
    res.status(200).json({ ok: true, db: true, region: 'aws-ap-southeast-1' })
  } catch (error) {
    console.error('takar.health failed:', error instanceof Error ? error.message : error)
    res.status(500).json({ ok: false, db: false })
  }
}
