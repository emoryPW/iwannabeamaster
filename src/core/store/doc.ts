// SaveData <-> DocState and small patch helpers (PLAN 5.1, 5.9). Pure.
import type { DocPatch } from '@shared/contract'
import type { DocState, Id, SaveData, Syncable } from '@shared/types'

const byId = <T extends { id: Id }>(a: T, b: T): number => (a.id < b.id ? -1 : a.id > b.id ? 1 : 0)
const sorted = <T extends { id: Id }>(m: ReadonlyMap<Id, T>): T[] => [...m.values()].sort(byId)

export const isDocState = (v: SaveData | DocState): v is DocState => v.nodes instanceof Map

/** Arrays to Maps; the unlock ledger keeps the array order (it is the unlock order). */
export function fromSaveData(data: SaveData): DocState {
  return {
    deviceId: data.deviceId,
    clock: data.clock,
    nodes: new Map(data.nodes.map((n) => [n.id, n])),
    sessions: new Map(data.sessions.map((s) => [s.id, s])),
    benchmarks: new Map(data.benchmarks.map((b) => [b.id, b])),
    planBlocks: new Map(data.planBlocks.map((p) => [p.id, p])),
    unlocks: new Map(data.unlocks.map((u) => [u.key, u])),
    highWater: { ...data.highWater },
    marks: { ...data.marks },
    settings: data.settings,
    devices: { ...data.devices }
  }
}

/** Maps to arrays sorted by id (stable checksums); unlocks stay in ledger order. */
export function toSaveData(
  state: DocState,
  meta: Pick<SaveData, 'writeSeq' | 'savedAt'>
): SaveData {
  return {
    deviceId: state.deviceId,
    writeSeq: meta.writeSeq,
    savedAt: meta.savedAt,
    clock: state.clock,
    nodes: sorted(state.nodes),
    sessions: sorted(state.sessions),
    benchmarks: sorted(state.benchmarks),
    planBlocks: sorted(state.planBlocks),
    unlocks: [...state.unlocks.values()],
    highWater: { ...state.highWater },
    marks: { ...state.marks },
    settings: state.settings,
    devices: { ...state.devices }
  }
}

const mergeList = <T>(
  a: T[] | undefined,
  b: T[] | undefined,
  key: (e: T) => string
): T[] | undefined => {
  if (!a && !b) return undefined
  const m = new Map<string, T>()
  for (const e of a ?? []) m.set(key(e), e)
  for (const e of b ?? []) m.set(key(e), e)
  return [...m.values()]
}

/** `b` after `a`: an entity in both keeps `b`'s version. */
export function mergePatch(a: DocPatch, b: DocPatch): DocPatch {
  const out: DocPatch = {}
  const nodes = mergeList(a.nodes, b.nodes, (e) => e.id)
  const sessions = mergeList(a.sessions, b.sessions, (e) => e.id)
  const benchmarks = mergeList(a.benchmarks, b.benchmarks, (e) => e.id)
  const planBlocks = mergeList(a.planBlocks, b.planBlocks, (e) => e.id)
  const unlocks = mergeList(a.unlocks, b.unlocks, (e) => e.key)
  if (nodes) out.nodes = nodes
  if (sessions) out.sessions = sessions
  if (benchmarks) out.benchmarks = benchmarks
  if (planBlocks) out.planBlocks = planBlocks
  if (unlocks) out.unlocks = unlocks
  if (a.highWater || b.highWater) out.highWater = { ...a.highWater, ...b.highWater }
  if (a.marks || b.marks) out.marks = { ...a.marks, ...b.marks }
  const settings = b.settings ?? a.settings
  if (settings) out.settings = settings
  if (a.devices || b.devices) out.devices = { ...a.devices, ...b.devices }
  return out
}

/** The largest `updatedAt` an entity of the patch carries (the document clock moves up to it). */
export function patchClock(p: DocPatch): number {
  let max = 0
  const scan = (list: readonly Syncable[] | undefined): void => {
    for (const e of list ?? []) if (e.updatedAt > max) max = e.updatedAt
  }
  scan(p.nodes)
  scan(p.sessions)
  scan(p.benchmarks)
  scan(p.planBlocks)
  if (p.settings && p.settings.updatedAt > max) max = p.settings.updatedAt
  return max
}

export const isEmptyPatch = (p: DocPatch): boolean =>
  !(
    p.nodes?.length ||
    p.sessions?.length ||
    p.benchmarks?.length ||
    p.planBlocks?.length ||
    p.unlocks?.length ||
    p.settings ||
    (p.highWater && Object.keys(p.highWater).length) ||
    (p.marks && Object.keys(p.marks).length) ||
    (p.devices && Object.keys(p.devices).length)
  )

/** Entities of `next` that differ from `prev` (by reference or by value for unlocks), as a patch. */
export function diffPatch(prev: DocState, next: DocState): DocPatch {
  const out: DocPatch = {}
  const changed = <T extends { id: Id }>(a: ReadonlyMap<Id, T>, b: ReadonlyMap<Id, T>): T[] =>
    [...b.values()].filter(
      (e) => a.get(e.id) !== e && JSON.stringify(a.get(e.id)) !== JSON.stringify(e)
    )
  const nodes = changed(prev.nodes, next.nodes)
  const sessions = changed(prev.sessions, next.sessions)
  const benchmarks = changed(prev.benchmarks, next.benchmarks)
  const planBlocks = changed(prev.planBlocks, next.planBlocks)
  const unlocks = [...next.unlocks.values()].filter(
    (u) => JSON.stringify(prev.unlocks.get(u.key)) !== JSON.stringify(u)
  )
  if (nodes.length) out.nodes = nodes
  if (sessions.length) out.sessions = sessions
  if (benchmarks.length) out.benchmarks = benchmarks
  if (planBlocks.length) out.planBlocks = planBlocks
  if (unlocks.length) out.unlocks = unlocks
  const hw = Object.entries(next.highWater).filter(
    ([k, v]) => prev.highWater[k as keyof typeof prev.highWater] !== v
  )
  if (hw.length) out.highWater = Object.fromEntries(hw)
  const marks = Object.entries(next.marks).filter(([k, v]) => prev.marks[k] !== v)
  if (marks.length) out.marks = Object.fromEntries(marks)
  if (JSON.stringify(prev.settings) !== JSON.stringify(next.settings)) out.settings = next.settings
  const devices = Object.entries(next.devices).filter(
    ([k, v]) => JSON.stringify(prev.devices[k]) !== JSON.stringify(v)
  )
  if (devices.length) out.devices = Object.fromEntries(devices)
  return out
}
