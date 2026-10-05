// Conservation guard (PLAN 5.7): id survival plus value fidelity against the last-writer version.
import type { Result } from '@shared/result'
import { err, ok } from '@shared/result'
import type { Id, SaveData, Syncable } from '@shared/types'
import { REPAIR_ID } from './repair'

export type LossKind = 'lost' | 'changed'
export type LossEntity = 'node' | 'session' | 'benchmark' | 'planBlock'

export interface LossViolation {
  kind: LossKind
  entity: LossEntity
  id: Id
  field?: string
}

interface Spec {
  entity: LossEntity
  list: (d: SaveData) => readonly Syncable[]
  fields: readonly string[]
}

const SPECS: readonly Spec[] = [
  { entity: 'node', list: (d) => d.nodes, fields: [] },
  { entity: 'session', list: (d) => d.sessions, fields: ['durationSec', 'nodeId', 'startedAt'] },
  { entity: 'benchmark', list: (d) => d.benchmarks, fields: ['nodeId'] },
  {
    entity: 'planBlock',
    list: (d) => d.planBlocks,
    fields: ['nodeId', 'day', 'startMin', 'plannedMin']
  }
]

const stampCmp = (a: Syncable, b: Syncable): number =>
  a.updatedAt - b.updatedAt || (a.updatedBy < b.updatedBy ? -1 : a.updatedBy > b.updatedBy ? 1 : 0)

const field = (e: Syncable, name: string): unknown =>
  (e as unknown as Record<string, unknown>)[name]

function check(
  spec: Spec,
  inputs: readonly SaveData[],
  output: SaveData,
  out: LossViolation[]
): void {
  const live = new Set<Id>()
  const dead = new Set<Id>()
  const best = new Map<Id, Syncable[]>() // the versions tied at the largest (updatedAt, updatedBy)
  for (const input of inputs) {
    for (const e of spec.list(input)) {
      ;(e.deletedAt === null ? live : dead).add(e.id)
      const cur = best.get(e.id)
      const first = cur?.[0]
      if (cur === undefined || first === undefined) best.set(e.id, [e])
      else {
        const c = stampCmp(e, first)
        if (c > 0) best.set(e.id, [e])
        else if (c === 0) cur.push(e)
      }
    }
  }
  const outById = new Map<Id, Syncable>(spec.list(output).map((e) => [e.id, e]))

  for (const id of live) {
    if (dead.has(id)) continue
    const o = outById.get(id)
    if (o === undefined || o.deletedAt !== null) out.push({ kind: 'lost', entity: spec.entity, id })
  }
  for (const [id, versions] of best) {
    const o = outById.get(id)
    if (o === undefined) continue
    const fields =
      o.updatedBy === REPAIR_ID ? spec.fields.filter((f) => f !== 'nodeId') : spec.fields
    const bad = fields.find((f) => !versions.some((v) => field(v, f) === field(o, f)))
    if (bad !== undefined) out.push({ kind: 'changed', entity: spec.entity, id, field: bad })
  }
}

/** Every way `output` loses or alters data held by `inputs`. */
export function findLoss(inputs: readonly SaveData[], output: SaveData): LossViolation[] {
  const out: LossViolation[] = []
  for (const spec of SPECS) check(spec, inputs, output, out)
  return out
}

/**
 * `ok` when nothing is lost. **Id survival:** every node, session, benchmark and plan block live in some input and
 * tombstoned in none is live in the output. **Value fidelity:** each output record keeps the guarded fields of
 * the input version with the largest `(updatedAt, updatedBy)` (a field moved by `repair` is exempt).
 */
export function assertNoLoss(inputs: readonly SaveData[], output: SaveData): Result<null> {
  const v = findLoss(inputs, output)
  const first = v[0]
  if (first === undefined) return ok(null)
  return err('INTERNAL', {
    guard: 'assertNoLoss',
    violations: v.length,
    kind: first.kind,
    entity: first.entity,
    id: first.id,
    ...(first.field === undefined ? {} : { field: first.field })
  })
}
