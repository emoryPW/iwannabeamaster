// Shared helpers of the tree commands. Every entity written gets a fresh, strictly newer updatedAt.
import { LIMITS, TITLE_MAX } from '@shared/constants'
import type { Ctx, Syncable } from '@shared/types'

/** Edition-dependent limits; the store passes `LIMITS[edition]` values (defaults are the full edition). */
export interface TreeOpts {
  maxDepth?: number
  maxMasteries?: number
}

export const maxDepthOf = (o?: TreeOpts): number => o?.maxDepth ?? LIMITS.full.depth
export const maxMasteriesOf = (o?: TreeOpts): number => o?.maxMasteries ?? LIMITS.full.masteries

/** A stamp newer than the entity's own updatedAt, so a local edit always wins a last-writer merge. */
export function stampAfter(ctx: Ctx, ...prior: Syncable[]): number {
  let at = ctx.stamp()
  for (const p of prior) at = Math.max(at, p.updatedAt + 1)
  return at
}

export function touch<T extends Syncable>(e: T, ctx: Ctx, at: number = stampAfter(ctx, e)): T {
  return { ...e, updatedAt: at, updatedBy: ctx.deviceId }
}

export function cleanTitle(raw: string, min = 1): string | null {
  const t = raw.trim()
  return t.length >= min && t.length <= TITLE_MAX ? t : null
}

export const isMinutes = (v: unknown): v is number =>
  typeof v === 'number' && Number.isInteger(v) && v >= 1
