// Results screen (PLAN 8.1, 8.2; scr/results): what the last session or manual entry changed, in seven windows,
// then the beats that played with it.
import { useEffect, useRef } from 'react'
import { useTranslation } from 'react-i18next'
import type { TFunction } from 'i18next'
import { resultsView } from '@core/views'
import { RULES } from '@shared/constants'
import { RANKS } from '@shared/ranks'
import { formatDate, formatDuration, type DurationUnits } from '@shared/i18n/format'
import type { Lang } from '@shared/types'
import type { ResultsView } from '@shared/views'
import { navigate } from '@renderer/app/router'
import { useToday } from '@renderer/data'
import { DayRing, Panel, RestTokens, StreakEmblem } from '@renderer/skins'
import { flameLevel } from '@renderer/visuals/flame'
import { beatText, definitionOf } from '../celebrations/beatText'
import { useResultsSession } from '../celebrations/session'
import { Button } from '@renderer/ui/Button'
import { Chip } from '@renderer/ui/Chip'
import { EmptyState } from '@renderer/ui/EmptyState'
import { ProgressBar } from '@renderer/ui/ProgressBar'
import { LevelWindow } from './LevelWindow'
import { ZoomWindow } from './ZoomWindow'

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
    <p data-testid="results-plan" className="pq-text pq-res-plan">
      {plan.day === today
        ? t('results:plan.today', counts)
        : t('results:plan.other', { ...counts, date: formatDate(lang, dayStartMs(plan.day), 0) })}
    </p>
  )
}

export default function ResultsPage(): React.JSX.Element {
  const { t, i18n } = useTranslation(['results', 'celebrations', 'common', 'home'])
  const lang: Lang = i18n.language === 'zh-CN' ? 'zh-CN' : 'en'
  const session = useResultsSession()
  const today = useToday()
  const root = useRef<HTMLElement>(null)
  const present = session !== null
  // The page appears after Stop without a click: the title takes focus (the button in the empty state).
  useEffect(() => {
    const el = present
      ? root.current?.querySelector<HTMLElement>('h2')
      : root.current?.querySelector<HTMLElement>('button')
    if (!el) return
    if (present) el.tabIndex = -1
    el.focus({ preventScroll: true })
  }, [present])
  if (!session) {
    return (
      <section
        ref={root}
        data-testid="results-screen"
        data-slot="results-page"
        className="pq-res pq-res-empty"
      >
        <EmptyState
          icon="empty.fire"
          title={t('results:empty.title')}
          body={t('results:empty.body')}
          action={
            <Button data-testid="results-back" onClick={() => navigate('home')}>
              {t('results:home')}
            </Button>
          }
        />
      </section>
    )
  }
  const view = resultsView(session.summary)
  const units: DurationUnits = { h: t('common:unit.hours'), min: t('common:unit.minutes') }
  const dur = (sec: number): string => formatDuration(lang, sec / 60, units)
  const otherDay = view.planLine && view.planLine.day !== today ? view.planLine.day : null
  const dayDate = otherDay ? formatDate(lang, dayStartMs(otherDay), 0) : ''
  const dayKnown = view.planLine !== null
  const ringVals = { done: dur(view.day.afterSec), target: dur(view.day.targetSec) }
  const dayRing = !dayKnown
    ? t('results:day.ringNeutral', ringVals)
    : otherDay
      ? t('results:day.ringOther', { ...ringVals, date: dayDate })
      : t('results:day.ring', ringVals)
  const chainText = view.chain.gained
    ? t('results:chain.gained', { before: view.chain.before, after: view.chain.after })
    : t('results:chain.same', { after: view.chain.after })
  const tokens = RULES.restTokens
  return (
    <section
      ref={root}
      data-testid="results-screen"
      data-slot="results-page"
      className="pq-res"
      data-counted={view.counted ? 'true' : 'false'}
    >
      <Panel
        level={2}
        title={t('results:title')}
        testId="results-header"
        win="results-header"
        className="pq-res-head"
      >
        <div className="pq-res-head-row">
          <div className="pq-res-head-text">
            <p data-testid="results-line" className="pq-head">
              {t('results:line', { duration: dur(view.addedSec) })}
            </p>
            <p className="pq-text pq-res-credit">
              {view.counted ? (
                <Chip tone="lime">{t('results:counted')}</Chip>
              ) : (
                <>
                  <Chip tone="silver">{t('results:chip.progress')}</Chip>{' '}
                  {t('results:progressOnly')}
                </>
              )}
            </p>
          </div>
          <span data-testid="results-delta" className="pq-display pq-res-stamp" aria-hidden="true">
            +{dur(view.addedSec)}
          </span>
        </div>
      </Panel>

      <LevelWindow view={view} lang={lang} units={units} />
      <ZoomWindow view={view} lang={lang} />

      <Panel
        level={3}
        title={t('results:path.heading')}
        testId="results-path"
        win="results-path"
        className="pq-res-pathwin"
      >
        <div
          className="pq-res-paths"
          {...(view.path.length > 3
            ? { role: 'region', tabIndex: 0, 'aria-label': t('results:path.heading') }
            : {})}
        >
          {view.path.map((p) => (
            <div key={p.nodeId} data-testid={`results-path-${p.nodeId}`} className="pq-res-path">
              <div className="pq-res-path-row">
                <span className="pq-text pq-res-path-title" title={p.title}>
                  {p.title}
                </span>
                <span className="pq-figs pq-res-path-change">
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
      </Panel>

      <Panel
        level={3}
        title={
          !dayKnown
            ? t('results:day.headingNeutral')
            : otherDay
              ? t('results:day.headingOther', { date: dayDate })
              : t('results:day.heading')
        }
        testId="results-day"
        win="results-day"
        className="pq-res-day"
      >
        <div className="pq-res-day-body">
          <DayRing sec={view.day.afterSec} targetSec={view.day.targetSec} label={dayRing} />
          <div className="pq-res-day-text">
            <p className="pq-figs">{dayRing}</p>
            {view.day.crossed ? <p className="pq-text">{t('results:day.crossed')}</p> : null}
          </div>
        </div>
      </Panel>

      <Panel
        level={3}
        title={t('results:chain.heading')}
        testId="results-chain"
        win="results-chain"
        className="pq-res-chain"
      >
        <div className="pq-res-chain-body">
          <StreakEmblem
            days={view.chain.after}
            best={view.chain.after}
            flameLevel={flameLevel(view.chain.after)}
            size="hud"
            labels={{
              days: chainText,
              best: null,
              flame: t('home:home.chain.flame', { count: view.chain.after })
            }}
          />
          {tokens.enabled && view.chain.tokens > 0 ? (
            <>
              <RestTokens
                count={view.chain.tokens}
                cap={tokens.cap}
                size="hud"
                label={t('home:home.tokens.summary', { count: view.chain.tokens, cap: tokens.cap })}
              />
              <p className="pq-text">{t('results:chain.tokens', { count: view.chain.tokens })}</p>
            </>
          ) : null}
          {view.rank.up ? (
            <p data-testid="results-rank" className="pq-text pq-res-rankline">
              {t('results:rank.up', { rank: RANKS[view.rank.after]?.name[lang] ?? '' })}
            </p>
          ) : null}
        </div>
      </Panel>

      {view.planLine || session.beats.length > 0 ? (
        <Panel level="none" testId="results-notes" win="results-notes" className="pq-res-notes">
          {view.planLine ? <PlanLine plan={view.planLine} today={today} lang={lang} t={t} /> : null}
          {session.beats.length > 0 ? (
            <div data-testid="results-moments" className="pq-res-moments">
              <h3 className="pq-text pq-res-moments-h">{t('results:moments.heading')}</h3>
              <ul className="pq-res-moment-list">
                {session.beats.map((b) => (
                  <li key={b.id} data-testid="results-moment" className="pq-text">
                    {beatText(b, t, lang, today).title}
                    {b.kind === 'digest' && b.keys.length > 0 ? (
                      <ul className="pq-res-digest">
                        {b.keys.map((k) => (
                          <li key={k}>{definitionOf(k)?.name[lang] ?? k}</li>
                        ))}
                      </ul>
                    ) : null}
                  </li>
                ))}
              </ul>
            </div>
          ) : null}
        </Panel>
      ) : null}

      <div className="pq-res-back">
        <Button variant="primary" data-testid="results-back" onClick={() => navigate('home')}>
          {t('results:home')}
        </Button>
      </div>
    </section>
  )
}
