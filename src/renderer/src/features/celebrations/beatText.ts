// Beat copy: one place that turns a Beat into its localized title and detail (toast, banner, ceremony, Results list).
import type { TFunction } from 'i18next'
import type { Beat } from '@core/celebration'
import { getDefinitions, type AchievementDef } from '@shared/achievements'
import { MATERIAL_IDS } from '@shared/materials'
import { RANKS } from '@shared/ranks'
import { formatDate, formatHours, formatNumber } from '@shared/i18n/format'
import type { Lang } from '@shared/types'

let defCache: Map<string, AchievementDef> | null = null
export function definitionOf(key: string | undefined): AchievementDef | undefined {
  defCache ??= new Map(getDefinitions().map((d) => [d.key, d]))
  return key === undefined ? undefined : defCache.get(key)
}

export interface BeatText {
  title: string
  detail: string | null
}

/** `today` (the app's practice day) lets the daily-target beat tell an entry for another day apart. */
export function beatText(beat: Beat, t: TFunction, lang: Lang, today?: string): BeatText {
  switch (beat.kind) {
    case 'achievement': {
      const def = definitionOf(beat.keys[0])
      return {
        title: t('celebrations:achievement.title', { name: def?.name[lang] ?? beat.keys[0] ?? '' }),
        detail: def?.description[lang] ?? null
      }
    }
    case 'rankUp': {
      const rank = RANKS[beat.rank ?? 0]
      const units = { h: t('common:unit.hours'), min: t('common:unit.minutes') }
      return {
        title: t('celebrations:rankUp.title', {
          rank: rank?.name[lang] ?? '',
          hours: formatHours(lang, (rank?.minHours ?? 0) * 60, units, 0)
        }),
        detail: null
      }
    }
    case 'levelUp':
      // Interim text until R7g.
      return {
        title: t('celebrations:level.title', {
          level: beat.level ?? 0,
          defaultValue: `Level ${beat.level ?? 0}`
        }),
        detail: null
      }
    case 'dailyTarget': {
      const day = beat.id.startsWith('dailyTarget:') ? beat.id.slice('dailyTarget:'.length) : null
      if (day && today && day !== today) {
        const [y, m, d] = day.split('-').map(Number)
        const date = formatDate(lang, Date.UTC(y ?? 1970, (m ?? 1) - 1, d ?? 1), 0)
        return { title: t('celebrations:dailyTarget.titleOther', { date }), detail: null }
      }
      return { title: t('celebrations:dailyTarget.title'), detail: null }
    }
    case 'benchmark':
      return { title: t('celebrations:benchmark.title'), detail: null }
    case 'node':
      return { title: t('celebrations:node.title'), detail: null }
    case 'material': {
      const badge = beat.keys[0] ?? ''
      const material = MATERIAL_IDS[beat.rank ?? 0] ?? MATERIAL_IDS[0]
      return {
        title: t('celebrations:material.title', {
          badge: t(`materials:badge.${badge}.name`),
          material: t(`materials:material.${material}`)
        }),
        detail: t(`materials:badge.${badge}.rule`)
      }
    }
    case 'restToken':
      return {
        title: t(
          beat.id.startsWith('restToken:used')
            ? 'celebrations:restToken.used'
            : 'celebrations:restToken.earned'
        ),
        detail: null
      }
    case 'digest':
      return {
        title: t('celebrations:digest.title', {
          count: beat.count,
          formattedCount: formatNumber(lang, beat.count)
        }),
        detail: null
      }
  }
}
