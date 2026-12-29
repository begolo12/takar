import test from 'node:test'
import assert from 'node:assert/strict'
import { createSheetId, readSheetIdFromLocation, SHEET_ID_PATTERN, SYNC_DEBOUNCE_MS } from './cloud.ts'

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
