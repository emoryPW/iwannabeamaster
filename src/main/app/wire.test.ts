import { describe, expect, it } from 'vitest'
import { createDemoWorld } from '@core/demo'
import type { DispatchReply, Snapshot } from '@shared/contract'
import { createSeqIds } from '@shared/ids'
import { at } from '@shared/testing'
import type { IpcEventLike } from '../ipc'
import { MemFs } from '../platform/memFs'
import { dirs, doc, ownPath, seedSave } from '../persistence/testkit'
import { MockSteamAdapter } from '../steam'
import { createMainI18n } from './i18n'
import { runAppChecks } from './selfcheck'
import { wire, type WireDeps } from './wire'

const APP = 'app://t'

function rig(fs: MemFs, over: Partial<WireDeps> = {}) {
  const handlers = new Map<string, (e: IpcEventLike, req: unknown) => unknown>()
  const shown: [string, string][] = []
  const titles: (string | null)[] = []
  const badges: string[] = []
  const sent: string[] = []
  const tick: { fn: () => void }[] = []
  let wall = at('2026-03-01T10:00')
  const adapter = new MockSteamAdapter({ now: () => wall })
  const deps: WireDeps = {
    fs,
    dirs,
    clock: { wallNow: () => wall, monoNow: () => wall },
    adapter,
    appId: 480,
    edition: 'full',
    deviceName: 'T',
    systemLocale: 'en-US',
    logger: { debug() {}, info() {}, warn() {}, error() {} },
    i18n: createMainI18n(),
    ipc: {
      handle: (c, f) => void handlers.set(c, f),
      removeHandler: (c) => void handlers.delete(c)
    },
    dialogs: {
      pickExportTarget: () => Promise.resolve(null),
      confirmDestructive: () => Promise.resolve(false)
    },
    shell: { openPath: () => Promise.resolve(''), openExternal: () => Promise.resolve() },
    stage: { write: () => Promise.resolve(''), remove: () => Promise.resolve() },
    window: { send: (ev) => void sent.push(ev), setZoom() {} },
    power: {
      onSuspend: () => () => undefined,
      onResume: () => () => undefined,
      preventSuspension: () => () => undefined
    },
    showNotification: (t, b) => void shown.push([t, b]),
    setTitle: (t) => void titles.push(t),
    setBadge: (b) => void badges.push(b),
    isAppUrl: (u) => u === APP,
    newId: createSeqIds('w-'),
    scheduler: { every: (fn) => (tick.push({ fn }), () => undefined) },
    steamTimers: { set: () => 0, clear() {} },
    tzOffsetMin: () => 0,
    ...over
  }
  const invoke = (c: string, req?: unknown): Promise<unknown> =>
    Promise.resolve(handlers.get(c)?.({ senderFrame: { url: APP } }, req))
  return {
    deps,
    invoke,
    shown,
    titles,
    sent,
    adapter,
    advance: (ms: number) => void (wall += ms),
    tick: () => tick.forEach((t) => t.fn())
  }
}

describe('selftest app checks', () => {
  it('core, persist, timer and steam-mock all pass on a temp directory', async () => {
    const lines = await runAppChecks()
    expect(lines.map((l) => l.name)).toEqual(['core', 'persist', 'timer', 'steam-mock'])
    expect(lines.filter((l) => !l.ok)).toEqual([])
  })
})

describe('wire', () => {
  it('registers IPC and serves a snapshot of a loaded save, with steam started', async () => {
    const fs = new MemFs()
    seedSave(fs, doc('dev-a'))
    const r = rig(fs)
    const app = await wire(r.deps)
    const snap = (await r.invoke('core:snapshot')) as Snapshot
    expect(snap.edition).toBe('full')
    expect(snap.steam.available).toBe(true)
    expect(app.i18n.lang).toBe('en')
    await app.flushAll()
    await app.dispose()
    expect(await r.invoke('core:snapshot')).toBeUndefined()
  })

  it('follows the prefs language for main-process strings', async () => {
    const fs = new MemFs()
    const r = rig(fs)
    const app = await wire(r.deps)
    expect(app.i18n.lang).toBe('en')
    await r.invoke('core:dispatch', { t: 'prefs.update', patch: { language: 'zh-CN' } })
    app.refreshLang()
    expect(app.i18n.lang).toBe('zh-CN')
    await app.dispose()
  })

  it('starts from a demo world and writes it right away', async () => {
    const fs = new MemFs()
    const world = createDemoWorld({ lang: 'en', now: at('2026-03-01T10:00'), scale: 'normal' })
    const r = rig(fs, { demoWorld: world })
    const app = await wire(r.deps)
    const snap = (await r.invoke('core:snapshot')) as Snapshot
    expect(snap.doc.nodes.some((n) => n.id === 'demo-m1')).toBe(true)
    expect(snap.doc.unlocks.length).toBeGreaterThan(0)
    await app.dispose()
  })

  it('adopts a document the Repository folded in at write time and derives from it', async () => {
    const fs = new MemFs()
    const r = rig(fs)
    const app = await wire(r.deps)
    const before = app.store.version()
    const foreign = doc('dev-a', { writeSeq: 99 })
    app.repo.handlers.onMerged?.(foreign)
    expect(app.store.version()).toBeGreaterThan(before)
    app.repo.handlers.onReadonly?.('guard')
    app.repo.handlers.onStorageError?.({ code: 'EIO', message: 'disk' })
    expect(r.sent).toEqual(expect.arrayContaining(['app:notice']))
    await app.dispose()
  })

  it('notifies in the player language when a running timer is recovered', async () => {
    const fs = new MemFs()
    const r = rig(fs)
    const first = await wire(r.deps)
    const created = (await r.invoke('core:dispatch', {
      t: 'mastery.create',
      title: 'Piano',
      lang: 'en'
    })) as DispatchReply
    expect(created.ok).toBe(true)
    const id = first.store.toSaveData().nodes[0]?.id ?? ''
    await r.invoke('core:dispatch', { t: 'timer.start', nodeId: id, mode: 'stopwatch' })
    for (let i = 0; i < 20; i++) {
      r.advance(1000)
      r.tick()
    }
    expect(r.titles.at(-1)).toBe('0:00')
    // The app "crashes" with the timer running: a new boot recovers it from timer.json.
    r.advance(10 * 60_000)
    await first.timer.flush()
    await first.repo.flushSync(first.store.toSaveData())
    const r2 = rig(fs, { clock: r.deps.clock })
    const second = await wire(r2.deps)
    expect(r2.shown.some(([t]) => t === 'Timer recovered')).toBe(true)
    expect(second.timer.view().kind).toBe('idle')
    await second.dispose()
    await first.dispose()
  })

  it('still shows timer notifications when quiet mode is on', async () => {
    const fs = new MemFs()
    const r = rig(fs)
    const first = await wire(r.deps)
    await first.repo.updatePrefs({ quiet: true })
    await r.invoke('core:dispatch', { t: 'mastery.create', title: 'Piano', lang: 'en' })
    const id = first.store.toSaveData().nodes[0]?.id ?? ''
    await r.invoke('core:dispatch', { t: 'timer.start', nodeId: id, mode: 'stopwatch' })
    for (let i = 0; i < 20; i++) {
      r.advance(1000)
      r.tick()
    }
    r.advance(10 * 60_000)
    await first.timer.flush()
    await first.repo.flushSync(first.store.toSaveData())
    const r2 = rig(fs, { clock: r.deps.clock })
    const second = await wire(r2.deps)
    expect(second.repo.getPrefs().quiet).toBe(true)
    expect(r2.shown.some(([t]) => t === 'Timer recovered')).toBe(true)
    await second.dispose()
  })

  it('persists changes made outside a dispatch', async () => {
    const fs = new MemFs()
    const r = rig(fs)
    const app = await wire(r.deps)
    app.store.addFromSteam('HOURS_1', r.deps.clock.wallNow())
    await app.flushAll()
    await expect(fs.readFile(ownPath(app.ctx.deviceId))).resolves.toBeInstanceOf(Uint8Array)
    await app.dispose()
  })
})
