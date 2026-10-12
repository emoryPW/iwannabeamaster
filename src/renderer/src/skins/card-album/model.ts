// Card album scene model: the small pure derivations the scene parts draw from (no react, no clock, no data layer).
// Every number is the one the views already carry; nothing here invents progress.
import { campfireLogs } from '@core/views/questLists'
import { DEFAULT_COSMETICS, type CosmeticsSelection, type FaceId } from '@shared/cosmetics'
import type { AccessoryId, HairId, SkinId } from '@shared/cosmetics'
import type { RegionView } from '@shared/questViews'
import { CANDY, CANDY_NAMES, type CandyName } from './scene/palette'

// ---------------------------------------------------------------------------
// The rank cards: which of the 12 is current
// ---------------------------------------------------------------------------

export const CARD_COUNT = 12

/** The current card: the region flagged current, else the whole rank the position is in. */
export function currentCard(regions: readonly RegionView[], position: number): number {
  const flagged = regions.find((r) => r.current)
  if (flagged) return flagged.index
  const last = Math.max(0, regions.length - 1)
  return Math.min(last, Math.max(0, Math.floor(Number.isFinite(position) ? position : 0)))
}

/** collected = earned and face up, current = raised, next = the card to earn, locked = face down. */
export type CardState = 'collected' | 'current' | 'next' | 'locked'

export function cardState(index: number, current: number): CardState {
  if (index === current) return 'current'
  if (index < current) return 'collected'
  return index === current + 1 ? 'next' : 'locked'
}

/** The glyph on each rank card (names of the symbols drawn in scene/Glyph.tsx). */
export const CARD_GLYPHS = [
  'tent',
  'sign',
  'paw',
  'anvil',
  'hero',
  'sun',
  'boat',
  'tree',
  'castle',
  'gem',
  'star',
  'crown'
] as const
export type CardGlyph = (typeof CARD_GLYPHS)[number]

/** Candy colour of a card window (cycles over five). */
export const candyOf = (index: number): CandyName => CANDY_NAMES[((index % 5) + 5) % 5]
export const candyFill = (index: number): string => CANDY[((index % 5) + 5) % 5]

/** Card fill opacity of a locked card by its fog: fogPercent thins an unreached card's face-down pattern only. */
export const tintOf = (fogPercent: number, reached: boolean): number =>
  reached ? 1 : Math.round((1 - fogPercent / 250) * 100) / 100

/** The marker on the horizon bar sits at `position` (rank plus fraction): centre of its card column in percent. */
export function markerPct(position: number, count: number): number {
  const p = Math.min(count - 1, Math.max(0, Number.isFinite(position) ? position : 0))
  return ((p + 0.5) / count) * 100
}

/** Foil frame colour band of a portrait by rank: 0 bronze (ranks 0-2), 1 silver (3-5), 2 gold (6-8), 3 holo (9-11).
 *  A frame colour only; there is no scarcity behind it. */
export const FRAME_BANDS = ['bronze', 'silver', 'gold', 'holo'] as const
export type FrameBand = (typeof FRAME_BANDS)[number]
export function frameBand(rankIndex: number): FrameBand {
  const i = Math.floor(Number.isFinite(rankIndex) ? rankIndex : 0)
  return FRAME_BANDS[Math.min(3, Math.max(0, Math.floor(i / 3)))]
}

// ---------------------------------------------------------------------------
// The campfire logs: the chain
// ---------------------------------------------------------------------------

export type LogState = 'lit' | 'half' | 'ghost'

/** One log per campfire log: lit for the chain, a half-lit one for a partial log, ghosts up to the best. */
export function logRow(days: number, best: number): LogState[] {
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

// ---------------------------------------------------------------------------
// The day ring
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
  /** Rank crown worn; false shows the hair alone. */
  crown: boolean
}

const SKIN: Readonly<Record<SkinId, string>> = {
  warm: '#EBBB93',
  light: '#F6D6BC',
  deep: '#A06A47'
}
const HAIR: Readonly<Record<HairId, string>> = {
  side: '#7D8896',
  short: '#5B3A22',
  curly: '#3C271D',
  tied: '#B5651D'
}

export function adventurerLook(c: CosmeticsSelection | undefined): AdventurerLook {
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
  armor: string
  armorShade: string
  belt: string
  shield: string
  /** A cape behind the figure. */
  cape: string | null
  /** The crest gem on the crown. */
  gem: string
}

/** Four outfits for the four tiers: homespun, steel, steel with a cape, gold plate with a cape. */
export const OUTFITS: readonly Outfit[] = [
  {
    armor: '#C2B79A',
    armorShade: '#8E8368',
    belt: '#5B3A22',
    shield: '#A798CC',
    cape: null,
    gem: '#62B3AE'
  },
  {
    armor: '#A9B3C0',
    armorShade: '#7D8896',
    belt: '#DDBF72',
    shield: '#CF6A58',
    cape: null,
    gem: '#CF6A58'
  },
  {
    armor: '#A9B3C0',
    armorShade: '#7D8896',
    belt: '#DDBF72',
    shield: '#CF6A58',
    cape: '#A798CC',
    gem: '#62B3AE'
  },
  {
    armor: '#E0BE6A',
    armorShade: '#B38C3E',
    belt: '#CF6A58',
    shield: '#62B3AE',
    cape: '#CF6A58',
    gem: '#A798CC'
  }
]

export const outfitOf = (tier: number): Outfit =>
  OUTFITS[Math.min(OUTFITS.length - 1, Math.max(0, Math.floor(tier)))]
