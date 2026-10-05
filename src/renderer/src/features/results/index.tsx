// Results screen (PLAN 8.1, 8.2): what the last session or manual entry changed, then the beats that played with it.
import { useTranslation } from 'react-i18next'
import type { TFunction } from 'i18next'
import { resultsView } from '@core/views'
import { RANKS } from '@shared/ranks'
import { formatDate, formatDuration, type DurationUnits } from '@shared/i18n/format'
import type { Lang } from '@shared/types'
import type { ResultsView } from '@shared/views'
import { navigate } from '@renderer/app/router'
import { useToday } from '@renderer/data'
import { beatText } from '../celebrations/beatText'
import { useResultsSession } from '../celebrations/session'
import { Button } from '@renderer/ui/Button'
import { EmptyState } from '@renderer/ui/EmptyState'
import { ProgressBar } from '@renderer/ui/ProgressBar'
import { Ring } from '@renderer/ui/Ring'

function dayStartMs(day: string): number {
  const [y, m, d] = day.split('-').map(Number)
  return Date.UTC(y ?? 1970, (m ?? 1) - 1, d ?? 1)
}

function PlanLine({
  plan,
  today,
  lang,
  t
}: {
  plan: NonNullable<ResultsView['planLine']>
  today: string
  lang: Lang
  t: TFunction
}): React.JSX.Element {
  const counts = { done: plan.metAfter, total: plan.blocks }
  return (
    <p data-testid="results-plan" className="text-ink">
      {plan.day === today
        ? t('results:plan.today', counts)
        : t('results:plan.other', { ...counts, date: formatDate(lang, dayStartMs(plan.day), 0) })}
    </p>
  )
}

export default function ResultsPage(): React.JSX.Element {
  const { t, i18n } = useTranslation(['results', 'celebrations', 'common'])
  const lang: Lang = i18n.language === 'zh-CN' ? 'zh-CN' : 'en'
  const session = useResultsSession()
  const today = useToday()
  if (!session) {
    return (
      <section data-testid="results-screen" className="mx-auto max-w-xl">
        <EmptyState
          title={t('results:empty.title')}
          body={t('results:empty.body')}
          action={<Button onClick={() => navigate('home')}>{t('results:home')}</Button>}
        />
      </section>
    )
  }
  const view = resultsView(session.summary)
  const units: DurationUnits = { h: t('common:unit.hours'), min: t('common:unit.minutes') }
  const otherDay = view.planLine && view.planLine.day !== today ? view.planLine.day : null
  const dayDate = otherDay ? formatDate(lang, dayStartMs(otherDay), 0) : ''
  const dayKnown = view.planLine !== null
  const ringVals = {
    done: formatDuration(lang, view.day.afterSec / 60, units),
    target: formatDuration(lang, view.day.targetSec / 60, units)
  }
  const dayRing = !dayKnown
    ? t('results:day.ringNeutral', ringVals)
    : otherDay
      ? t('results:day.ringOther', {
          done: formatDuration(lang, view.day.afterSec / 60, units),
          target: formatDuration(lang, view.day.targetSec / 60, units),
          date: dayDate
        })
      : t('results:day.ring', {
          done: formatDuration(lang, view.day.afterSec / 60, units),
          target: formatDuration(lang, view.day.targetSec / 60, units)
        })
  const dur = (sec: number): string => formatDuration(lang, sec / 60, units)
  return (
    <section data-testid="results-screen" className="mx-auto flex max-w-xl flex-col gap-6">
      <header className="flex flex-col gap-1">
        <h2 className="text-xl font-semibold">{t('results:title')}</h2>
        <p data-testid="results-line" className="text-lg">
          {t('results:line', { duration: dur(view.addedSec) })}
        </p>
        <p className="text-sm text-ink-soft">
          {view.counted ? t('results:counted') : t('results:progressOnly')}
        </p>
      </header>

      <div className="flex flex-col gap-3">
        <h3 className="font-medium">{t('results:path.heading')}</h3>
        {view.path.map((p) => (
          <div
            key={p.nodeId}
            data-testid={`results-path-${p.nodeId}`}
            className="flex flex-col gap-1"
          >
            <div className="flex justify-between gap-2 text-sm">
              <span>{p.title}</span>
              <span className="text-ink-soft">
                {t('results:path.change', { before: dur(p.beforeSec), after: dur(p.afterSec) })}
              </span>
            </div>
            <ProgressBar
              value={p.afterSec}
              max={p.targetSec}
              label={t('results:path.bar', {
                title: p.title,
                after: dur(p.afterSec),
                target: dur(p.targetSec)
              })}
            />
          </div>
        ))}
      </div>

      <div className="flex items-center gap-4">
        <Ring value={view.day.afterSec} max={view.day.targetSec} label={dayRing} />
        <div className="flex flex-col gap-1">
          <h3 className="font-medium">
            {!dayKnown
              ? t('results:day.headingNeutral')
              : otherDay
                ? t('results:day.headingOther', { date: dayDate })
                : t('results:day.heading')}
          </h3>
          <p className="text-sm text-ink-soft">{dayRing}</p>
          {view.day.crossed ? <p className="text-sm">{t('results:day.crossed')}</p> : null}
        </div>
      </div>

      <div className="flex flex-col gap-1" data-testid="results-chain">
        <h3 className="font-medium">{t('results:chain.heading')}</h3>
        <p>
          {view.chain.gained
            ? t('results:chain.gained', { before: view.chain.before, after: view.chain.after })
            : t('results:chain.same', { after: view.chain.after })}
        </p>
        {view.chain.tokens > 0 ? (
          <p className="text-sm text-ink-soft">
            {t('results:chain.tokens', { count: view.chain.tokens })}
          </p>
        ) : null}
        {view.rank.up ? (
          <p data-testid="results-rank">
            {t('results:rank.up', { rank: RANKS[view.rank.after]?.name[lang] ?? '' })}
          </p>
        ) : null}
      </div>

      {view.planLine ? <PlanLine plan={view.planLine} today={today} lang={lang} t={t} /> : null}

      {session.beats.length > 0 ? (
        <div className="flex flex-col gap-2" data-testid="results-moments">
          <h3 className="font-medium">{t('results:moments.heading')}</h3>
          <ul className="flex flex-col gap-1">
            {session.beats.map((b) => (
              <li key={b.id} data-testid="results-moment">
                {beatText(b, t, lang, today).title}
              </li>
            ))}
          </ul>
        </div>
      ) : null}

      <div>
        <Button variant="primary" onClick={() => navigate('home')}>
          {t('results:home')}
        </Button>
      </div>
    </section>
  )
}
