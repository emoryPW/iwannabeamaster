// Hero composition: cloak behind the body, then the body, then the outfit layers in stack order.
import { overlay, type Grid } from '../../../_kit/sprite'
import { base } from './base'
import * as outfit0 from './outfit0'
import * as outfit1 from './outfit1'
import * as outfit2 from './outfit2'
import * as outfit3 from './outfit3'
import { highRankOf, withRegalia, type HighRank } from './regalia'
import type { CosmeticsSelection } from '@shared/cosmetics'
import { eyesOf, lookKey, normalizeLook, wearsHead, type EyeFrame } from '../cosmetics'
import { withAccessory } from './accessory'
import { applyFace, OWN } from './face'
import { HUMAN_BODY } from './head'

export type HeroTier = 0 | 1 | 2 | 3
export type HeroLayer = { name: string; grid: Grid }

export const OUTFITS: readonly [
  readonly HeroLayer[],
  readonly HeroLayer[],
  readonly HeroLayer[],
  readonly HeroLayer[]
] = [outfit0.layers, outfit1.layers, outfit2.layers, outfit3.layers]

/** Layers of one outfit by name. */
export function layerOf(tier: HeroTier, name: string): Grid {
  const hit = OUTFITS[tier].find((l) => l.name === name)
  if (!hit) throw new Error(`No layer '${name}' in outfit ${tier}`)
  return hit.grid
}

/**
 * The 48 x 72 figure of an outfit tier. Frame 2 (the raised arm) was cut: the parameter exists,
 * every frame returns the frame-1 figure and the gallery says so. `rank` (the real rank index) is
 * optional: ranks 9 to 11 on the top outfit add their own regalia, anything else is the plain outfit.
 */
export function compose(
  tier: HeroTier,
  frame: 1 | 2 = 1,
  rank?: number | null,
  look?: CosmeticsSelection,
  eyes?: EyeFrame
): Grid {
  void frame
  if (look === undefined) return plain(tier, rank)
  look = normalizeLook(look) // unknown ids fall back before they reach a key or a table
  // the id space is bounded (4 x 4 x 6 x 4 x 3 x 8 x 2 x 2), so the cache cannot grow without limit
  const key = `${tier}|${lookKey(tier === 3 ? (highRankOf(rank) ?? null) : null, look, eyes)}`
  let hit = LOOKS.get(key)
  if (!hit) {
    // a looked figure always has the complete human head under any helm; headwear only layers on top
    const hat = wearsHead(look)
    hit = withAccessory(
      applyFace(
        plain(tier, rank, false, HUMAN_BODY, hat),
        look.face,
        look.hair,
        eyesOf(eyes),
        plain(tier, rank, true, HUMAN_BODY, hat)
      ),
      look.accessory
    )
    LOOKS.set(key, hit)
  }
  return hit
}

/** Layers that draw part of the body's own skin (the fists of the tier 0 shield layer). */
const SKIN_LAYERS: readonly (readonly string[])[] = [['shield'], [], [], []]
/** Mark the skin letters of a layer as body-owned; its other pixels keep their armour letters. */
const skinOnly = (g: Grid): Grid => g.map((r) => r.replace(/[YO]/g, OWN))

const LOOKS = new Map<string, Grid>()

/** Layers of an outfit that sit on the head: taken off by `headwear: none`. */
const HEAD_LAYERS: readonly string[] = ['helm', 'plume', 'halo']

/** The figure of the legacy call: no look, so the plain gold-skin outfit. */
function plain(
  tier: HeroTier,
  rank?: number | null,
  owned = false,
  bare: Grid = base,
  hat = true
): Grid {
  const layers = OUTFITS[tier].filter((l) => hat || !HEAD_LAYERS.includes(l.name))
  const body = owned ? bare.map((r) => r.replace(/[^.]/g, OWN)) : bare
  const cloak = layers.filter((l) => l.name === 'cloak').map((l) => l.grid)
  const rest = layers
    .filter((l) => l.name !== 'cloak')
    .map((l) => (owned && SKIN_LAYERS[tier].includes(l.name) ? skinOnly(l.grid) : l.grid))
  const high = tier === 3 ? highRankOf(rank) : null
  if (high !== null) return withRegalia(overlay(cloak), body, overlay(rest), high, hat)
  return overlay([...cloak, body, ...rest])
}

export type { HighRank }
