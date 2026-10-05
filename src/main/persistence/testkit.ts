// Shared helpers for the persistence tests (not imported by production code).
import { gzipSync } from 'node:zlib'
import { save as makeSave } from '@core/sync/testkit'
import { parseSaveFile } from '@shared/schema'
import type { Logger } from '@shared/result'
import type { SaveData } from '@shared/types'
import { MemFs } from '../platform/memFs'
import { resolveDirs, type Dirs } from '../platform/paths'
import { encodeSave } from './files'
import { Repository } from './repository'
import type { Loaded, Ports } from './types'

export const enc = (s: string): Uint8Array => new TextEncoder().encode(s)
export const dirs: Dirs = resolveDirs({
  platform: 'linux',
  appData: '/data',
  env: { IWBAM_USER_DATA: '/data/用户 数据/IWBAM test' }
})
export const ownPath = (id = 'dev-a'): string => `${dirs.saves}/save-${id}.json`

export interface Warnings extends Logger {
  lines: string[]
}
export function testLogger(): Warnings {
  const lines: string[] = []
  const push = (lvl: string) => (m: string) => void lines.push(`${lvl}: ${m}`)
  return {
    lines,
    debug: push('debug'),
    info: push('info'),
    warn: push('warn'),
    error: push('error')
  }
}

export function makePorts(fs: MemFs, clock: { t: number }): Ports {
  return { fs, now: () => clock.t, sleep: () => Promise.resolve() }
}

export function doc(id = 'dev-a', over: Partial<SaveData> = {}): SaveData {
  return makeSave({ deviceId: id, ...over })
}

export function seedSave(fs: MemFs, d: SaveData, path?: string): void {
  fs.seed(path ?? ownPath(d.deviceId), encodeSave(d))
}

export function seedGz(fs: MemFs, path: string, d: SaveData): void {
  fs.seed(path, new Uint8Array(gzipSync(encodeSave(d))))
}

export function open(
  fs: MemFs,
  clock: { t: number } = { t: 1_000_000 },
  id = 'dev-a'
): Promise<{ repo: Repository; loaded: Loaded }> {
  return Repository.open(
    dirs,
    { deviceName: 'Test', deviceId: id },
    testLogger(),
    makePorts(fs, clock)
  )
}

export { makeSave }

/** The document currently on disk at `path` (default: the own file). */
export async function onDisk(fs: MemFs, path = ownPath()): Promise<SaveData> {
  const parsed = parseSaveFile(JSON.parse(new TextDecoder().decode(await fs.readFile(path))))
  if (!parsed.ok) throw new Error('file on disk is invalid')
  return parsed.value.data
}
