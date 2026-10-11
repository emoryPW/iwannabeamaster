// Cosmetic credits: one per distinct practice day, derived from the saved sessions (no wallet, no spending).
import { nextAccessory, unlockedAccessories, type AccessoryId } from '@shared/cosmetics'
import type { Ctx, DocState } from '@shared/types'
import { computeMetrics } from '../progress/metrics'

export interface CosmeticsView {
  /** Distinct qualified practice days, all time, across masteries. */
  credits: number
  unlocked: readonly AccessoryId[]
  next: { id: AccessoryId; remaining: number } | null
}

/** Recomputed from the current records on every call, so delete, undo, import and merge change it naturally. */
export function cosmeticsView(state: DocState, ctx: Ctx): CosmeticsView {
  const credits = computeMetrics(state, ctx.now(), state.settings).practiceDays
  return { credits, unlocked: unlockedAccessories(credits), next: nextAccessory(credits) }
}
