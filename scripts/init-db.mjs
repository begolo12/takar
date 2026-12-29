import { existsSync, readFileSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { neon } from '@neondatabase/serverless'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')

function readEnvLocal() {
  const envPath = path.join(root, '.env.local')
  if (!existsSync(envPath)) return {}
  const out = {}
  for (const line of readFileSync(envPath, 'utf8').split(/\r?\n/)) {
    const match = line.match(/^\s*([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.*)\s*$/)
    if (!match) continue
    let value = match[2].trim()
    if ((value.startsWith('"') && value.endsWith('"')) || (value.startsWith("'") && value.endsWith("'"))) {
      value = value.slice(1, -1)
    }
    out[match[1]] = value
  }
  return out
}

const env = { ...readEnvLocal(), ...process.env }
const url = env.DATABASE_URL
if (!url) {
  console.error('DATABASE_URL belum diset (environment atau .env.local).')
  process.exit(1)
}

const sql = neon(url)
const schema = readFileSync(path.join(root, 'db', 'schema.sql'), 'utf8')
const statements = schema
  .split(';')
  .map((statement) => statement.replace(/--.*$/gm, '').trim())
  .filter(Boolean)

for (const statement of statements) {
  await sql.query(statement)
}

const rows = await sql`SELECT count(*)::int AS n FROM takar_sheets`
console.log('schema ok; takar_sheets rows =', rows[0].n)
