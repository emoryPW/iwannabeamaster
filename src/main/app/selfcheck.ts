// Selftest checks of the wired app (core, persist, timer, steam-mock) on a temp directory, mock Steam, no window.
import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import type { Clock } from '@core/timer'
import type { DispatchReply, Snapshot } from '@shared/contract'
import { createSeqIds } from '@shared/ids'
import { err } from '@shared/result'
import type { SteamAdapter } from '@shared/steam'
import type { IpcEventLike } from '../ipc'
import { NodeFs } from '../platform/fsPort'
import { resolveDirs } from '../platform/paths'
import { Repository } from '../persistence'
import { MockSteamAdapter } from '../steam'
import { createMainI18n } from './i18n'
import { wire, type WiredApp } from './wire'

export type CheckLine = { name: string; ok: boolean; [key: string]: unknown }

const APP_URL = 'app://selftest'
const silent = { debug() {}, info() {}, warn() {}, error() {} }

const describe = (e: unknown): string => (e instanceof Error ? e.message : String(e))

interface Rig {
  app: WiredApp
  dir: string
  adapter: MockSteamAdapter
  invoke(channel: string, req?: unknown): Promise<unknown>
  tick(seconds: number): void
}

async function makeRig(root: string): Promise<Rig> {
  const dirs = resolveDirs({
    platform: process.platform,
    appData: root,
    env: { IWBAM_USER_DATA: root }
  })
  const handlers = new Map<string, (e: IpcEventLike, req: unknown) => unknown>()
  const intervals = new Set<() => void>()
  let wall = Date.parse('2026-03-01T10:00:00Z')
  let mono = 1000
  const clock: Clock = { wallNow: () => wall, monoNow: () => mono }
  const adapter = new MockSteamAdapter({ now: () => wall })
  const app = await wire({
    fs: new NodeFs(),
    dirs,
    clock,
    adapter,
    appId: 480,
    edition: 'full',
    deviceName: 'selftest',
    systemLocale: 'en-US',
    logger: silent,
    i18n: createMainI18n(),
    ipc: {
      handle: (ch, fn) => void handlers.set(ch, fn),
      removeHandler: (ch) => void handlers.delete(ch)
    },
    dialogs: {
      pickExportTarget: () => Promise.resolve(null),
      confirmDestructive: () => Promise.resolve(false)
    },
    shell: { openPath: () => Promise.resolve(''), openExternal: () => Promise.resolve() },
    stage: { write: () => Promise.resolve(''), remove: () => Promise.resolve() },
    window: { send() {}, setZoom() {} },
    power: {
      onSuspend: () => () => undefined,
      onResume: () => () => undefined,
      preventSuspension: () => () => undefined
    },
    showNotification() {},
    setTitle() {},
    setBadge() {},
    isAppUrl: (u) => u === APP_URL,
    newId: createSeqIds('st-'),
    scheduler: {
      every(fn, ms) {
        if (ms !== 1000) return () => undefined
        intervals.add(fn)
        return () => void intervals.delete(fn)
      }
    },
    steamTimers: { set: () => 0, clear() {} },
    tzOffsetMin: () => 0
  })
  return {
    app,
    dir: root,
    adapter,
    invoke(channel, req) {
      const h = handlers.get(channel)
      if (!h) return Promise.resolve(err('INTERNAL'))
      return Promise.resolve(h({ senderFrame: { url: APP_URL } }, req))
    },
    tick(seconds) {
      for (let i = 0; i < seconds; i++) {
        wall += 1000
        mono += 1000
        for (const f of [...intervals]) f()
      }
    }
  }
}

async function guarded(
  name: string,
  fn: () => Promise<Record<string, unknown>>
): Promise<CheckLine> {
  try {
    return { name, ok: true, ...(await fn()) }
  } catch (e) {
    return { name, ok: false, error: describe(e) }
  }
}

const must = (cond: boolean, what: string): void => {
  if (!cond) throw new Error(what)
}

/** Runs the four app checks on a fresh temp directory (removed afterwards). */
export async function runAppChecks(): Promise<CheckLine[]> {
  const root = mkdtempSync(join(tmpdir(), 'iwbam-selftest-app-'))
  const out: CheckLine[] = []
  let rig: Rig | null = null
  try {
    rig = await makeRig(root)
    const r = rig
    let nodeId = ''
    out.push(
      await guarded('core', async () => {
        const reply = (await r.invoke('core:dispatch', {
          t: 'mastery.create',
          title: 'Selftest',
          lang: 'en'
        })) as DispatchReply
        must(reply.ok, 'mastery.create failed')
        const snap = (await r.invoke('core:snapshot')) as Snapshot
        const root = snap.doc.nodes.find((n) => n.title === 'Selftest')
        must(root !== undefined, 'mastery missing from the snapshot')
        nodeId = root?.id ?? ''
        return { nodes: snap.doc.nodes.length, version: snap.version }
      })
    )
    out.push(
      await guarded('persist', async () => {
        const flushed = await r.app.repo.flushSync(r.app.store.toSaveData())
        must(flushed.ok, 'flush failed')
        const again = await Repository.open(
          resolveDirs({
            platform: process.platform,
            appData: r.dir,
            env: { IWBAM_USER_DATA: r.dir }
          }),
          { deviceName: 'selftest' },
          silent,
          { fs: new NodeFs(), now: () => Date.now() }
        )
        must(
          again.loaded.doc.nodes.some((n) => n.title === 'Selftest'),
          'reloaded save lacks the mastery'
        )
        return { source: again.loaded.source.kind, readonly: again.loaded.readonly }
      })
    )
    out.push(
      await guarded('timer', async () => {
        const start = (await r.invoke('core:dispatch', {
          t: 'timer.start',
          nodeId,
          mode: 'stopwatch'
        })) as DispatchReply
        must(start.ok, 'timer.start failed')
        r.tick(12)
        const stop = (await r.invoke('core:dispatch', { t: 'timer.stop' })) as DispatchReply
        must(stop.ok, 'timer.stop failed')
        const sessions = r.app.store.toSaveData().sessions
        must(sessions.length === 1, `expected one session, got ${sessions.length}`)
        must(r.app.timer.view().kind === 'idle', 'timer is not idle after stop')
        return { sessions: sessions.length, sec: sessions[0]?.durationSec ?? 0 }
      })
    )
    out.push(
      await guarded('steam-mock', () => {
        const a: SteamAdapter = r.adapter
        const status = r.app.steam.status()
        must(status.kind === 'mock' && status.available, 'mock Steam is not available')
        must(
          a.unlockAchievement('SELFTEST') && a.isAchievementUnlocked('SELFTEST'),
          'unlock round trip failed'
        )
        return Promise.resolve({ kind: status.kind, language: status.language })
      })
    )
  } catch (e) {
    out.push({ name: 'app', ok: false, error: describe(e) })
  } finally {
    await rig?.app.flushAll().catch(() => undefined)
    await rig?.app.dispose().catch(() => undefined)
    rmSync(root, { recursive: true, force: true })
  }
  return out
}
