// Overworld road geometry and pure helpers (scr/home 1.1, 1.2; IMPLEMENTATION R4c). Sizes are art px.
import { REGIONS } from '@shared/regions'
import { ditherAt } from '../../_kit/dither'
import type { Grid } from '../../_kit/sprite'
import { terrainGrid } from '../sprites/world'

export type RoadDensity = 'full' | 'medium'

/** The rows of the road picture (art px, scr/home 1.1). One geometry at every tier: Medium scrolls (D22). */
export interface RoadLayout {
  width: number
  tile: number
  pitch: number
  /** Centre of tile 0. */
  centre0: number
  /** Edge of the landmark icon. */
  landmark: number
  /** Top of the tiles (below the two sign rows; 0 in the compact variant, which has none). */
  top: number
  /** Top of the road band, relative to the tile top. */
  band: number
  hours: number
  strip: number
  stripH: number
  height: number
  /** Top of the hero token, relative to the tile top. */
  tokenTop: number
}

export const TOKEN = 24
const SIGNS = 18

/** `_density` is kept only for signature stability: one geometry at every tier, the 26 tile variant is gone (D22). */
export function layoutFor(_density: RoadDensity = 'full', compact = false): RoadLayout {
  const tile = 36
  const top = compact ? 0 : SIGNS
  const hours = top + tile + 2
  const stripH = compact ? 1 : 2
  const strip = hours + 10
  return {
    width: 504,
    tile,
    pitch: 42,
    centre0: 21,
    landmark: 32,
    top,
    band: 13,
    hours,
    strip,
    stripH,
    height: strip + stripH,
    tokenTop: 12
  }
}

/** Width of the Medium viewport in art px (scr/home 1.2 body); the road inside scrolls. */
export const MEDIUM_VIEW = 344

/** Left edge and width of the sign chip of tile `i`, clamped to the road so the end chips stay inside. */
export function signBox(i: number, l: RoadLayout = layoutFor()): { left: number; width: number } {
  const width = 2 * l.pitch - 2
  const left = tileCentre(i, l) - l.pitch + 1
  return { left: Math.min(Math.max(0, left), l.width - width), width }
}

/** Centre x of tile `i`. */
export function tileCentre(i: number, l: RoadLayout = layoutFor()): number {
  return l.centre0 + l.pitch * i
}

/** Centre x of the hero token for a (fractional) position: centre0 + pitch * position, rounded. */
export function tokenX(position: number, l: RoadLayout = layoutFor()): number {
  return Math.round(l.centre0 + l.pitch * position)
}

/** Lit width of the true-scale strip for a percentage of the whole road. */
export function stripLit(trueScalePct: number, l: RoadLayout = layoutFor()): number {
  const pct = Math.min(100, Math.max(0, Number.isFinite(trueScalePct) ? trueScalePct : 0))
  return Math.round((l.width * pct) / 100)
}

/** The index of the region the hero is in: the flagged one, else the integer part of the position. */
export function currentIndex(
  regions: readonly { index: number; current: boolean }[],
  position: number
): number {
  const flagged = regions.find((r) => r.current)
  if (flagged) return flagged.index
  return Math.max(0, Math.min(11, Math.floor(Number.isFinite(position) ? position : 0)))
}

const terrainCache = new Map<number, Grid>()
/** Procedural terrain of region `i` (biome of `REGIONS`, seeded by the index). */
export function terrainFor(i: number, size = 36): Grid {
  const key = i * 100 + size
  let g = terrainCache.get(key)
  if (!g) {
    const biome = REGIONS[i]?.biome ?? 0
    g = terrainGrid(biome, i + 1, size, size)
    terrainCache.set(key, g)
  }
  return g
}

const fogCache = new Map<number, Grid>()
/** A Bayer 4 x 4 dither of void (`K`) over a whole tile at 25, 50 or 75 percent; null at 0. */
export function fogGrid(percent: number, size = 36): Grid | null {
  if (!(percent > 0)) return null
  const key = percent * 100 + size
  let g = fogCache.get(key)
  if (!g) {
    const level = percent / 100
    g = Array.from({ length: size }, (_, y) =>
      Array.from({ length: size }, (_, x) => (ditherAt(level, x, y) ? 'K' : '.')).join('')
    )
    fogCache.set(key, g)
  }
  return g
}

/** Texts of the road. `Road` builds them from the home and stats i18n keys; a page may pass its own. */
export interface RoadLabels {
  title: string
  /** `{rank}, {region}, from {hours}` */
  tile: (rank: string, region: string, hours: string) => string
  here: string
  scale: string
  /** Hours with the unit, spoken form for the list and table. */
  hours: (h: number) => string
  /** Hours with the short unit for the labels under the tiles. */
  hoursShort: (h: number) => string
  table: { caption: string; rank: string; region: string; from: string; state: string }
  state: { reached: string; current: string; ahead: string }
}
