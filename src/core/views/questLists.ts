// Pixel Quest list and count helpers (IMPLEMENTATION R2b): skills, card quest, time equivalents, camp logs,
// day-ring dots, allocation blocks, room sizes and biomes. Pure; no React, no clock.
import { REGIONS, nextOutfit, outfitTier, type Region } from '@shared/regions'
import type { LevelProgress, OutfitView, SkillsView } from '@shared/questViews'
import type { MasteryCardView, TreeView } from '@shared/views'
import { levelProgress } from '../progress/levels'

const HOUR = 3600

/** Depth-1 rows of a mastery tree as skills (archived rows are kept). */
export function skillsView(tree: TreeView): SkillsView {
  const rows = tree.rows
    .filter((r) => r.depth === 1)
    .map((r, index) => {
      const level = levelProgress(r.rolledSec)
      return {
        id: r.id,
        title: r.title,
        index,
        color: r.color,
        archived: r.archived,
        level,
        rolledSec: r.rolledSec,
        targetMin: r.targetMin,
        toNextSec: level.remainingSec
      }
    })
  const root = tree.rows.find((r) => r.depth === 0)
  return {
    rows,
    total: rows.reduce((sum, r) => sum + r.level.level, 0),
    unsortedSec: root?.ownSec ?? 0
  }
}

/** Level, region and outfit of a Masteries card. */
export function cardQuest(card: MasteryCardView): {
  level: LevelProgress
  region: Region
  outfit: OutfitView
} {
  const idx = Math.min(Math.max(0, card.rank.index), REGIONS.length - 1)
  const next = nextOutfit(idx)
  return {
    level: levelProgress(card.rolledSec),
    region: REGIONS[idx],
    outfit: {
      tier: outfitTier(idx),
      nextTier: next ? next.tier : null,
      nextAtHours: next ? next.atHours : null
    }
  }
}

const oneDecimal = (n: number): number => Math.round(n * 10) / 10

/** Days of nonstop practice and forty-hour work weeks, one decimal. */
export function timeEquivalent(sec: number): { days: number; workWeeks: number } {
  const hours = Math.max(0, sec) / HOUR
  return { days: oneDecimal(hours / 24), workWeeks: oneDecimal(hours / 40) }
}

/** Camp-fire logs for the streak: lit, one half, and ghost logs up to the best chain. */
export function campfireLogs(
  chain: number,
  best: number,
  max = 30
): { perLog: number; lit: number; half: number; ghost: number } {
  const c = Math.max(0, Math.floor(chain))
  const b = Math.max(0, Math.floor(best))
  const perLog = Math.max(1, Math.ceil(Math.max(c, b) / Math.max(1, max)))
  const lit = Math.floor(c / perLog)
  const half = c % perLog > 0 ? 1 : 0
  const ghost = Math.max(0, Math.ceil(b / perLog) - lit - half)
  return { perLog, lit, half, ghost }
}

/** Thirty dots for the day target plus a bonus lap of up to fifteen. */
export function dayRingDots(sec: number, targetSec: number): { lit: number; bonus: number } {
  if (!(targetSec > 0) || !(sec > 0)) return { lit: 0, bonus: 0 }
  const lit = Math.min(30, Math.floor((30 * sec) / targetSec))
  const bonus = Math.min(15, Math.max(0, Math.floor((30 * (sec - targetSec)) / targetSec)))
  return { lit, bonus }
}

/** The 40-block allocation bar; the boundary block may be partial (fractional counts). */
export function allocationBlocks(
  allocatedMin: number,
  unplannedMin: number,
  targetMin: number
): { solid: number; unplanned: number; perBlockMin: number } {
  const blocks = 40
  if (!(targetMin > 0)) return { solid: 0, unplanned: 0, perBlockMin: 0 }
  const solid = Math.min(blocks, (blocks * Math.max(0, allocatedMin)) / targetMin)
  const unplanned = Math.min(blocks - solid, (blocks * Math.max(0, unplannedMin)) / targetMin)
  return { solid, unplanned, perBlockMin: targetMin / blocks }
}

/** Graph room side in art px: clamp(8 + 2 * round(sqrt(hours)), 10, 28). */
export function roomSide(rolledSec: number): number {
  const hours = Math.max(0, rolledSec) / HOUR
  return Math.min(28, Math.max(10, 8 + 2 * Math.round(Math.sqrt(hours))))
}

// The eight branch colours the app writes (identity domain of the paper palette `goals`).
const GOAL_COLORS = [
  '#e69f00',
  '#56b4e9',
  '#009e73',
  '#f0e442',
  '#0072b2',
  '#d55e00',
  '#cc79a7',
  '#4a4a4a'
]

/** Biome 0..7 of a branch: the palette slot of its colour, else its index modulo 8. */
export function biomeOf(branchIndex: number, color: string | null): number {
  const i = color === null ? -1 : GOAL_COLORS.indexOf(color.toLowerCase())
  if (i >= 0) return i
  return ((Math.floor(branchIndex) % 8) + 8) % 8
}
