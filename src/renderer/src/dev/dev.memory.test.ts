// MEM-01..05: the memory transport (real Store, in-memory timer driver, stubs).
import { describe, expect, it } from 'vitest'
import { createTestCore } from '@renderer/data/testing'
import type { ChangePayload } from '@shared/ipc'
import type { TimerView } from '@shared/contract'

/** Advance the fake clock in 15 s heartbeats (a longer jump is a gap, TICK_GAP_SEC). */
function run(core: ReturnType<typeof createTestCore>, sec: number): void {
  for (let i = 0; i < sec; i += 15) {
    core.clock.advance(15_000)
    core.transport.tick()
  }
}

async function withMastery() {
  const core = createTestCore()
  const r = await core.dispatch({ t: 'mastery.create', title: 'Chess', lang: 'en' })
  expect(r.ok).toBe(true)
  const root = [...core.store.state().nodes.values()].find((n) => n.parentId === null)
  if (!root) throw new Error('no root')
  return { core, root: root.id }
}

describe('MEM-01 sentinel', () => {
  it('registers itself on globalThis.__iwbamSentinels at import', () => {
    const list = (globalThis as { __iwbamSentinels?: string[] }).__iwbamSentinels ?? []
    expect(list).toContain('iwbam-sentinel:memory-transport')
  })
})

describe('MEM-02 timer flows', () => {
  it('start, pause, resume and stop commit sessions and announce changes', async () => {
    const { core, root } = await withMastery()
    const { transport, clock, dispatch } = core
    const changes: ChangePayload[] = []
    const views: TimerView[] = []
    transport.on('core:change', (c) => changes.push(c))
    transport.on('timer:view', (v) => views.push(v))

    const start = await dispatch({ t: 'timer.start', nodeId: root, mode: 'stopwatch' })
    expect(start.ok && start.value.timer?.kind).toBe('running')
    run(core, 600)
    expect(views.at(-1)).toMatchObject({ kind: 'running', elapsedSec: 600 })

    const pause = await dispatch({ t: 'timer.pause' })
    expect(pause.ok && pause.value.timer?.kind).toBe('paused')
    expect(pause.ok && pause.value.applied?.summary?.addedSec).toBe(600)
    expect(changes.at(-1)?.patch.sessions).toHaveLength(1)

    clock.advance(60_000)
    const resume = await dispatch({ t: 'timer.resume' })
    expect(resume.ok && resume.value.timer?.kind).toBe('running')
    run(core, 300)
    const stop = await dispatch({ t: 'timer.stop' })
    expect(stop.ok && stop.value.timer?.kind).toBe('idle')
    const secs = [...core.store.state().sessions.values()].map((s) => s.durationSec)
    expect(secs.sort()).toEqual([300, 600])
  })

  it('start while running commits the old run first', async () => {
    const { core, root } = await withMastery()
    await core.dispatch({ t: 'timer.start', nodeId: root, mode: 'stopwatch' })
    core.clock.advance(120_000)
    const r = await core.dispatch({
      t: 'timer.start',
      nodeId: root,
      mode: 'countdown',
      targetSec: 600
    })
    expect(r.ok && r.value.applied?.summary?.addedSec).toBe(120)
    expect(r.ok && r.value.timer).toMatchObject({ kind: 'running', mode: 'countdown' })
    expect(core.store.state().sessions.size).toBe(1)
  })

  it('rejects bad timer commands with the service errors', async () => {
    const { core, root } = await withMastery()
    const code = async (c: Parameters<typeof core.dispatch>[0]): Promise<string> => {
      const r = await core.dispatch(c)
      return r.ok ? 'ok' : r.code
    }
    expect(await code({ t: 'timer.pause' })).toBe('TIMER_STATE')
    expect(await code({ t: 'timer.stop' })).toBe('TIMER_STATE')
    expect(await code({ t: 'timer.resume' })).toBe('TIMER_STATE')
    expect(await code({ t: 'timer.answerPrompt', action: 'keep' })).toBe('TIMER_STATE')
    expect(await code({ t: 'timer.start', nodeId: root, mode: 'countdown' })).toBe('INVALID_INPUT')
    expect(await code({ t: 'timer.start', nodeId: 'nope', mode: 'stopwatch' })).not.toBe('ok')
  })

  it('answers the still-practicing prompt', async () => {
    const { core, root } = await withMastery()
    await core.dispatch({ t: 'timer.start', nodeId: root, mode: 'stopwatch' })
    run(core, 3 * 3600 + 30) // due after promptAfterHours (3); unanswered for 10 min it stops
    const v = core.transport.timer.view()
    expect(v.kind === 'running' && v.promptDue).toBe(true)
    const keep = await core.dispatch({ t: 'timer.answerPrompt', action: 'keep' })
    expect(keep.ok && keep.value.timer).toMatchObject({ kind: 'running', promptDue: false })
  })

  it('reserves the running interval against manual entries', async () => {
    const { core, root } = await withMastery()
    await core.dispatch({ t: 'timer.start', nodeId: root, mode: 'stopwatch' })
    core.clock.advance(60_000)
    const r = await core.dispatch({
      t: 'session.addManual',
      nodeId: root,
      startedAt: core.clock.wallNow() - 30_000,
      durationSec: 3600
    })
    expect(r.ok).toBe(false)
  })
})

describe('MEM-03 stubs and snapshot', () => {
  it('serves snapshot, prefs, steam retry and data/system stubs', async () => {
    const core = createTestCore({ demo: true })
    const { transport } = core
    const snap = await transport.invoke('core:snapshot', undefined)
    expect(snap.doc.nodes.length).toBeGreaterThan(3)
    expect(snap.version).toBe(core.store.version())
    expect(snap.readonly).toBe(false)

    const seen: unknown[] = []
    transport.on('core:change', (c) => seen.push(c.prefs))
    await core.dispatch({ t: 'prefs.update', patch: { theme: 'dark' } })
    expect(transport.prefs().theme).toBe('dark')
    expect(seen.at(-1)).toMatchObject({ theme: 'dark' })

    let status = 0
    transport.on('steam:status', () => status++)
    expect((await core.dispatch({ t: 'steam.retry' })).ok).toBe(true)
    expect(status).toBe(1)

    expect(await transport.invoke('data:export', { format: 'json' })).toEqual({
      ok: true,
      value: { path: null }
    })
    const verify = await transport.invoke('data:verify', undefined)
    expect(verify.ok && verify.value.problems).toEqual([])
    expect((await transport.invoke('data:backups', undefined)).ok).toBe(true)
    expect((await transport.invoke('system:setZoom', { factor: 1 })).ok).toBe(true)
    expect(await transport.ping()).toBe('pong')
    transport.dispose()
  })

  it('remembers the last timer node in the prefs', async () => {
    const { core, root } = await withMastery()
    await core.dispatch({ t: 'timer.start', nodeId: root, mode: 'stopwatch' })
    expect(core.transport.prefs().lastNodeId).toBe(root)
  })
})

describe('MEM-04 dev transport', () => {
  it('seeds the demo world with the hash prefs, or an empty document', async () => {
    const { createDevTransport } = await import('./devTransport')
    const demo = createDevTransport({ demo: true, lang: 'zh-CN', theme: 'dark', language: 'zh-CN' })
    expect(demo.store.state().nodes.has('demo-m1')).toBe(true)
    expect(demo.prefs()).toMatchObject({ language: 'zh-CN', theme: 'dark' })
    demo.dispose()
    const empty = createDevTransport({ demo: false })
    expect(empty.store.state().nodes.size).toBe(0)
    expect(empty.prefs().language).toBe('auto')
    empty.dispose()
  })
})
