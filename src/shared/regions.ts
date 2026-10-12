// Overworld regions and outfit tables (IMPLEMENTATION R1h, spec D section 3).
// Pure data; same pattern as @shared/ranks.
import type { Bi } from './achievementData'
import { RANKS } from './ranks'
import type { IconName } from './iconNames'

// ---------------------------------------------------------------------------
// Regions (12 entries, one per rank)
// ---------------------------------------------------------------------------

export interface Region {
  index: number
  regionName: Bi
  /** Derived from RANKS. */
  rankName: Bi
  icon: IconName
  /** Terrain of the region tile (DS 6.3): 0 meadow, 1 village sand, 2 stone, 3 lake, 4 sky. */
  biome: 0 | 1 | 2 | 3 | 4
  /** Derived from RANKS. */
  minHours: number
}

type RegionSeed = readonly [en: string, zh: string, biome: Region['biome']]

// DS 6.3 lists the five biomes but not which region uses which; this mapping is the
// lead decision: meadow for the open country, sand for settlements, stone for rock and
// fortresses, lake for the water town, sky for the bridge and the temple.
const SEEDS: readonly RegionSeed[] = [
  ['Campsite', '营地', 0],
  ['Crossroads', '岔路口', 0],
  ['Village', '村庄', 1],
  ['Smithy', '铁匠铺', 1],
  ['Hilltop Town', '山顶小镇', 1],
  ['Mountain Pass', '山口', 2],
  ['Lake Town', '湖城', 3],
  ['Forest Keep', '林中堡', 0],
  ['Castle', '城堡', 2],
  ['Sky Bridge', '天桥', 4],
  ['Star Temple', '星殿', 4],
  ["Master's Tower", '大师塔', 2]
]

export const REGIONS: readonly Region[] = SEEDS.map(([en, zh, biome], index) => ({
  index,
  regionName: { en, 'zh-CN': zh },
  rankName: RANKS[index].name,
  icon: `region.${index}` as IconName,
  biome,
  minHours: RANKS[index].minHours
}))

// ---------------------------------------------------------------------------
// Outfits (four tiers by rank group)
// ---------------------------------------------------------------------------

export interface Outfit {
  tier: 0 | 1 | 2 | 3
  name: Bi
  gear: {
    head: Bi
    body: Bi
    hand: Bi
  }
}

export const OUTFITS: readonly Outfit[] = [
  {
    tier: 0,
    name: { en: 'Cloth', 'zh-CN': '布衣' },
    gear: {
      head: { en: 'Cloth cap', 'zh-CN': '布帽' },
      body: { en: 'Cloth tunic', 'zh-CN': '布衫' },
      hand: { en: 'Walking stick', 'zh-CN': '手杖' }
    }
  },
  {
    tier: 1,
    name: { en: 'Leather and mail', 'zh-CN': '皮甲与锁甲' },
    gear: {
      head: { en: 'Iron cap', 'zh-CN': '铁帽' },
      body: { en: 'Mail shirt', 'zh-CN': '锁子甲' },
      hand: { en: 'Small shield', 'zh-CN': '小盾' }
    }
  },
  {
    tier: 2,
    name: { en: 'Plate', 'zh-CN': '板甲' },
    gear: {
      head: { en: 'Plumed helm', 'zh-CN': '羽盔' },
      body: { en: 'Plate and cape', 'zh-CN': '板甲披风' },
      hand: { en: 'Plate shield', 'zh-CN': '板盾' }
    }
  },
  {
    tier: 3,
    name: { en: 'Gold', 'zh-CN': '金辉' },
    gear: {
      head: { en: 'Gold crown', 'zh-CN': '金冠' },
      body: { en: 'Gold plate', 'zh-CN': '金甲' },
      hand: { en: 'Gold shield', 'zh-CN': '金盾' }
    }
  }
]

// ---------------------------------------------------------------------------
// Outfit functions
// ---------------------------------------------------------------------------

/** Outfit tier for a rank index: floor(rank / 3). */
export function outfitTier(rank: number): 0 | 1 | 2 | 3 {
  return Math.min(3, Math.floor(rank / 3)) as 0 | 1 | 2 | 3
}

/**
 * Next outfit info, or null at the highest tier.
 * Returns the next tier index and the hours threshold.
 */
export function nextOutfit(rank: number): { tier: 1 | 2 | 3; atHours: number } | null {
  const current = outfitTier(rank)
  if (current >= 3) return null
  const nextTier = (current + 1) as 1 | 2 | 3
  const nextRankIdx = nextTier * 3
  return { tier: nextTier, atHours: RANKS[nextRankIdx].minHours }
}

// ---------------------------------------------------------------------------
// Fog and position
// ---------------------------------------------------------------------------

/**
 * Fog percentage for region i given the hero's rank index.
 * 0 for regions at or one ahead of the hero, then 25/50/75 in steps.
 */
export function fogPercent(i: number, rank: number): 0 | 25 | 50 | 75 {
  if (i <= rank + 1) return 0
  return Math.min(75, 25 * Math.ceil((i - rank - 1) / 2)) as 0 | 25 | 50 | 75
}

/** Hero position on the road: rank index plus rank fraction. */
export function heroPosition(rank: number, fraction: number): number {
  return rank + fraction
}
