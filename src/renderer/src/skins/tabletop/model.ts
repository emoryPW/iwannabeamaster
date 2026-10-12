// Tabletop skin model: the small pure derivations the scene parts draw from (no react, no clock, no data layer).
// Every number is the one the views already carry; nothing here invents progress.
import { campfireLogs } from '@core/views/questLists'
import { DEFAULT_COSMETICS, type CosmeticsSelection, type FaceId } from '@shared/cosmetics'
import type { AccessoryId, HairId, SkinId } from '@shared/cosmetics'
import type { RegionView } from '@shared/questViews'

// ---------------------------------------------------------------------------
// The dungeon map: which of the 12 rooms is current
// ---------------------------------------------------------------------------

export const ROOM_COUNT = 12

/** The current room: the region flagged current, else the whole rank the position is in. */
export function currentRoom(regions: readonly RegionView[], position: number): number {
  const flagged = regions.find((r) => r.current)
  if (flagged) return flagged.index
  const last = Math.max(0, regions.length - 1)
  return Math.min(last, Math.max(0, Math.floor(Number.isFinite(position) ? position : 0)))
}

export type RoomState = 'done' | 'current' | 'next' | 'ahead'

export function roomState(index: number, current: number): RoomState {
  if (index === current) return 'current'
  if (index < current) return 'done'
  return index === current + 1 ? 'next' : 'ahead'
}

/** Room tile fog: fogPercent (0, 25, 50, 75) thins an unreached tile. Reached tiles are never faded. */
export function roomOpacity(fogPercent: number, reached: boolean): number {
  if (reached) return 1
  return Math.round((1 - fogPercent / 250) * 100) / 100
}

/** Path y (in a 104 high box) of room i: the corridor zig-zags a little (the odd rooms sit lower). */
export const pathY = (i: number): number => (i % 2 === 1 ? 39 : 31)

/** The token sits on the path at `position` (rank plus fraction): column centre in percent, y in the 104 box. */
export function markerAt(position: number, count: number): { xPct: number; y: number } {
  const p = Math.min(count - 1, Math.max(0, Number.isFinite(position) ? position : 0))
  const i = Math.floor(p)
  const f = p - i
  const next = Math.min(count - 1, i + 1)
  return {
    xPct: ((p + 0.5) / count) * 100,
    y: pathY(i) + (pathY(next) - pathY(i)) * f
  }
}

/** The glyph drawn on each room's tile, in order: camp, torch, door, anvil, lantern, stairs, chest, mask, pickaxe,
 *  crown, star, trophy. */
export const ROOM_GLYPHS = [
  'camp',
  'torch',
  'door',
  'anvil',
  'lantern',
  'stairs',
  'chest',
  'mask',
  'pickaxe',
  'crown',
  'star',
  'trophy'
] as const
export type RoomGlyph = (typeof ROOM_GLYPHS)[number]

// ---------------------------------------------------------------------------
// The woodpile: lit logs are the chain
// ---------------------------------------------------------------------------

export type LogState = 'lit' | 'half' | 'ghost'

/** One log per campfire log: lit for the chain, a half-lit one for a partial log, ghosts up to the best. */
export function logPile(days: number, best: number): LogState[] {
  const logs = campfireLogs(days, best)
  return [
    ...Array<LogState>(logs.lit).fill('lit'),
    ...Array<LogState>(logs.half).fill('half'),
    ...Array<LogState>(logs.ghost).fill('ghost')
  ]
}

/** Logs lit including a half one (the number the caption names). */
export function litCount(days: number, best: number): number {
  const logs = campfireLogs(days, best)
  return logs.lit + logs.half
}

/** Logs still to light to match the best (the "+N" badge on the fire). */
export function logsToGo(days: number, best: number): number {
  return campfireLogs(days, best).ghost
}

/** The pile is stacked in rows of 8, 7, 6, 5 and 4 (30 logs at most): the (x, y) offset of log i from the pile's
 *  bottom-centre, in art units. */
export function pileSlot(i: number, gap = 11): { x: number; y: number } {
  let row = 0
  let left = i
  let width = 8
  while (left >= width && width > 1) {
    left -= width
    width -= 1
    row += 1
  }
  return { x: (left - (width - 1) / 2) * gap, y: -row * gap * 0.88 }
}

// ---------------------------------------------------------------------------
// The day dial (compass)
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
// The adventurer: look and outfit
// ---------------------------------------------------------------------------

export interface AdventurerLook {
  skin: string
  hair: string
  face: FaceId
  hairId: HairId
  accessory: AccessoryId
  /** Rank cap (leather, brass band) worn; false shows the hair. */
  hat: boolean
}

const SKIN: Readonly<Record<SkinId, string>> = {
  warm: '#E0B48A',
  light: '#F0CFAE',
  deep: '#9A6644'
}
const HAIR: Readonly<Record<HairId, string>> = {
  side: '#4A2C18',
  short: '#2E2420',
  curly: '#3C271D',
  tied: '#6B3E1E'
}

export function adventurerLook(c: CosmeticsSelection | undefined): AdventurerLook {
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
  tunic: string
  belt: string
  cap: string
  shield: string
  /** A parchment collar and a feather in the cap. */
  trim: boolean
}

/** Four outfits for the four tiers: homespun, the forest tunic, the trimmed tunic, the full gold-and-oxblood. */
export const OUTFITS: readonly Outfit[] = [
  { tunic: '#8A6A45', belt: '#6B4428', cap: '#5A3C26', shield: '#6B4428', trim: false },
  { tunic: '#2F5D3A', belt: '#C79A3A', cap: '#4A2C18', shield: '#7E1F1F', trim: false },
  { tunic: '#2F5D3A', belt: '#E3BF68', cap: '#3B2616', shield: '#7E1F1F', trim: true },
  { tunic: '#7E1F1F', belt: '#E3BF68', cap: '#3B2616', shield: '#A3242A', trim: true }
]

export const outfitOf = (tier: number): Outfit =>
  OUTFITS[Math.min(OUTFITS.length - 1, Math.max(0, Math.floor(tier)))]
