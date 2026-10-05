// Deterministic demo world (T13b): a DocState without unlocks (the Store derives them at startup).
import { defaultSettings } from '@shared/testing'
import type { DocState, GoalNode, Lang } from '@shared/types'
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
  return {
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
}
