// Shared builders of the Store tests: a store on a fake clock and day-by-day practice helpers.
import type { Rules } from '@shared/constants'
import type { Applied, DomainEvent, StoreCommand } from '@shared/contract'
import type { Result } from '@shared/result'
import { at, emptyDocState, makeCtx, type TestCtx } from '@shared/testing'
import type { DocState, Id, SaveData } from '@shared/types'
import { DAY } from '../time/days'
import { createStore } from './store'
import type { Store } from './types'

export interface Rig {
  ctx: TestCtx
  store: Store
  /** Every event of every change since the rig was built, in order. */
  events: DomainEvent[]
}

export function rig(
  opts: { rules?: Rules; initial?: SaveData | DocState; deviceId?: string; now?: string } = {}
): Rig {
  const ctx = makeCtx({
    now: at(opts.now ?? '2026-01-01T18:00'),
    deviceId: opts.deviceId ?? 'dev-a',
    idPrefix: `${opts.deviceId ?? 'dev-a'}-`
  })
  const initial = opts.initial ?? emptyDocState({ deviceId: ctx.deviceId })
  const store = opts.rules ? createStore(initial, ctx, opts.rules) : createStore(initial, ctx)
  const events: DomainEvent[] = []
  store.subscribe((c) => events.push(...c.applied.events))
  return { ctx, store, events }
}

export function must<T>(r: Result<T>): T {
  if (!r.ok) throw new Error(`expected ok, got ${r.code}`)
  return r.value
}

export const run = (r: Rig, cmd: StoreCommand, env?: { timer?: { startedAt: number } }): Applied =>
  must(r.store.execute(cmd, env))

export function findNode(r: Rig, title: string): Id {
  for (const n of r.store.state().nodes.values())
    if (n.title === title && n.deletedAt === null) return n.id
  throw new Error(`no node ${title}`)
}

export function createAI(
  r: Rig,
  extra: Partial<Extract<StoreCommand, { t: 'mastery.create' }>> = {}
): Id {
  run(r, { t: 'mastery.create', title: 'AI', templateId: 'ai', lang: 'en', ...extra })
  return findNode(r, 'AI')
}

let seg = 0
/** Commit a timer segment of `sec` seconds that ends at the clock's now. */
export function commit(r: Rig, nodeId: Id, sec: number, tz = 0): Result<Applied> {
  return r.store.commitTimerSegment({
    segmentId: `seg-${r.ctx.deviceId}-${++seg}`,
    runId: `run-${seg}`,
    nodeId,
    startedAt: r.ctx.now() - sec * 1000,
    durationSec: sec,
    tzOffsetMin: tz,
    flags: {}
  })
}

/** One practice day: log `sec` ending now, then move the clock one day on. */
export function logDay(r: Rig, nodeId: Id, sec: number): Applied {
  const a = must(commit(r, nodeId, sec))
  r.ctx.advance(DAY)
  return a
}

export const unlockKeys = (r: Rig): string[] => [...r.store.state().unlocks.keys()]
export const unlockedEvents = (r: Rig): string[] =>
  r.events.flatMap((e) => (e.t === 'AchievementUnlocked' ? [e.key] : []))
