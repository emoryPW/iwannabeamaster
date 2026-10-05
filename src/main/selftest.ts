// Headless selftest (IWBAM_SELFTEST=1): prints `SELFTEST {json}` lines, then a `done` line.
import { closeSync, fsyncSync, mkdtempSync, openSync, rmSync, writeSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { runAppChecks } from './app/selfcheck'
import { getAppVersion, getEdition, getSteamAppId, isRelease } from '@shared/buildInfo'

type Extra = Record<string, unknown>
interface Check {
  name: string
  ok: boolean
  [key: string]: unknown
}

function describe(err: unknown): string {
  return err instanceof Error ? err.message : String(err)
}

async function guarded(name: string, fn: () => Promise<Extra> | Extra): Promise<Check> {
  try {
    return { name, ok: true, ...(await fn()) }
  } catch (err) {
    return { name, ok: false, error: describe(err) }
  }
}

function versions(): Extra {
  return {
    electron: process.versions.electron,
    chrome: process.versions.chrome,
    node: process.versions.node,
    platform: process.platform,
    arch: process.arch,
    edition: getEdition(),
    release: isRelease(),
    steamAppId: getSteamAppId(),
    appVersion: getAppVersion()
  }
}

function fsyncCheck(): Extra {
  const dir = mkdtempSync(join(tmpdir(), 'iwbam-fsync-'))
  try {
    const fd = openSync(join(dir, 'probe.txt'), 'w')
    writeSync(fd, 'iwbam')
    fsyncSync(fd)
    closeSync(fd)
    return {}
  } finally {
    rmSync(dir, { recursive: true, force: true })
  }
}

async function steamLoad(): Promise<Extra> {
  const mod = await import('steamworks.js')
  return { hasInit: typeof mod.init === 'function' }
}

async function steamInit(): Promise<Check> {
  try {
    const mod = await import('steamworks.js')
    mod.init(480)
    return { name: 'steamworks.js:init', ok: true, initialized: true, graceful: true }
  } catch (err) {
    // Steam closed or module unloadable: failing without crashing the process is the contract.
    return {
      name: 'steamworks.js:init',
      ok: true,
      initialized: false,
      graceful: true,
      error: describe(err)
    }
  }
}

/** Runs every check, prints the lines and returns the process exit code. */
export async function runSelfTest(write: (line: string) => void): Promise<number> {
  const checks: Check[] = [
    await guarded('versions', versions),
    await guarded('fsync', fsyncCheck),
    await guarded('steamworks.js:load', steamLoad),
    await steamInit(),
    ...(await runAppChecks())
  ]
  const allOk = checks.every((c) => c.ok)
  for (const c of checks) write(`SELFTEST ${JSON.stringify(c)}`)
  write(`SELFTEST ${JSON.stringify({ name: 'done', ok: allOk })}`)
  return allOk ? 0 : 1
}
