// Deterministic demo world (T13b): a DocState whose unlock records come from the real rules, shown as already
// synced to Steam except the most recent one (so screenshots do not read 'Waiting for Steam' everywhere).
import { RULES } from '@shared/constants'
import { defaultSettings } from '@shared/testing'
import type { DocState, GoalNode, Lang } from '@shared/types'
import { createStore } from '../store'
import { DSH, makeCalendar } from './calendar'
import { DEMO_DEVICE, buildMastery } from './nodes'
import { buildBenchmarks, buildPlanBlocks } from './plan'
import { HISTORY_DAYS, buildSessions } from './sessions'

/** Release builds must not contain this string: `check:bundle` greps for it. */
export const DEMO_SENTINEL = 'iwbam-sentinel:demo-world'
const registry = globalThis as { __iwbamSentinels?: string[] }
const sentinels = (registry.__iwbamSentinels ??= [])
if (!sentinels.includes(DEMO_SENTINEL)) sentinels.push(DEMO_SENTINEL)

export interface DemoOptions {
  lang: Lang
  now: number
  scale: 'normal' | '20k'
  /** Minutes east of UTC of the host (default 0); pass ctx.tzOffsetMin(now) so "today" matches the app. */
  tzOffsetMin?: number
}

export function createDemoWorld(opts: DemoOptions): DocState {
  const { lang, now, scale } = opts
  const tz = opts.tzOffsetMin ?? 0
  const cal = makeCalendar(now, tz)
  const created = cal.at(HISTORY_DAYS + 7, 0)
  const shapes = [0, 1, 2].map((i) => buildMastery(i, lang, created))
  const planned = buildSessions(cal, scale, shapes, now, tz)
  const nodes = new Map<string, GoalNode>()
  for (const s of shapes) for (const n of s.nodes) nodes.set(n.id, n)
  const archived = nodes.get('demo-m3')
  if (archived)
    nodes.set(archived.id, { ...archived, archivedAt: cal.at(300, 0), updatedAt: cal.at(300, 0) })
  const blocks = buildPlanBlocks(cal, planned, lang, now)
  const benchmarks = buildBenchmarks(cal, shapes, planned.sessions, lang, now, tz)
  const doc: DocState = {
    deviceId: DEMO_DEVICE,
    clock: now,
    nodes,
    sessions: new Map(planned.sessions.map((s) => [s.id, s])),
    benchmarks: new Map(benchmarks.map((b) => [b.id, b])),
    planBlocks: new Map(blocks.map((b) => [b.id, b])),
    unlocks: new Map(),
    highWater: {},
    marks: {},
    settings: { ...defaultSettings(DEMO_DEVICE), dayStartHour: DSH, updatedAt: now },
    devices: { [DEMO_DEVICE]: { name: 'Demo', lastSeenAt: now } }
  }
  return withSyncedUnlocks(doc, now, tz)
}

function withSyncedUnlocks(doc: DocState, now: number, tz: number): DocState {
  let seq = 0
  const store = createStore(
    doc,
    {
      now: () => now,
      newId: () => `demo-u${++seq}`,
      deviceId: DEMO_DEVICE,
      stamp: () => now,
      clockSkewed: () => false,
      tzOffsetMin: () => tz
    },
    RULES
  )
  store.reconcileDerived()
  const records = [...store.state().unlocks.values()]
  const unlocks = new Map(
    records.map((u, i) => [
      u.key,
      i === records.length - 1 ? u : { ...u, steamSyncedAt: u.unlockedAt }
    ])
  )
  return { ...store.state(), unlocks }
}
