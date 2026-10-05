// Shared builders of the tree test files.
import type { DocPatch } from '@shared/contract'
import type { Result } from '@shared/result'
import { emptyDocState, makeCtx, node } from '@shared/testing'
import type { DocState, GoalNode } from '@shared/types'
import { applyPatch } from './index'

export const ctx = () => makeCtx()

export function world(nodes: GoalNode[], extra: Partial<DocState> = {}): DocState {
  return emptyDocState({ nodes: new Map(nodes.map((n) => [n.id, n])), ...extra })
}

export function must<T>(r: Result<T>): T {
  if (!r.ok) throw new Error(`expected ok, got ${r.code}`)
  return r.value
}

export function applied(state: DocState, r: Result<DocPatch>): DocState {
  return applyPatch(state, must(r))
}

export const root = () => node({ id: 'm1', parentId: null })
