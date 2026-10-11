// Achievements page (PLAN 7.4, 8.1; scr/achievements): the inventory wall. The page owns the set, the selection and the
// views it hands to the skin's AchievementWall; `buildAchievementsModel` stays free of React.
import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import type { AchievementItemView, AchievementSetView, BadgesView } from '@shared/questViews'
import type { Lang } from '@shared/types'
import { formatDateNumeric } from '@shared/i18n/format'
import { useCore, useDerived } from '@renderer/data'
import { badgesView } from '@core/views'
import { buildHash, parseHash } from '@renderer/app/router'
import { AchievementWall } from '@renderer/skins'
import { Badges } from './Badges'
import { buildAchievementsModel, type AchievementsModel } from './model'
import { achievementSets, recentItems, type InvItem, type InvSet, type SetId } from './sets'

/** Vite `define` literal: a release build folds the dev trigger below away. */
declare const __RELEASE__: boolean

const WEEK_MS = 7 * 24 * 3600 * 1000

function itemView(i: InvItem, lang: Lang, now: number): AchievementItemView {
  const hiddenNow = i.state === 'hidden'
  return {
    key: i.key,
    name: i.name[lang],
    description: i.description[lang],
    family: i.family,
    n: i.n,
    tier: i.tier,
    glyph: i.glyph,
    state: i.state,
    progress: hiddenNow ? null : i.progress,
    earnedOn:
      i.earned && i.unlockedAt !== null
        ? formatDateNumeric(lang, i.unlockedAt, i.tzOffsetMin)
        : null,
    isNew: i.earned && i.unlockedAt !== null && now - i.unlockedAt <= WEEK_MS,
    sync: i.sync,
    inGameOnly: i.inGameOnly,
    edited: i.edited
  }
}

function setView(s: InvSet, lang: Lang, now: number): AchievementSetView {
  return {
    id: s.id,
    earned: s.earned,
    total: s.total,
    inGameOnly: s.inGameOnly,
    items: s.items.map((i) => itemView(i, lang, now))
  }
}

/** The next item: the closer of the hours and water ladders; if both are done, the flame ladder (in days). */
export function nextOf(sets: readonly InvSet[]): {
  item: InvItem
  remainingSec: number | null
  remainingDays: number | null
} | null {
  const nextIn = (id: SetId): InvItem | undefined =>
    sets.find((s) => s.id === id)?.items.find((i) => i.state === 'next')
  const left = (i: InvItem): number => Math.max(0, i.progress.threshold - i.progress.value)
  const hours = [nextIn('hours'), nextIn('water')].filter((i): i is InvItem => i !== undefined)
  if (hours.length > 0) {
    const best = hours.reduce((a, b) => (left(b) < left(a) ? b : a))
    return { item: best, remainingSec: left(best), remainingDays: null }
  }
  const flame = nextIn('flame')
  return flame ? { item: flame, remainingSec: null, remainingDays: left(flame) } : null
}

function defaultKey(set: InvSet | undefined): string | null {
  if (!set) return null
  const earned = set.items.filter((i) => i.earned && i.unlockedAt !== null)
  const latest = earned.reduce<InvItem | null>(
    (best, i) => (best === null || (i.unlockedAt ?? 0) >= (best.unlockedAt ?? 0) ? i : best),
    null
  )
  return (latest ?? set.items.find((i) => i.state === 'next') ?? set.items[0])?.key ?? null
}

export function AchievementsBody({
  model,
  badges
}: {
  model: AchievementsModel
  badges?: BadgesView
}): React.JSX.Element {
  const { t, i18n } = useTranslation('achievements')
  const lang: Lang = i18n.language === 'zh-CN' ? 'zh-CN' : 'en'
  const sets = achievementSets(model)
  const [activeSet, setActiveSet] = useState<SetId>('hours')
  const [picked, setPicked] = useState<string | null>(null)
  const active = sets.find((s) => s.id === activeSet) ?? sets[0]
  const inActive = active?.items.some((i) => i.key === picked) === true
  const selectedKey = inActive ? picked : defaultKey(active)
  const nextRaw = nextOf(sets)
  const toView = (i: InvItem): AchievementItemView => itemView(i, lang, model.now)

  return (
    <section data-testid="page-achievements" className="space-y-2">
      <h2 className="sr-only">{t('achievements.title')}</h2>
      <div data-slot="achievements-badges">{badges && <Badges view={badges} />}</div>
      <h3 className="sr-only">{t('achievements.inv.tabs.label')}</h3>
      <div data-slot="achievements-wall">
        <AchievementWall
          sets={sets.map((s) => setView(s, lang, model.now))}
          activeSet={activeSet}
          selectedKey={selectedKey}
          onSelect={(key) => {
            const owner = sets.find((s) => s.items.some((i) => i.key === key))
            if (owner) setActiveSet(owner.id)
            setPicked(key)
          }}
          onSetChange={(id) => {
            setActiveSet(id)
            setPicked(null)
          }}
          summary={{ earned: model.earnedCount, total: model.total }}
          next={
            nextRaw
              ? {
                  item: toView(nextRaw.item),
                  remainingSec: nextRaw.remainingSec,
                  remainingDays: nextRaw.remainingDays
                }
              : null
          }
          recent={recentItems(sets, model.now, 2).map(toView)}
          detailFooter={
            <a className="underline" href={buildHash('honest')}>
              {t('achievements.honestLink')}
            </a>
          }
        />
      </div>
    </section>
  )
}

export default function AchievementsPage(): React.JSX.Element {
  const model = useDerived('achievements', ({ state, ctx }) => buildAchievementsModel(state, ctx))
  const badges = useDerived('badges', ({ state, ctx }) => badgesView(state, ctx))
  const core = useCore()
  // Dev and demo only: `celebrate=material:<badge>:<n>` in the hash plays that promotion beat (see devCelebrate.ts).
  useEffect(() => {
    if (__RELEASE__) return undefined
    const spec = parseHash(window.location.hash).query.celebrate
    if (!spec) return undefined
    const id = window.setTimeout(() => {
      void import('./devCelebrate').then((m) => m.fireCelebrate(core, spec))
    }, 600)
    return () => window.clearTimeout(id)
  }, [core])
  return <AchievementsBody model={model} badges={badges} />
}
