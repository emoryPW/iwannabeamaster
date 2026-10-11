// Level and rank a mastery starts at for a given amount of prior experience (scr/onboarding 2): pure.
import { levelOfSec } from '@core/progress'
import { RANKS, rankIndexForSec } from '@shared/ranks'
import type { Lang } from '@shared/types'

export interface StartLevel {
  level: number
  /** Rank index 0..11. */
  rank: number
  rankName: { en: string; 'zh-CN': string }
}

export function startLevel(priorHours: number): StartLevel {
  const sec = Number.isFinite(priorHours) ? Math.max(0, priorHours) * 3600 : 0
  const rank = rankIndexForSec(sec)
  return { level: levelOfSec(sec), rank, rankName: RANKS[rank].name }
}

export const startRankName = (s: StartLevel, lang: Lang): string => s.rankName[lang]
