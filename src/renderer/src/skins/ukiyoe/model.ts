// Ukiyo-e skin model: the small pure derivations the scene parts draw from (no react, no clock, no data layer).
// Every number is the one the views already carry; nothing here invents progress.
import { campfireLogs } from '@core/views/questLists'
import { DEFAULT_COSMETICS, type CosmeticsSelection, type FaceId } from '@shared/cosmetics'
import type { AccessoryId, HairId, SkinId } from '@shared/cosmetics'
import type { RegionView } from '@shared/questViews'

/** Stable small integer from an id (the same mastery always gets the same petals). */
export function seedOf(id: string): number {
  let h = 7
  for (const c of id) h = (h * 31 + c.charCodeAt(0)) >>> 0
  return h % 100000
}

/** mulberry32: a tiny seeded generator, so seeded art is deterministic across renders. */
export function rng(seed: number): () => number {
  let a = seed >>> 0
  return () => {
    a = (a + 0x6d2b79f5) >>> 0
    let t = a
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

// ---------------------------------------------------------------------------
// The route: which of the 12 stations is current
// ---------------------------------------------------------------------------

/** The current station: the region flagged current, else the whole rank the position is in. */
export function currentStation(regions: readonly RegionView[], position: number): number {
  const flagged = regions.find((r) => r.current)
  if (flagged) return flagged.index
  const last = Math.max(0, regions.length - 1)
  return Math.min(last, Math.max(0, Math.floor(Number.isFinite(position) ? position : 0)))
}

export type StationState = 'done' | 'current' | 'next' | 'ahead'

export function stationState(index: number, current: number): StationState {
  if (index === current) return 'current'
  if (index < current) return 'done'
  return index === current + 1 ? 'next' : 'ahead'
}

/** Station tile fog: fogPercent (0, 25, 50, 75) thins an unreached tile. Reached tiles are never faded. */
export function stationOpacity(fogPercent: number, reached: boolean): number {
  if (reached) return 1
  return Math.round((1 - fogPercent / 250) * 100) / 100
}

/** Road y (in a 60 high box) of station i: the route zig-zags. */
export const roadY = (i: number): number => (i % 2 === 1 ? 40 : 24)

/** The marker sits on the road at `position` (rank plus fraction): column centre in percent, y in the 60 box. */
export function markerAt(position: number, count: number): { xPct: number; y: number } {
  const p = Math.min(count - 1, Math.max(0, Number.isFinite(position) ? position : 0))
  const i = Math.floor(p)
  const f = p - i
  const next = Math.min(count - 1, i + 1)
  return {
    xPct: ((p + 0.5) / count) * 100,
    y: roadY(i) + (roadY(next) - roadY(i)) * f
  }
}

// ---------------------------------------------------------------------------
// The lantern string: lit lanterns are the chain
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

// ---------------------------------------------------------------------------
// The day ring (enso)
// ---------------------------------------------------------------------------

/** Share of the daily target done (0..1) and of a bonus lap beyond it (0..1). */
export function ringFractions(sec: number, targetSec: number): { done: number; bonus: number } {
  if (!(targetSec > 0) || !(sec > 0)) return { done: 0, bonus: 0 }
  return {
    done: Math.min(1, sec / targetSec),
    bonus: Math.min(1, Math.max(0, (sec - targetSec) / targetSec))
  }
}

// ---------------------------------------------------------------------------
// The traveller: look and outfit
// ---------------------------------------------------------------------------

export interface TravellerLook {
  skin: string
  hair: string
  face: FaceId
  hairId: HairId
  accessory: AccessoryId
  /** Rank hat (sedge hat) worn; false shows the hair. */
  hat: boolean
}

const SKIN: Readonly<Record<SkinId, string>> = {
  warm: '#EDBE90',
  light: '#F5D5B8',
  deep: '#9A6644'
}
const HAIR: Readonly<Record<HairId, string>> = {
  side: '#2A211C',
  short: '#2A2320',
  curly: '#3C271D',
  tied: '#4A2F20'
}

export function travellerLook(c: CosmeticsSelection | undefined): TravellerLook {
  const look = c ?? DEFAULT_COSMETICS
  return {
    skin: SKIN[look.skin] ?? SKIN.warm,
    hair: HAIR[look.hair] ?? HAIR.side,
    face: look.face,
    hairId: look.hair,
    accessory: look.accessory,
    hat: look.headwear !== 'none'
  }
}

export interface Outfit {
  robe: string
  obi: string
  hat: string
  /** A vermilion band round the hat and a sakura collar. */
  trim: boolean
}

/** Four outfits for the four tiers: plain homespun, the vermilion robe, a trimmed robe, the full gold-and-red. */
export const OUTFITS: readonly Outfit[] = [
  { robe: '#8A7E6E', obi: '#5A4E43', hat: '#C99A3B', trim: false },
  { robe: '#C8432B', obi: '#C99A3B', hat: '#C99A3B', trim: false },
  { robe: '#C8432B', obi: '#ECC766', hat: '#C99A3B', trim: true },
  { robe: '#A83420', obi: '#ECC766', hat: '#ECC766', trim: true }
]

export const outfitOf = (tier: number): Outfit =>
  OUTFITS[Math.min(OUTFITS.length - 1, Math.max(0, Math.floor(tier)))]

// ---------------------------------------------------------------------------
// Stations: themed names live in the skin-ukiyoe namespace (`station.name.<i>`); this is the tile art kind.
// ---------------------------------------------------------------------------

export const STATION_COUNT = 12

/** Tile background by station (palette keys, resolved by the art). */
export const STATION_TONES = [
  'matsu',
  'ochre',
  'sakura',
  'shu',
  'ochre',
  'matsu',
  'prussian',
  'sakura',
  'shu',
  'ochre',
  'matsu',
  'shu'
] as const
export type StationTone = (typeof STATION_TONES)[number]
