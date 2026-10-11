// Pixel Quest level arithmetic (PLAN 2.7, IMPLEMENTATION R1h).
// Pure; level = floor(sqrt(rolled hours)), level L spans 2L + 1 hours.
import { RANKS, rankIndexForSec } from '@shared/ranks'
import type { LevelProgress } from '@shared/questViews'

// ---------------------------------------------------------------------------
// Level basics
// ---------------------------------------------------------------------------

/**
 * Level for a given number of rolled seconds.
 * `level(sec) = max L >= 0 such that L * L * 3600 <= sec` = floor(sqrt(hours)).
 * NaN and negative give 0; Infinity and huge values clamp to the largest safe integer.
 */
export function levelOfSec(sec: number): number {
  if (Number.isNaN(sec) || sec <= 0) return 0
  const s = Math.min(sec, Number.MAX_SAFE_INTEGER)
  let L = Math.floor(Math.sqrt(s / 3600))
  // One-step integer correction for floating-point error at exact boundaries
  if (L * L * 3600 > s) L--
  else if ((L + 1) * (L + 1) * 3600 <= s) L++
  return L
}

/** First second of level L (L^2 hours in seconds). */
export function levelStartSec(level: number): number {
  return level * level * 3600
}

// ---------------------------------------------------------------------------
// Level progress (the XP bar)
// ---------------------------------------------------------------------------

/**
 * Full progress report for a rolled-seconds value.
 * All values are exact integer arithmetic where possible (seconds, minutes).
 */
export function levelProgress(sec: number): LevelProgress {
  const s = Math.max(0, sec)
  const level = levelOfSec(s)
  const spanHours = 2 * level + 1
  const startSec = levelStartSec(level)
  const nextSec = levelStartSec(level + 1)
  const spanSec = nextSec - startSec // = spanHours * 3600
  const intoSec = s - startSec
  const remainingSec = nextSec - s
  const fraction = spanSec > 0 ? intoSec / spanSec : 0
  const litPips = Math.floor(intoSec / 3600)
  const partial = (intoSec % 3600) / 3600
  const xpInto = Math.floor(intoSec / 60)
  const xpSpan = spanHours * 60

  return {
    level,
    spanHours,
    startSec,
    nextSec,
    intoSec,
    spanSec,
    remainingSec,
    fraction,
    litPips,
    partial,
    xpInto,
    xpSpan
  }
}

// ---------------------------------------------------------------------------
// Pip layout (the XP bar when it cannot show one pip per hour)
// ---------------------------------------------------------------------------

/**
 * How many pips to draw for a given level and available space.
 * While `2L + 1 <= maxPips`, one pip per hour.
 * Otherwise `k = ceil(span / maxPips)` hours per pip, `pips = ceil(span / k)`.
 */
export function pipLayout(level: number, maxPips: number): { pips: number; hoursPerPip: number } {
  const span = 2 * level + 1
  if (span <= maxPips) return { pips: span, hoursPerPip: 1 }
  const k = Math.ceil(span / maxPips)
  const pips = Math.ceil(span / k)
  return { pips, hoursPerPip: k }
}

// ---------------------------------------------------------------------------
// Practice level (all-time hours across all live roots)
// ---------------------------------------------------------------------------

/** Practice level from total rolled seconds across all masteries. */
export function practiceLevel(totalSec: number): number {
  return levelOfSec(totalSec)
}

/** Decoration rings: one ring per 10 levels. */
export function practiceRings(level: number): number {
  return Math.floor(level / 10)
}

// ---------------------------------------------------------------------------
// Rank band numbers
// ---------------------------------------------------------------------------

export interface RankBand {
  index: number
  startHours: number
  nextHours: number | null
  intoSec: number
  spanSec: number
  fraction: number
  remainingSec: number
}

/**
 * Band progress within the current rank.
 * For the top rank (Master), `nextHours` is null and `fraction` is 1.
 */
export function rankBand(sec: number): RankBand {
  const s = Math.max(0, sec)
  const idx = rankIndexForSec(s)
  const rank = RANKS[idx]
  const next = RANKS[idx + 1] ?? null
  const startHours = rank.minHours
  const nextHours = next?.minHours ?? null
  const startS = startHours * 3600
  const intoSec = s - startS

  if (next === null) {
    return { index: idx, startHours, nextHours, intoSec, spanSec: 0, fraction: 1, remainingSec: 0 }
  }

  const spanSec = next.minHours * 3600 - startS
  const remainingSec = next.minHours * 3600 - s
  const fraction = intoSec / spanSec

  return { index: idx, startHours, nextHours, intoSec, spanSec, fraction, remainingSec }
}

// ---------------------------------------------------------------------------
// Ledges to next rank
// ---------------------------------------------------------------------------

export interface Ledge {
  /** Hours to reach this ledge from the previous one (or from the current position for the first). */
  hours: number
  /** Level at this ledge (null if the ledge is the rank mark alone). */
  level: number | null
  /** Whether this ledge is the next rank threshold. */
  isRank: boolean
}

/**
 * The "ledges" between the current position and the next rank threshold:
 * every level square (L^2 hours) strictly above the position and strictly below
 * the next rank mark, then the rank mark itself. If a level square coincides with
 * the rank threshold, they merge into one ledge. Returns an empty array at Master.
 */
export function ledgesToNextRank(sec: number): Ledge[] {
  const s = Math.max(0, sec)
  const idx = rankIndexForSec(s)
  const nextRank = RANKS[idx + 1]
  if (!nextRank) return [] // Master: no next rank

  const nextRankHours = nextRank.minHours
  const currentLevel = levelOfSec(s)
  const ledges: Ledge[] = []
  let prevHours = s / 3600

  // Level squares strictly above position and strictly below the rank mark
  for (let L = currentLevel + 1; L * L < nextRankHours; L++) {
    const h = L * L
    ledges.push({ hours: h - prevHours, level: L, isRank: false })
    prevHours = h
  }

  // The rank mark itself (possibly merged with a level square)
  const rankSqrt = Math.sqrt(nextRankHours)
  const isSquare = Number.isInteger(rankSqrt)
  ledges.push({
    hours: nextRankHours - prevHours,
    level: isSquare ? rankSqrt : null,
    isRank: true
  })

  return ledges
}

// ---------------------------------------------------------------------------
// Growing-square cell order (fog-of-war Mosaic)
// ---------------------------------------------------------------------------

/**
 * Map a linear cell index to (x, y) in the growing-square order.
 * L = floor(sqrt(i)), r = i - L^2.
 * Position is (L, r) when r <= L, else (2L - r, L).
 */
export function squareCell(i: number): { x: number; y: number } {
  const L = Math.floor(Math.sqrt(i))
  const r = i - L * L
  return r <= L ? { x: L, y: r } : { x: 2 * L - r, y: L }
}

/** Number of cells in the complete square for a given level. */
export function levelSquare(level: number): number {
  return level * level
}
