// Celebration plan types (PLAN 8.2): the output of planCelebration, consumed by the Results screen.
import type { Id } from '@shared/types'

export type BeatTier = 1 | 2 | 3 | 4
export type BeatKind =
  | 'achievement'
  | 'rankUp'
  | 'levelUp'
  | 'dailyTarget'
  | 'benchmark'
  | 'node'
  | 'restToken'
  | 'material'
  | 'digest'
export type BeatPresentation = 'toast' | 'banner' | 'ceremony' | 'grand' | 'card' | 'text'
export type BeatCue = 'achievement' | 'rankUp' | 'dailyTarget' | 'benchmark'

export interface Beat {
  id: string
  kind: BeatKind
  tier: BeatTier
  presentation: BeatPresentation
  /** Achievement keys the beat stands for (merged rungs included). */
  keys: string[]
  masteryId: Id | null
  /** RankUp: the new rank index. Material: the material index reached (keys[0] is the badge id). */
  rank: number | null
  /** LevelUp: the level reached. */
  level: number | null
  /** RankUp: the highest level the same change reached in that mastery (absorbed level beat). */
  levelAlso: number | null
  /** Digest: how many beats it replaced. */
  count: number
  /** Start offset in ms: heavy beats (T3/T4) run one at a time, the others start at 0. */
  startMs: number
  durationMs: number
  /** Fade of the static Reduce Motion card, 0 otherwise. */
  fadeMs: number
  particles: number
  /** Luminance flashes per second while the beat plays. */
  flashes: number
  dim: boolean
  gold: boolean
  cue: BeatCue | null
}

/** One level reached by a change (from `levelUpsOf`). */
export interface LevelUp {
  masteryId: Id
  level: number
}

export interface PlanOpts {
  levelUps?: readonly LevelUp[]
}

export interface CelebrationCtx {
  reduceMotion: boolean
  quiet: boolean
  /** T1/T2 beats shown in the last 10 s before this call (counts toward the Digest). */
  recentLight?: number
}

export const MAX_HEAVY = 3
export const DIGEST_AFTER = 3
export const MAX_FLASHES_PER_SEC = 3
export const REDUCED_FADE_MS = 150
