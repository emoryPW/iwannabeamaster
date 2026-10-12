// Home, lower row (scr/home 1.1): Continue, Your masteries, Next up.
import { useTranslation } from 'react-i18next'
import { levelProgress } from '@core/progress/levels'
import { formatHoursFixed, formatPercentSpaced } from '@shared/i18n/format'
import type { AchievementItemView, HeroView } from '@shared/questViews'
import type { MasteryCardView, NextAchievementView } from '@shared/views'
import { navigate } from '@renderer/app/router'
import { emitIntent, useDispatch, useReadonly } from '@renderer/data'
import { AchievementItem, Icon, MasteryPortrait, Panel } from '@renderer/skins'
import { Button, ProgressBar } from '@renderer/ui'
import type { ContinueTarget } from './continueNode'
import { useUnits } from './useUnits'

export function Continue({
  target,
  secondary,
  empty
}: {
  target: ContinueTarget | null
  secondary: boolean
  empty: boolean
}): React.JSX.Element {
  const { t } = useTranslation(['home', 'masteries'])
  const dispatch = useDispatch()
  const readonly = useReadonly()
  return (
    <Panel
      testId="home-continue"
      title={t('home:home.continue.title')}
      className="pq-home-continue"
    >
      {target ? (
        <div className="pq-home-continue-row">
          <p className="pq-text" data-testid="continue-path" title={target.path.join(' › ')}>
            {target.path.join(' › ')}
          </p>
          <Button
            size="sm"
            variant={secondary ? 'secondary' : 'primary'}
            data-testid="continue-start"
            disabled={readonly}
            onClick={() =>
              void dispatch(
                { t: 'timer.start', nodeId: target.nodeId, mode: 'stopwatch' },
                { noUndo: true }
              )
            }
          >
            <Icon name="ui.play" size={8} />
            {t('home:home.continue.button')}
          </Button>
        </div>
      ) : (
        <div className="pq-home-continue-row">
          <p className="pq-text">{t('home:home.continue.none')}</p>
          {empty ? (
            <Button
              size="sm"
              variant="primary"
              data-testid="home-empty-new"
              disabled={readonly}
              onClick={() => emitIntent('newMastery')}
            >
              {t('masteries:new')}
            </Button>
          ) : null}
        </div>
      )}
    </Panel>
  )
}

function MasteryCard({
  m,
  hero
}: {
  m: MasteryCardView
  hero: HeroView | null
}): React.JSX.Element {
  const { t } = useTranslation(['home', 'common', 'masteries'])
  const { lang, units } = useUnits()
  const lv = levelProgress(m.rolledSec).level
  const done = formatHoursFixed(lang, m.rolledSec, units)
  const target = formatHoursFixed(lang, m.targetSec, units, 0)
  const text = t('home.masteries.hours', { done, target })
  const eta = m.archived
    ? ''
    : m.rank.nextName === null
      ? t('home.masteries.top')
      : m.nextRankEtaDays === null
        ? t('home.masteries.etaNone')
        : t('home.masteries.eta', { count: Math.max(1, Math.round(m.nextRankEtaDays)) })
  return (
    <li>
      <button
        type="button"
        data-testid={`mastery-card-${m.id}`}
        data-archived={m.archived ? '' : undefined}
        aria-label={t('home.masteries.cardLabel', {
          title: m.title,
          rank: m.rank.name[lang],
          hours: text
        })}
        onClick={() => navigate(`mastery/${m.id}`)}
        className="pq-home-card"
      >
        <MasteryPortrait hero={hero} size="hud" />
        <span className="pq-home-card-text">
          <span className="pq-home-card-line">
            <b className="pq-text">{m.title}</b>
            <span className="pq-figs">{t('common:level.short', { level: lv })}</span>
          </span>
          <span className="pq-text">
            {m.archived ? t('masteries:card.archived') : m.rank.name[lang]}
          </span>
          <ProgressBar
            value={m.rolledSec}
            max={m.targetSec}
            label={text}
            color={m.color ?? undefined}
            variant="blocks"
            segments={10}
            size="S"
          />
          <span className="pq-figs">{text}</span>
          {eta ? <span className="pq-text">{eta}</span> : null}
        </span>
      </button>
    </li>
  )
}

export function Masteries({
  items,
  heroes
}: {
  items: MasteryCardView[]
  heroes: Readonly<Record<string, HeroView | null>>
}): React.JSX.Element | null {
  const { t } = useTranslation('home')
  if (items.length === 0) return null
  return (
    <Panel
      testId="home-masteries"
      title={t('home.masteries.heading')}
      className="pq-home-masteries"
    >
      <ul className="pq-home-cards">
        {items.map((m) => (
          <MasteryCard key={m.id} m={m} hero={heroes[m.id] ?? null} />
        ))}
      </ul>
    </Panel>
  )
}

function toItem(a: NextAchievementView, lang: 'en' | 'zh-CN'): AchievementItemView {
  return {
    key: a.key,
    name: a.name[lang],
    description: a.description[lang],
    family: a.family,
    n: null,
    tier: a.tier,
    glyph: a.glyph,
    state: 'locked',
    progress: a.progress,
    earnedOn: null,
    isNew: false,
    sync: null,
    inGameOnly: false,
    edited: false
  }
}

export function NextUp({ items }: { items: NextAchievementView[] }): React.JSX.Element {
  const { t } = useTranslation('home')
  const { lang } = useUnits()
  return (
    <Panel
      testId="home-achievements"
      title={t('home.achievements.heading')}
      className="pq-home-next"
    >
      {items.length === 0 ? (
        <p className="pq-text">{t('home.achievements.none')}</p>
      ) : (
        <ul className="pq-home-items">
          {items.map((a) => (
            <li key={a.key} data-testid={`next-achievement-${a.key}`} className="pq-home-item">
              <AchievementItem item={toItem(a, lang)} size="mini" />
              <span className="pq-home-item-text">
                <b className="pq-text">{a.name[lang]}</b>
                <span className="pq-text">{a.description[lang]}</span>
                <ProgressBar
                  value={a.progress.ratio}
                  max={1}
                  label={t('home.achievements.barLabel', {
                    name: a.name[lang],
                    pct: formatPercentSpaced(lang, a.progress.ratio, 0)
                  })}
                  variant="blocks"
                  segments={10}
                  size="S"
                />
              </span>
            </li>
          ))}
        </ul>
      )}
    </Panel>
  )
}
