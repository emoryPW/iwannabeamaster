// Danqing skin model: the small pure derivations the scene parts draw from (no react, no clock, no data layer).
// Every number is the one the views already carry; nothing here invents progress.
import { campfireLogs } from '@core/views/questLists'
import { DEFAULT_COSMETICS, type CosmeticsSelection, type FaceId } from '@shared/cosmetics'
import type { AccessoryId, HairId, SkinId } from '@shared/cosmetics'
import type { RegionView } from '@shared/questViews'

// ---------------------------------------------------------------------------
// The road: which of the 12 gates is current
// ---------------------------------------------------------------------------

export const GATE_COUNT = 12

/** The current gate: the region flagged current, else the whole rank the position is in. */
export function currentGate(regions: readonly RegionView[], position: number): number {
  const flagged = regions.find((r) => r.current)
  if (flagged) return flagged.index
  const last = Math.max(0, regions.length - 1)
  return Math.min(last, Math.max(0, Math.floor(Number.isFinite(position) ? position : 0)))
}

export type GateState = 'done' | 'current' | 'next' | 'ahead'

export function gateState(index: number, current: number): GateState {
  if (index === current) return 'current'
  if (index < current) return 'done'
  return index === current + 1 ? 'next' : 'ahead'
}

/** Gate fog: fogPercent (0, 25, 50, 75) thins an unreached gate. Reached gates are never faded. */
export function gateOpacity(fogPercent: number, reached: boolean): number {
  if (reached) return 1
  return Math.round((1 - fogPercent / 250) * 100) / 100
}

/** The road picture is 1200 x 176 units; the road climbs the ridge and wobbles a little. */
export const ROAD_W = 1200
export const ROAD_H = 176

/** Road point of gate i of n: x at the column centre, y rises with the rank. */
export function roadPoint(i: number, n: number): { x: number; y: number } {
  const step = ROAD_W / Math.max(1, n)
  return { x: (i + 0.5) * step, y: 124 - i * 2.4 + 5 * Math.sin(i * 1.3) }
}

/** The smooth road path through every gate (cubic segments with level tangents, like a path along a ridge). */
export function roadPath(n: number): string {
  const pts = Array.from({ length: n }, (_, i) => roadPoint(i, n))
  let d = `M${pts[0].x.toFixed(1)} ${pts[0].y.toFixed(1)}`
  for (let i = 1; i < pts.length; i++) {
    const mx = (pts[i - 1].x + pts[i].x) / 2
    d += ` C${mx.toFixed(1)} ${pts[i - 1].y.toFixed(1)} ${mx.toFixed(1)} ${pts[i].y.toFixed(1)} ${pts[i].x.toFixed(1)} ${pts[i].y.toFixed(1)}`
  }
  return d
}

// ---------------------------------------------------------------------------
// The lantern rope: lit lanterns are the chain
// ---------------------------------------------------------------------------

export type LanternState = 'lit' | 'half' | 'ghost'

/** One lantern per campfire log: lit for the chain, a half-lit one for a partial log, ghosts up to the best. */
export function lanternRow(days: number, best: number): LanternState[] {
  const logs = campfireLogs(days, best)
  return [
    ...Array<LanternState>(logs.lit).fill('lit'),
    ...Array<LanternState>(logs.half).fill('half'),
    ...Array<LanternState>(logs.ghost).fill('ghost')
  ]
}

/** Lanterns lit including a half one (the number the caption names). */
export function litCount(days: number, best: number): number {
  const logs = campfireLogs(days, best)
  return logs.lit + logs.half
}

/** Lanterns hang on one rope up to 14, on two ropes beyond. Row sizes in order (the first rope fills first). */
export function ropeRows(n: number): number[] {
  if (n <= 0) return []
  if (n <= 14) return [n]
  const first = Math.ceil(n / 2)
  return [first, n - first]
}

// ---------------------------------------------------------------------------
// The day ring (a lotus of eight petals inside a dotted gilt ring)
// ---------------------------------------------------------------------------

/** Share of the daily target done (0..1) and of a bonus lap beyond it (0..1). */
export function ringFractions(sec: number, targetSec: number): { done: number; bonus: number } {
  if (!(targetSec > 0) || !(sec > 0)) return { done: 0, bonus: 0 }
  return {
    done: Math.min(1, sec / targetSec),
    bonus: Math.min(1, Math.max(0, (sec - targetSec) / targetSec))
  }
}

export const PETALS = 8

/** Light of petal k (0..1): petals light one after the other as the day fills. */
export function petalLight(done: number, k: number): number {
  return Math.min(1, Math.max(0, done * PETALS - k))
}

// ---------------------------------------------------------------------------
// The scholar: look and outfit
// ---------------------------------------------------------------------------

export interface ScholarLook {
  skin: string
  hair: string
  face: FaceId
  hairId: HairId
  accessory: AccessoryId
  /** The rank hair crown (gilt) worn over the topknot; false shows the hair alone. */
  crown: boolean
}

const SKIN: Readonly<Record<SkinId, string>> = {
  warm: '#E2B58C',
  light: '#F0CFAE',
  deep: '#9A6644'
}
const HAIR: Readonly<Record<HairId, string>> = {
  side: '#150E0C',
  short: '#1E1612',
  curly: '#2D1C14',
  tied: '#3A2418'
}

export function scholarLook(c: CosmeticsSelection | undefined): ScholarLook {
  const look = c ?? DEFAULT_COSMETICS
  return {
    skin: SKIN[look.skin] ?? SKIN.warm,
    hair: HAIR[look.hair] ?? HAIR.side,
    face: look.face,
    hairId: look.hair,
    accessory: look.accessory,
    crown: look.headwear !== 'none'
  }
}

export interface Outfit {
  robe: string
  collar: string
  sash: string
  /** Gilt trim on the hem and cuffs. */
  trim: boolean
  /** The crown: 0 plain cloth wrap, 1 gilt pin and bar, 2 gilt crown with a cinnabar bead, 3 crown with wings. */
  crownKind: 0 | 1 | 2 | 3
}

/** Four outfits for the four tiers: homespun hemp, the azurite robe, the trimmed robe, the full cinnabar-and-gilt. */
export const OUTFITS: readonly Outfit[] = [
  { robe: '#8a7f6a', collar: '#c9bfa6', sash: '#6b6155', trim: false, crownKind: 0 },
  { robe: '#28657a', collar: '#e8dcc0', sash: '#a43d34', trim: false, crownKind: 1 },
  { robe: '#2f6f8a', collar: '#e8dcc0', sash: '#af8848', trim: true, crownKind: 2 },
  { robe: '#a43d34', collar: '#f1e4c2', sash: '#c9a24f', trim: true, crownKind: 3 }
]

export const outfitOf = (tier: number): Outfit =>
  OUTFITS[Math.min(OUTFITS.length - 1, Math.max(0, Math.floor(tier)))]
