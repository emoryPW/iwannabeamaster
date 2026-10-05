// SEED-01..03: scripts/seed-save.mjs writes a SaveFile the app accepts, and a recoverable corrupt variant.
import { execFileSync } from 'node:child_process'
import { mkdtempSync, readFileSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { gunzipSync } from 'node:zlib'
import { readForeignSave } from '@core/sync'
import { DevicePrefsSchema } from '@shared/schema'
import type { SaveFile } from '@shared/types'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { buildSeed, E2E_DEVICE, sha256Hex } from './seedWorld'

const NOW = Date.UTC(2026, 2, 10, 12, 0)
let dir = ''
beforeEach(() => {
  dir = mkdtempSync(join(tmpdir(), 'iwbam-seed-test-'))
})
afterEach(() => rmSync(dir, { recursive: true, force: true }))

const seed = (...args: string[]): void => {
  execFileSync(
    process.execPath,
    ['scripts/seed-save.mjs', '--out', dir, '--now', String(NOW), '--tz', '0', ...args],
    { stdio: 'pipe' }
  )
}
const read = (path: string): unknown => JSON.parse(readFileSync(path, 'utf8'))

describe('seed-save', () => {
  it('SEED-01 near100 writes a valid SaveFile with 99.75 credited hours and no unlock yet', () => {
    seed('--preset', 'near100')
    const raw = read(join(dir, 'saves', `save-${E2E_DEVICE}.json`)) as SaveFile
    const parsed = readForeignSave(raw, sha256Hex)
    expect('data' in parsed).toBe(true)
    if (!('data' in parsed)) return
    const sec = parsed.data.sessions.reduce((n, s) => n + s.durationSec, 0)
    expect(sec).toBe(99.75 * 3600)
    expect(parsed.data.unlocks.map((u) => u.key)).not.toContain('HOURS_100')
    const prefs = DevicePrefsSchema.safeParse(read(join(dir, 'device.json')))
    expect(prefs.success && prefs.data.deviceId).toBe(E2E_DEVICE)
  }, 60_000)

  it('SEED-02 the demo preset is a valid SaveFile in zh-CN too', () => {
    seed('--preset', 'demo', '--lang', 'zh-CN')
    const raw = read(join(dir, 'saves', 'save-demo-device.json'))
    const parsed = readForeignSave(raw, sha256Hex)
    expect('data' in parsed && parsed.data.nodes.length > 100).toBe(true)
  }, 60_000)

  it('SEED-03 --corrupt breaks the main file and leaves a readable backup', () => {
    seed('--preset', 'near100', '--corrupt')
    const main = readFileSync(join(dir, 'saves', `save-${E2E_DEVICE}.json`), 'utf8')
    expect(() => void JSON.parse(main)).toThrow()
    const prev = JSON.parse(
      gunzipSync(readFileSync(join(dir, 'backups', 'save.prev'))).toString()
    ) as unknown
    expect('data' in readForeignSave(prev, sha256Hex)).toBe(true)
  }, 60_000)

  it('SEED-04 buildSeed is deterministic for a fixed clock', () => {
    const a = buildSeed({ preset: 'near100', now: NOW })
    const b = buildSeed({ preset: 'near100', now: NOW })
    expect(a).toEqual(b)
  })
})
