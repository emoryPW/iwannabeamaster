// Achievements page (PLAN 7.4, 8.1): families as sections; ladders fold to earned rungs plus the next one.
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useDerived } from '@renderer/data'
import { buildHash } from '@renderer/app/router'
import { MedalCard } from './Medal'
import { buildAchievementsModel, type AchievementsModel, type LadderModel } from './model'

function Ladder({ ladder }: { ladder: LadderModel }): React.JSX.Element {
  const { t } = useTranslation('achievements')
  const [open, setOpen] = useState(false)
  const shown = open ? ladder.all : [...ladder.earned, ...(ladder.next ? [ladder.next] : [])]
  const id = `ladder-${ladder.family}`
  return (
    <section aria-labelledby={`${id}-h`} data-testid={id} className="space-y-3">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h3 id={`${id}-h`} className="text-lg font-semibold">
          {t(`achievements.family.${ladder.family}`)}
          <span className="ml-2 text-sm font-normal text-ink-soft">
            {t('achievements.count', { earned: ladder.earned.length, total: ladder.all.length })}
          </span>
        </h3>
        <button
          type="button"
          aria-expanded={open}
          aria-controls={`${id}-list`}
          data-testid={`${id}-toggle`}
          className="text-sm underline"
          onClick={() => setOpen((v) => !v)}
        >
          {open
            ? t('achievements.showFewer')
            : t('achievements.showAll', { count: ladder.all.length })}
        </button>
      </div>
      {ladder.earned.length === 0 && !open ? (
        <p className="text-sm text-ink-soft">{t('achievements.noneYet')}</p>
      ) : null}
      <ul id={`${id}-list`} className="grid gap-2 md:grid-cols-2">
        {shown.map((e) => (
          <MedalCard key={e.key} entry={e} />
        ))}
      </ul>
    </section>
  )
}

export function AchievementsBody({ model }: { model: AchievementsModel }): React.JSX.Element {
  const { t } = useTranslation('achievements')
  return (
    <section data-testid="page-achievements" className="space-y-8">
      <header className="space-y-1">
        <h2 className="text-xl font-semibold">{t('achievements.title')}</h2>
        <p className="text-sm text-ink-soft">
          {t('achievements.summary', { earned: model.earnedCount, total: model.total })}
        </p>
        <p className="text-sm">
          <a className="underline" href={buildHash('honest')}>
            {t('achievements.honestLink')}
          </a>
        </p>
      </header>
      {model.ladders.map((l) => (
        <Ladder key={l.family} ladder={l} />
      ))}
      {model.singles.map((s) => (
        <section
          key={s.family}
          aria-labelledby={`single-${s.family}-h`}
          data-testid={`group-${s.family}`}
          className="space-y-3"
        >
          <h3 id={`single-${s.family}-h`} className="text-lg font-semibold">
            {t(`achievements.family.${s.family}`)}
          </h3>
          <ul className="grid gap-2 md:grid-cols-2">
            {s.entries.map((e) => (
              <MedalCard key={e.key} entry={e} />
            ))}
          </ul>
        </section>
      ))}
    </section>
  )
}

export default function AchievementsPage(): React.JSX.Element {
  const model = useDerived('achievements', ({ state, ctx }) => buildAchievementsModel(state, ctx))
  return <AchievementsBody model={model} />
}
