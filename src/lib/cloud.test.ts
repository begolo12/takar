import test from 'node:test'
import assert from 'node:assert/strict'
import {
  createSheetId,
  fetchCloudSheet,
  readSheetIdFromLocation,
  saveCloudSheet,
  SHEET_ID_PATTERN,
  SYNC_DEBOUNCE_MS,
} from './cloud.ts'
import { createDefaultWorkspace, isValidWorkspace, type Workspace } from './kpi.ts'

test('readSheetIdFromLocation hanya menerima id aman dari parameter s', () => {
  assert.equal(readSheetIdFromLocation('?s=abc12345'), 'abc12345')
  assert.equal(readSheetIdFromLocation('?foo=1&s=SABC12345XYZ'), 'sabc12345xyz')
  assert.equal(readSheetIdFromLocation('?s=short'), null)
  assert.equal(readSheetIdFromLocation('?s=../../etc/passwd'), null)
  assert.equal(readSheetIdFromLocation(''), null)
  assert.equal(readSheetIdFromLocation('?s=' + 'a'.repeat(33)), null)
})

test('createSheetId menghasilkan id acak yang cocok dengan pola dan unik', () => {
  const ids = new Set(Array.from({ length: 50 }, () => createSheetId()))
  assert.equal(ids.size, 50)
  for (const id of ids) {
    assert.match(id, SHEET_ID_PATTERN)
    assert.equal(id.length, 13)
  }
})

test('SYNC_DEBOUNCE_MS masuk akal untuk autosave', () => {
  assert.ok(SYNC_DEBOUNCE_MS >= 300 && SYNC_DEBOUNCE_MS <= 2000)
})

test('saveCloudSheet menolak workspace tidak valid tanpa memanggil jaringan', async () => {
  let called = false
  const original = globalThis.fetch
  globalThis.fetch = (async () => {
    called = true
    throw new Error('should not be called')
  }) as typeof fetch
  try {
    const bad = { ...createDefaultWorkspace(), version: 1 } as unknown as Workspace
    const result = await saveCloudSheet('abc12345', bad)
    assert.deepEqual(result, { ok: false, reason: 'rejected' })
    assert.equal(called, false)
  } finally {
    globalThis.fetch = original
  }
})

test('fetchCloudSheet membaca workspace v4 dari API', async () => {
  const workspace = createDefaultWorkspace()
  const original = globalThis.fetch
  globalThis.fetch = (async () =>
    new Response(JSON.stringify({ workspace, updatedAt: '2026-12-30T00:00:00.000Z' }), {
      status: 200,
      headers: { 'content-type': 'application/json' },
    })) as typeof fetch
  try {
    const result = await fetchCloudSheet('abc12345')
    assert.equal(result.status, 'ok')
    if (result.status === 'ok') {
      assert.equal(isValidWorkspace(result.data.workspace), true)
      assert.equal(result.data.updatedAt, '2026-12-30T00:00:00.000Z')
      assert.equal(result.data.workspace.sales.length, 3)
    }
  } finally {
    globalThis.fetch = original
  }
})

test('fetchCloudSheet memigrasikan payload lembar v1 lama dari API', async () => {
  const legacy = {
    version: 1,
    meta: { salesName: 'Tim Lama', period: 'Q4 2026', capMax: '120', baseBonus: '5000000' },
    kpis: [
      { id: 'k1', name: 'Omzet', unit: 'Rp Juta', weight: '100', target: '100', actual: '90' },
    ],
  }
  const original = globalThis.fetch
  globalThis.fetch = (async () =>
    new Response(JSON.stringify({ sheet: legacy, updatedAt: '2026-12-30T00:00:00.000Z' }), {
      status: 200,
      headers: { 'content-type': 'application/json' },
    })) as typeof fetch
  try {
    const result = await fetchCloudSheet('abc12345')
    assert.equal(result.status, 'ok')
    if (result.status === 'ok') {
      assert.equal(result.data.workspace.version, 4)
      assert.equal(result.data.workspace.sales[0].name, 'Tim Lama')
      assert.equal(result.data.workspace.sales[0].code, 'STF-001')
      assert.equal(result.data.workspace.sales[0].actuals.k1, '90')
    }
  } finally {
    globalThis.fetch = original
  }
})
