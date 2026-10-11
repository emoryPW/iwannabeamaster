// DAT-01..04: the mirror over a stub transport (snapshot, idempotent patches, version gaps, plan blocks).
import { describe, expect, it } from 'vitest'
import type { DispatchReply, Snapshot } from '@shared/contract'
import type { ApiTransport, ChangePayload, ChannelName, EventMap, EventName } from '@shared/ipc'
import { ok } from '@shared/result'
import { at, defaultSettings, emptyDocState, node, planBlock, session } from '@shared/testing'
import { toSaveData } from '@core/store'
import { createCore } from './core'

const T = at('2026-03-10T12:00')

interface Stub extends ApiTransport {
  push<E extends EventName>(ev: E, p: EventMap[E]): void
  snapshots: number
  version: number
  blocks: ReturnType<typeof planBlock>[]
}

function stub(): Stub {
  const handlers: { [E in EventName]: ((p: EventMap[E]) => void)[] } = {
    'core:change': [],
    'timer:view': [],
    'steam:status': [],
    'app:notice': []
  }
  const doc = emptyDocState({ settings: defaultSettings('d') })
  const self: Stub = {
    snapshots: 0,
    version: 0,
    blocks: [],
    push: (ev, p) => {
      for (const h of handlers[ev]) h(p)
    },
    ping: () => Promise.resolve('pong' as const),
    on: (ev, cb) => {
      const list = handlers[ev] as (typeof cb)[]
      list.push(cb)
      return () => list.splice(list.indexOf(cb), 1)
    },
    invoke: (ch: ChannelName) => {
      if (ch === 'core:snapshot') {
        self.snapshots++
        const snap: Snapshot = {
          version: self.version,
          doc: {
            ...toSaveData(doc, { writeSeq: 0, savedAt: 0 }),
            planBlocks: self.blocks
          },
          prefs: {
            deviceId: 'd',
            deviceName: 'd',
            language: 'en',
            theme: 'system',
            uiScale: 1,
            reduceMotion: 'system',
            sound: false,
            volume: 0.5,
            quiet: false,
            resultsMode: 'events',
            lastNodeId: null,
            skin: 'pixel',
            readableText: false,
            flashyOutline: false,
            avatarFace: 'soft',
            avatarHair: 'side',
            avatarSkin: 'warm',
            avatarAccessory: 'none',
            avatarHeadwear: 'rank'
          },
          timer: { kind: 'idle' },
          steam: {
            kind: 'mock',
            available: true,
            reason: null,
            appId: 480,
            pendingUnlocks: 0,
            lastSyncAt: null,
            language: null,
            cloud: null
          },
          notices: [],
          readonly: false,
          edition: 'full'
        }
        return Promise.resolve(snap)
      }
      const r: DispatchReply = ok({ applied: null, timer: null })
      return Promise.resolve(r)
    }
  }
  return self
}

const change = (version: number, patch: ChangePayload['patch']): ChangePayload => ({
  version,
  patch,
  events: []
})
const tick = (): Promise<void> => new Promise((r) => setTimeout(r, 0))

async function loaded(t: Stub) {
  const core = createCore({ transport: t, now: () => T, tzOffsetMin: () => 0 })
  await core.load()
  return core
}

describe('DAT-01 snapshot and patches', () => {
  it('loads the snapshot and upserts patches by id, idempotently', async () => {
    const t = stub()
    const core = await loaded(t)
    expect(core.mirror.getState().ready).toBe(true)
    expect(core.mirror.getState().today).toBe('2026-03-10')
    const n = node({ id: 'm1', parentId: null, title: 'One' })
    t.push('core:change', change(1, { nodes: [n] }))
    expect(core.mirror.getState().doc.nodes.get('m1')?.title).toBe('One')
    const doc1 = core.mirror.getState().doc
    t.push('core:change', change(1, { nodes: [{ ...n, title: 'Replayed' }] }))
    expect(core.mirror.getState().doc).toBe(doc1)
    expect(core.mirror.getState().doc.nodes.get('m1')?.title).toBe('One')
    t.push(
      'core:change',
      change(2, { nodes: [{ ...n, title: 'Two' }], sessions: [session({ id: 's1' })] })
    )
    const s = core.mirror.getState()
    expect(s.doc.nodes.get('m1')?.title).toBe('Two')
    expect(s.doc.sessions.has('s1')).toBe(true)
    expect(s.version).toBe(2)
    expect(t.snapshots).toBe(1)
  })
})

describe('DAT-01 first ready state', () => {
  it('has the real practice day in the same update that sets ready', async () => {
    const t = stub()
    const core = createCore({ transport: t, now: () => T, tzOffsetMin: () => 0 })
    const seen: string[] = []
    core.mirror.subscribe((s) => {
      if (s.ready) seen.push(s.today)
    })
    await core.load()
    expect(seen[0]).toBe('2026-03-10')
  })
})

describe('DAT-02 version gaps', () => {
  it('resyncs when a version is missing and ignores the late older patch', async () => {
    const t = stub()
    const core = await loaded(t)
    t.version = 3
    t.push('core:change', change(3, { sessions: [session({ id: 'late' })] }))
    await tick()
    expect(t.snapshots).toBe(2)
    expect(core.mirror.getState().version).toBe(3)
    t.push('core:change', change(2, { sessions: [session({ id: 'older' })] }))
    expect(core.mirror.getState().doc.sessions.has('older')).toBe(false)
    expect(core.mirror.getState().version).toBe(3)
  })

  it('still announces the events of the change that exposed the gap', async () => {
    const t = stub()
    const core = await loaded(t)
    const seen: string[] = []
    core.onChange((b) => seen.push(...b.events.map((e) => e.t)))
    t.version = 5
    t.push('core:change', { version: 5, patch: {}, events: [{ t: 'NodeCompleted', nodeId: 'x' }] })
    await tick()
    expect(seen).toEqual(['NodeCompleted'])
  })

  it('buffers changes that arrive during a resync and replays the newer ones', async () => {
    const t = stub()
    const core = await loaded(t)
    t.version = 4
    t.push('core:change', change(4, {}))
    t.push('core:change', change(5, { sessions: [session({ id: 'after' })] }))
    await tick()
    expect(core.mirror.getState().version).toBe(5)
    expect(core.mirror.getState().doc.sessions.has('after')).toBe(true)
  })
})

describe('DAT-03 plan blocks, prefs, timer and notices', () => {
  it('upserts plan blocks and tombstones', async () => {
    const t = stub()
    const core = await loaded(t)
    const b = planBlock({ id: 'b1', nodeId: 'n', day: '2026-03-10' })
    t.push('core:change', change(1, { planBlocks: [b] }))
    expect(core.mirror.getState().doc.planBlocks.get('b1')?.deletedAt).toBeNull()
    t.push('core:change', change(2, { planBlocks: [{ ...b, deletedAt: T }] }))
    expect(core.mirror.getState().doc.planBlocks.get('b1')?.deletedAt).toBe(T)
    expect(core.mirror.getState().doc.planBlocks.size).toBe(1)
  })

  it('applies prefs from a change whatever its version', async () => {
    const t = stub()
    const core = await loaded(t)
    const prefs = { ...core.mirror.getState().prefs, theme: 'dark' as const }
    t.push('core:change', { version: 0, patch: {}, events: [], prefs })
    expect(core.mirror.getState().prefs.theme).toBe('dark')
  })

  it('follows timer views, steam status and notices; a notice can be dismissed', async () => {
    const t = stub()
    const core = await loaded(t)
    t.push('timer:view', {
      kind: 'running',
      runId: 'r',
      nodeId: 'n',
      mode: 'stopwatch',
      targetSec: null,
      elapsedSec: 3,
      startedAt: T,
      promptDue: false
    })
    expect(core.mirror.getState().timer.kind).toBe('running')
    t.push('steam:status', { ...core.mirror.getState().steam, pendingUnlocks: 2 })
    expect(core.mirror.getState().steam.pendingUnlocks).toBe(2)
    const n = { id: 'n1', at: T, kind: 'slept' as const, params: {} }
    t.push('app:notice', n)
    t.push('app:notice', n)
    expect(core.mirror.getState().notices).toHaveLength(1)
    core.dismissNotice('n1')
    expect(core.mirror.getState().notices).toHaveLength(0)
  })

  it('answers INTERNAL when the transport rejects a dispatch', async () => {
    const t = stub()
    t.invoke = () => Promise.reject(new Error('boom'))
    const core = createCore({ transport: t })
    const r = await core.dispatch({ t: 'timer.stop' })
    expect(r).toEqual({ ok: false, code: 'INTERNAL' })
  })
})
