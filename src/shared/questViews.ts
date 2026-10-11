// View-model types for skin parts (Appendix A.2 of IMPLEMENTATION.md).
// Types only, no runtime code, no dependencies outside @shared.

import type { Bi, Glyph, Tier } from './achievementData'
import type { AchievementFamily } from './achievements'
import type { BadgeId, MaterialId } from './materials'

export interface LevelProgress {
  level: number // floor(sqrt(rolled hours)); level L spans 2L + 1 hours
  spanHours: number
  startSec: number
  nextSec: number
  intoSec: number
  spanSec: number
  remainingSec: number
  fraction: number // intoSec / spanSec, exact
  litPips: number // whole hours into the level
  partial: number // 0..1, the share of the next pip
  xpInto: number
  xpSpan: number // whole minutes: 1 XP = 1 minute
}
export interface OutfitView {
  tier: 0 | 1 | 2 | 3
  nextTier: 1 | 2 | 3 | null
  nextAtHours: number | null
}
export interface RegionView {
  index: number
  rankName: Bi
  regionName: Bi
  minHours: number
  reached: boolean
  current: boolean
  fogPercent: 0 | 25 | 50 | 75
}
export interface HeroView {
  masteryId: string
  title: string
  color: string | null
  archived: boolean
  rankIndex: number
  rankName: Bi
  nextRankName: Bi | null
  rankFraction: number
  rankIntoSec: number
  rankSpanSec: number
  remainingToRankSec: number
  level: LevelProgress
  outfit: OutfitView
  position: number // rankIndex + rankFraction
  rolledSec: number
  creditedSec: number
  masteryPct: number
}
export interface NextItemView {
  key: string
  family: AchievementFamily
  name: Bi
  remainingSec: number | null
  remainingDays: number | null
}
export interface HudView {
  hero: HeroView | null
  practice: { level: LevelProgress; allSec: number; rings: number }
  others: ReadonlyArray<{
    id: string
    title: string
    color: string | null
    level: number
    rolledSec: number
    rankName: Bi
    nextRankName: Bi | null
    archived: boolean
    toNextRankSec: number | null
  }>
  today: { sec: number; targetSec: number; met: boolean; bonusSec: number }
  goals: {
    nextLevelSec: number | null
    nextRankSec: number | null
    nextItem: NextItemView | null
  }
  streak: { days: number; best: number }
  tokens: { count: number; cap: number } | null
}
export interface HomeSceneView {
  hero: HeroView
  day: { sec: number; targetSec: number; bonusSec: number; met: boolean }
  streak: { days: number; best: number; flameLevel: 1 | 2 | 3 | 4 }
  tokens: { count: number; cap: number } | null
  regions: readonly RegionView[]
  pace: { nextRank: Bi | null; etaDays: number | null }
  goals: HudView['goals']
  atRisk: boolean
  practicedToday: boolean
}
export interface SkillView {
  id: string
  title: string
  index: number
  color: string | null
  archived: boolean
  level: LevelProgress
  rolledSec: number
  targetMin: number
  toNextSec: number
}
export interface SkillsView {
  rows: readonly SkillView[]
  total: number
  unsortedSec: number
}

export type ItemState = 'earned' | 'next' | 'locked' | 'hidden'
export interface AchievementItemView {
  key: string
  name: string
  description: string
  family: AchievementFamily
  n: number | null
  tier: Tier
  glyph: Glyph
  state: ItemState
  progress: { value: number; threshold: number; ratio: number } | null
  earnedOn: string | null // pre-formatted numeric date
  isNew: boolean // earned within 7 days
  sync: 'waiting' | 'sent' | 'found' | null
  inGameOnly: boolean
  edited: boolean
}
export interface AchievementSetView {
  id: 'hours' | 'water' | 'flame' | 'days'
  earned: number
  total: number
  inGameOnly: number
  items: readonly AchievementItemView[]
}

/** One practice badge: grow-only earn count and the material it has reached (tier -1 = none yet). */
export interface BadgeView {
  id: BadgeId
  count: number
  tier: number
  material: MaterialId | null
  next: number | null
  nextMaterial: MaterialId | null
  remaining: number
  progress: number
  over: boolean
}
export interface BadgesView {
  badges: readonly BadgeView[]
}
