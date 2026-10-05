// Headless selftest (IWBAM_SELFTEST=1): prints `SELFTEST {json}` lines, then a `done` line.
import { closeSync, fsyncSync, mkdtempSync, openSync, rmSync, writeSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { stableStringify } from '@core/sync'
import { getDefinitions } from '@shared/achievements'
import { RULES } from '@shared/constants'
import type { Applied, DomainEvent, StoreCommand } from '@shared/contract'
import { createSeqIds } from '@shared/ids'
import type { SaveData, Session } from '@shared/types'
import { createMainI18n } from './app/i18n'
import { runAppChecks, type CheckLine } from './app/selfcheck'
import { wire, type WiredApp } from './app/wire'
import { NodeFs } from './platform/fsPort'
import { resolveDirs } from './platform/paths'
import { MockSteamAdapter, type MockFailures } from './steam'
import { getAppVersion, getEdition, getSteamAppId, isRelease } from '@shared/buildInfo'

const APP_URL = 'app://selftest'
const silent = { debug() {}, info() {}, warn() {}, error() {} }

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

// ---- scenario checks (T23): fake clock, offline Steam queue, kill and reload, UST-01, UST-02, STM-07 ----

const DAY = 86_400_000
const START = Date.parse('2026-03-01T18:00:00Z')
const CJK = /[一-鿿]/
const none = (): (() => void) => () => undefined

interface Rig {
  app: WiredApp
  adapter: MockSteamAdapter
  dir: string
  events: DomainEvent[]
  now(): number
  /** Move the clock without firing timers (a day of practice). */
  jump(ms: number): void
  /** Move the clock and fire the Steam timers that fall due, in order. */
  advance(ms: number): void
  cmd(c: StoreCommand): Applied
  node(title: string): string
  commit(nodeId: string, sec: number): Applied
  /** How many times an achievement was announced. */
  n(key: string): number
}

async function scenarioRig(dir: string, failures: MockFailures = {}): Promise<Rig> {
  const env = { IWBAM_USER_DATA: dir }
  const dirs = resolveDirs({ platform: process.platform, appData: dir, env })
  let wall = START
  const timers: { id: number; at: number; fn: () => void }[] = []
  let seq = 0
  const adapter = new MockSteamAdapter({ now: () => wall, failures })
  const ok = (): Promise<string> => Promise.resolve('')
  const app = await wire({
    fs: new NodeFs(),
    dirs,
    clock: { wallNow: () => wall, monoNow: () => wall },
    adapter,
    appId: 480,
    edition: 'full',
    deviceName: 'selftest',
    systemLocale: 'en-US',
    logger: silent,
    i18n: createMainI18n(),
    ipc: { handle: () => undefined, removeHandler: () => undefined },
    dialogs: {
      pickExportTarget: () => Promise.resolve(null),
      confirmDestructive: () => Promise.resolve(false)
    },
    shell: { openPath: ok, openExternal: () => Promise.resolve() },
    stage: { write: ok, remove: () => Promise.resolve() },
    window: { send() {}, setZoom() {} },
    power: { onSuspend: none, onResume: none, preventSuspension: none },
    showNotification() {},
    setTitle() {},
    setBadge() {},
    isAppUrl: (u) => u === APP_URL,
    newId: createSeqIds(`sc${dir.length}-`),
    scheduler: { every: none },
    steamTimers: {
      set: (fn, ms) => (timers.push({ id: ++seq, at: wall + ms, fn }), seq),
      clear: (h) => void timers.splice(0, timers.length, ...timers.filter((t) => t.id !== h))
    },
    tzOffsetMin: () => 0
  })
  const events: DomainEvent[] = []
  app.store.subscribe((c) => events.push(...c.applied.events))
  let seg = 0
  return {
    app,
    adapter,
    dir,
    events,
    now: () => wall,
    jump: (ms) => void (wall += ms),
    advance(ms) {
      const end = wall + ms
      for (let i = 0; i < 200_000; i++) {
        const next = timers.filter((t) => t.at <= end).sort((x, y) => x.at - y.at || x.id - y.id)[0]
        if (!next) break
        timers.splice(timers.indexOf(next), 1)
        wall = Math.max(wall, next.at)
        next.fn()
      }
      wall = end
    },
    cmd(c) {
      const res = app.store.execute(c)
      if (!res.ok) throw new Error(`${c.t}: ${res.code}`)
      return res.value
    },
    node(title) {
      for (const n of app.store.state().nodes.values())
        if (n.title === title && n.deletedAt === null) return n.id
      throw new Error(`no node ${title}`)
    },
    commit(nodeId, sec) {
      const startedAt = wall - sec * 1000
      const segmentId = `seg-${++seg}`
      const flags = {}
      const res = app.store.commitTimerSegment({
        ...{ segmentId, runId: `run-${seg}`, nodeId, startedAt, durationSec: sec },
        ...{ tzOffsetMin: 0, flags }
      })
      if (!res.ok) throw new Error(`commit: ${res.code}`)
      return res.value
    },
    n: (key) => events.filter((e) => e.t === 'AchievementUnlocked' && e.key === key).length
  }
}

const must = (cond: boolean, what: string): void => {
  if (!cond) throw new Error(what)
}
const dayKey = (t: number): string => new Date(t).toISOString().slice(0, 10)
const sentKeys = (a: MockSteamAdapter): string =>
  a.calls
    .filter((c) => c.startsWith('unlock:'))
    .map((c) => c.slice(7))
    .join()

/** Practice `days` days of `sec` seconds on a node, ending each day at the current clock. */
function practice(r: Rig, nodeId: string, days: number, sec: number): void {
  for (let i = 0; i < days; i++) {
    r.commit(nodeId, sec)
    r.jump(DAY)
  }
}

/** Reconnect Steam and fire the timers until the queue is empty (or give up). */
function reconnect(r: Rig): void {
  r.adapter.inject({ unavailable: false })
  r.advance(120_000)
  for (let i = 0; i < 2000 && r.app.store.ledger().pending().length > 0; i++) r.advance(5000)
  must(r.app.store.ledger().pending().length === 0, 'the queue did not drain')
}

/** Pending unlocks in the order the service sends them: oldest first, ties by key. */
const orderOf = (r: Rig): string =>
  [...r.app.store.ledger().pending()]
    .sort((a, b) => a.unlockedAt - b.unlockedAt || (a.key < b.key ? -1 : 1))
    .map((u) => u.key)
    .join()

type Body = (r: Rig) => Promise<Extra> | Extra

async function scenario(name: string, failures: MockFailures, body: Body): Promise<CheckLine> {
  const dir = mkdtempSync(join(tmpdir(), 'iwbam-scenario-'))
  let r: Rig | null = null
  try {
    r = await scenarioRig(dir, failures)
    return { name, ok: true, ...(await body(r)) }
  } catch (e) {
    return { name, ok: false, error: describe(e) }
  } finally {
    await r?.app.dispose().catch(() => undefined)
    rmSync(dir, { recursive: true, force: true })
  }
}

const ai = (r: Rig, lang: 'en' | 'zh-CN' = 'en'): void =>
  void r.cmd({ t: 'mastery.create', title: 'AI', templateId: 'ai', lang })
const Y = 36_000 // a ten-hour day

const offline = { unavailable: true }

async function runScenarioChecks(): Promise<CheckLine[]> {
  return [
    await scenario('clock-100h', {}, (r) => {
      ai(r)
      const math = r.node('Math')
      practice(r, math, 9, Y)
      must(r.n('HOURS_100') === 0, 'HOURS_100 unlocked before 100 h')
      practice(r, math, 3, Y)
      must(r.n('HOURS_100') === 1, `HOURS_100 unlocked ${r.n('HOURS_100')} times`)
      must(r.n('HOURS_200') === 0, 'HOURS_200 unlocked at 120 h')
      return { hours: 120 }
    }),
    await scenario('steam-offline-queue', offline, (r) => {
      ai(r)
      practice(r, r.node('Math'), 11, Y)
      const queued = orderOf(r)
      must(queued.includes('HOURS_100'), 'HOURS_100 is not queued')
      must(sentKeys(r.adapter) === '', 'an unlock reached the offline adapter')
      must(r.app.store.state().unlocks.get('HOURS_100')?.steamSyncedAt === null, 'synced offline')
      reconnect(r)
      must(sentKeys(r.adapter) === queued, `sent order ${sentKeys(r.adapter)}`)
      must(r.app.store.state().unlocks.get('HOURS_100')?.steamSyncedAt != null, 'not marked synced')
      return { queued: queued.split(',').length }
    }),
    await scenario('kill-reload', {}, async (r) => {
      ai(r)
      practice(r, r.node('Math'), 11, Y)
      r.advance(60_000)
      must((await r.app.repo.flushSync(r.app.store.toSaveData())).ok, 'flush failed')
      const again = await scenarioRig(r.dir) // no dispose, no flushAll: a killed process
      const pick = (s: SaveData): string =>
        stableStringify({
          n: s.nodes,
          s: s.sessions,
          b: s.benchmarks,
          u: s.unlocks,
          h: s.highWater
        })
      const [a, b] = [r.app.store.toSaveData(), again.app.store.toSaveData()].map(pick)
      await again.app.dispose().catch(() => undefined)
      must(a === b, 'the reloaded document differs')
      return { bytes: a?.length ?? 0 }
    }),
    await scenario('ust-01', offline, (r) => {
      ai(r)
      const math = r.node('Math')
      const state = r.app.store.state()
      must(state.nodes.get(math)?.targetMin === 60_000, 'Math is not 60,000 min')
      must(state.nodes.get(r.node('Computer Science'))?.targetMin === 90_000, 'CS is not 90,000')
      const parentId = r.node('Linear algebra')
      r.cmd({ t: 'node.create', parentId, title: 'Quick drill', targetMin: 90 })
      r.cmd({ t: 'benchmark.create', nodeId: math, label: 'First 100 h', thresholdMin: 6000 })
      practice(r, math, 31, Y)
      for (const n of [100, 200, 300])
        must(r.n(`HOURS_${n}`) === 1 && r.n(`TOTAL_HOURS_${n}`) === 1, `ladder ${n} count`)
      must(r.events.filter((e) => e.t === 'BenchmarkReached').length === 1, 'BenchmarkReached')
      const times = r.app.store
        .ledger()
        .pending()
        .map((u) => u.unlockedAt)
      must(
        times.every((t, i) => i === 0 || (times[i - 1] ?? 0) <= t),
        'pending is not in order'
      )
      const expected = orderOf(r)
      reconnect(r)
      must(sentKeys(r.adapter) === expected, 'mock Steam did not get the unlocks in ledger order')
      return { sent: expected.split(',').length }
    }),
    await scenario('ust-01-streak-300', {}, (r) => {
      ai(r)
      const math = r.node('Math')
      for (let i = 0, skipped = 0; i < 302; i++) {
        if ((i === 100 || i === 200) && skipped < 2) skipped++
        else r.commit(math, 1200)
        r.jump(DAY)
      }
      const rungs = getDefinitions(RULES).filter((d) => d.family === 'STREAK' && (d.n ?? 0) <= 300)
      const got = r.events.flatMap((e) => (e.t === 'AchievementUnlocked' ? [e.key] : []))
      must(rungs.length === 32, `expected 32 rungs, got ${rungs.length}`)
      must(
        got.filter((k) => k.startsWith('STREAK_')).join() === rungs.map((d) => d.key).join(),
        'rungs'
      )
      const m = r.app.store.getMetrics()
      must(
        m.bestStreakDays === 300 && m.restTokensUsed === 2,
        `${m.bestStreakDays}/${m.restTokensUsed}`
      )
      return { rungs: rungs.length }
    }),
    await scenario('ust-01-zh-cn', {}, (r) => {
      ai(r, 'zh-CN')
      const titles = [...r.app.store.state().nodes.values()].map((n) => n.title)
      must(titles.includes('数学') && titles.includes('线性代数'), 'zh-CN template titles')
      for (const key of ['STREAK_1', 'HOURS_100', 'TOTAL_HOURS_300', 'STREAK_300']) {
        const d = getDefinitions(RULES).find((x) => x.key === key)
        must(!!d && CJK.test(d.name['zh-CN']) && d.name['zh-CN'] !== d.name.en, `${key} zh-CN name`)
      }
      return {}
    }),
    await scenario('ust-02', {}, (r) => {
      ai(r)
      const [day, la, math] = [dayKey(r.now()), r.node('Linear algebra'), r.node('Math')]
      r.cmd({ t: 'plan.create', nodeId: la, day, plannedMin: 15 })
      must(r.n('PLAN_FIRST') === 1, 'PLAN_FIRST not unlocked at the first block')
      r.cmd({ t: 'plan.create', nodeId: math, day, plannedMin: 15 })
      const first = r.commit(la, 900).summary?.plan
      must(first?.blocks === 2 && first.metBefore === 0 && first.metAfter === 1, 'plan after one')
      must(r.n('PLAN_DAY_KEPT') === 0, 'PLAN_DAY_KEPT too early')
      r.jump(20 * 60_000)
      const second = r.commit(math, 900).summary?.plan
      must(
        second?.blocks === 2 && second.metBefore === 1 && second.metAfter === 2,
        'plan after two'
      )
      must(r.n('PLAN_DAY_KEPT') === 1, 'PLAN_DAY_KEPT count')
      return {}
    }),
    await scenario('ust-02-checked-by-hand', {}, (r) => {
      ai(r)
      const day = dayKey(r.now())
      for (const nodeId of [r.node('Linear algebra'), r.node('Math')]) {
        const id = r.cmd({ t: 'plan.create', nodeId, day, plannedMin: 15 }).patch.planBlocks?.[0]
          ?.id
        r.cmd({ t: 'plan.update', id: id ?? '', done: true })
      }
      must(!r.app.store.state().unlocks.has('PLAN_DAY_KEPT'), 'a day kept by hand')
      return {}
    }),
    await scenario('stm-07-streak-1500', {}, (r) => {
      ai(r)
      const nodeId = r.node('Linear algebra')
      const base = r.app.store.toSaveData()
      const sessions: Session[] = []
      for (let i = 1; i <= 1500; i++) {
        const startedAt = r.now() - i * DAY - 8 * 3_600_000
        sessions.push({
          ...{ id: `seed-${i}`, createdAt: startedAt, updatedAt: startedAt, deletedAt: null },
          ...{ updatedBy: base.deviceId, nodeId, startedAt, durationSec: 1200, tzOffsetMin: 0 },
          ...{ source: 'timer', credit: 'full', note: '', runId: `seed-run-${i}`, flags: {} }
        })
      }
      r.app.store.adopt({ ...base, sessions })
      r.app.store.reconcileDerived()
      const rec = r.app.store.state().unlocks.get('STREAK_1500')
      must(rec !== undefined && rec.steamSyncedAt === null, 'STREAK_1500 is not in the ledger')
      must(
        !r.app.store
          .ledger()
          .pending()
          .some((u) => u.key === 'STREAK_1500'),
        'STREAK_1500 queued'
      )
      reconnect(r)
      must(!r.adapter.calls.some((c) => c.endsWith(':STREAK_1500')), 'adapter saw STREAK_1500')
      must(r.adapter.snapshot().unlocked.includes('STREAK_1000'), 'STREAK_1000 was not sent')
      must(r.app.store.state().unlocks.get('STREAK_1500')?.steamSyncedAt === null, 'synced')
      return { sent: r.adapter.snapshot().unlocked.length }
    })
  ]
}

/** Runs every check, prints the lines and returns the process exit code. */
export async function runSelfTest(write: (line: string) => void): Promise<number> {
  const checks: Check[] = [
    await guarded('versions', versions),
    await guarded('fsync', fsyncCheck),
    await guarded('steamworks.js:load', steamLoad),
    await steamInit(),
    ...(await runAppChecks()),
    ...(await runScenarioChecks())
  ]
  const allOk = checks.every((c) => c.ok)
  for (const c of checks) write(`SELFTEST ${JSON.stringify(c)}`)
  write(`SELFTEST ${JSON.stringify({ name: 'done', ok: allOk })}`)
  return allOk ? 0 : 1
}
