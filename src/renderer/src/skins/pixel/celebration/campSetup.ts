// Camp setup frames (scr/onboarding 2): a pure function of the step (0 to 18) and the seed.
// The Stage turns a frame into SVG sprites; nothing here draws or reads a clock.
import { ditherAt } from '../../_kit/dither'
import type { Grid } from '../../_kit/sprite'
import { starPixels, type Star } from '../sprites/world/backdrop'

export const STAGE_W = 210
export const STAGE_H = 100
export const GROUND_Y = 78
export const CAMP_STEPS = 18

/** Tent footprint on the stage. */
export const TENT_W = 44
export const TENT_H = 28
export const TENT_X = 140
export const TENT_Y = GROUND_Y + 2 - TENT_H
/** Flame position (22 x 30) and log box (38 x 24) around the fire pit. */
export const FIRE_X = 94
export const FIRE_Y = GROUND_Y - 30
export const LOGS_X = 86
export const LOGS_Y = GROUND_Y - 16
/** Hero walks in from the left edge: x at steps 15, 16, 17, 18 (always fully on stage). */
export const HERO_WALK_X: readonly number[] = [0, 8, 16, 30]

export interface CampFrame {
  step: number
  /** Sky and ground dither density: 0, .25, .5, .75 or 1. */
  level: number
  stars: readonly Star[]
  /** Tent quarters risen, 0 to 4. */
  tent: number
  /** Logs placed, 0 to 7. */
  logs: number
  /** Flame frame 1 to 3, 0 while unlit. */
  flame: 0 | 1 | 2 | 3
  /** Hero x, or null while off stage. */
  heroX: number | null
  full: boolean
}

const clamp = (v: number, lo: number, hi: number): number => Math.max(lo, Math.min(hi, v))

/** Frame description for `step` 0 to 18 (clamped). Step 0 is empty sky, 18 the full camp. */
export function campSetupFrame(step: number, seed: number): CampFrame {
  const s = clamp(Math.floor(Number.isFinite(step) ? step : 0), 0, CAMP_STEPS)
  const level = s >= 4 ? 1 : [0, 0.25, 0.5, 0.75][s]
  const walk = s >= 15 ? HERO_WALK_X[s - 15] : null
  return {
    step: s,
    level,
    stars: level > 0 ? starPixels(seed, STAGE_W, GROUND_Y - 44, 12) : [],
    tent: clamp(s - 3, 0, 4),
    logs: s < 8 ? 0 : Math.min(7, (s - 7) * 2),
    flame: s >= 12 ? (Math.min(3, s - 11) as 1 | 2 | 3) : 0,
    heroX: walk,
    full: s >= CAMP_STEPS
  }
}

/** The sky colour letter of row `y`: three bands (navy, blue, sky) down to the ground. */
export function bandLetter(y: number): 'N' | 'B' | 'U' | 'G' {
  if (y < 34) return 'N'
  if (y < 58) return 'B'
  return y < GROUND_Y ? 'U' : 'G'
}

/** Sky and ground at a dither density over void: level 0 is empty, level 1 solid. */
export function campBackdrop(level: number): Grid {
  const rows: string[] = []
  for (let y = 0; y < STAGE_H; y++) {
    let row = ''
    for (let x = 0; x < STAGE_W; x++) {
      const c = bandLetter(y)
      const ground = c === 'G' ? (y === GROUND_Y ? 'E' : 'G') : c
      row += level >= 1 || (level > 0 && ditherAt(level, x, y)) ? ground : 'K'
    }
    rows.push(row)
  }
  return rows
}

/** A tent `w` x `h` with only the bottom `quarters` / 4 of its rows drawn. */
export function tentGrid(quarters: number): Grid {
  const shown = Math.ceil((TENT_H * clamp(quarters, 0, 4)) / 4)
  const rows: string[] = []
  for (let y = 0; y < TENT_H; y++) {
    if (y < TENT_H - shown) {
      rows.push('.'.repeat(TENT_W))
      continue
    }
    const half = Math.round(((y + 1) / TENT_H) * (TENT_W / 2))
    const mid = TENT_W / 2
    let row = ''
    for (let x = 0; x < TENT_W; x++) {
      const d = Math.abs(x + 0.5 - mid)
      if (d > half) row += '.'
      else if (d > half - 2) row += 'K'
      else if (y > TENT_H - 12 && d < 4) row += 'K'
      else row += (x >> 2) % 2 === 0 ? 'O' : 'R'
    }
    rows.push(row)
  }
  return rows
}

/** A band seam: 4 art px rows of a 1 px checker between two letters. */
export function seamGrid(w: number, a: string, b: string): Grid {
  return Array.from({ length: 4 }, (_, r) =>
    Array.from({ length: w }, (_, x) => ((x + r) % 2 === 0 ? a : b)).join('')
  )
}

/** The stars as one sprite grid `w` x `h` (transparent elsewhere). */
export function starGrid(stars: readonly Star[], w: number, h: number): Grid {
  const rows = Array.from({ length: h }, () => Array.from({ length: w }, () => '.'))
  for (const s of stars) if (s.y < h && s.x < w) rows[s.y][s.x] = s.c
  return rows.map((r) => r.join(''))
}

/** Scale a grid by an integer factor. */
export function scaleGrid(g: Grid, k: number): Grid {
  const out: string[] = []
  for (const row of g) {
    const wide = [...row].map((c) => c.repeat(k)).join('')
    for (let i = 0; i < k; i++) out.push(wide)
  }
  return out
}
