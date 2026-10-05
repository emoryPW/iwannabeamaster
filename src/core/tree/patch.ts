// Apply a DocPatch to a DocState (whole-entity upserts). Returns a new state; maps are copied.
import type { DocPatch } from '@shared/contract'
import type { DocState } from '@shared/types'

export function applyPatch(state: DocState, patch: DocPatch): DocState {
  const next: DocState = {
    ...state,
    nodes: new Map(state.nodes),
    sessions: new Map(state.sessions),
    benchmarks: new Map(state.benchmarks),
    planBlocks: new Map(state.planBlocks),
    unlocks: new Map(state.unlocks),
    highWater: { ...state.highWater, ...patch.highWater },
    marks: { ...state.marks, ...patch.marks },
    settings: patch.settings ?? state.settings,
    devices: { ...state.devices, ...patch.devices }
  }
  for (const n of patch.nodes ?? []) next.nodes.set(n.id, n)
  for (const s of patch.sessions ?? []) next.sessions.set(s.id, s)
  for (const b of patch.benchmarks ?? []) next.benchmarks.set(b.id, b)
  for (const p of patch.planBlocks ?? []) next.planBlocks.set(p.id, p)
  for (const u of patch.unlocks ?? []) next.unlocks.set(u.key, u)
  return next
}
