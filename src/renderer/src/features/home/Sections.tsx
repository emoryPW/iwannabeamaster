// Home sections: chain panel, daily ring, Continue, mastery cards, next achievements.
import { Play } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { formatHours, formatDuration, formatPercent } from '@shared/i18n'
import type { HomeView, MasteryCardView, NextAchievementView } from '@shared/views'
import { Bonsai, Medal } from '@renderer/visuals'
import { Button, ProgressBar, Ring } from '@renderer/ui'
import { RULES } from '@shared/constants'
import { navigate } from '@renderer/app/router'
import { useDispatch, useReadonly } from '@renderer/data'
import { ChainBadge, TokenPips } from './ChainBadge'
import type { ContinueTarget } from './continueNode'
import { useUnits } from './useUnits'

export function ChainPanel({ header }: { header: HomeView['header'] }): React.JSX.Element {
  const { t } = useTranslation('home')
  const minutes = Math.round(RULES.practiceDaySec / 60)
  return (
    <section
      data-testid="home-chain"
      aria-label={t('home.chain.label')}
      className="flex flex-col gap-2 rounded-xl border border-line bg-paper-raised p-4"
    >
      <ChainBadge header={header} size={56} pips={false} />
      {header.best > header.chain ? (
        <p className="text-sm text-ink-soft">{t('home.chain.best', { count: header.best })}</p>
      ) : null}
      {header.tokens ? (
        <p className="flex items-center gap-2 text-sm text-ink-soft">
          {t('home.tokens.label')} <TokenPips tokens={header.tokens} />
        </p>
      ) : null}
      {header.atRisk ? (
        <p data-testid="at-risk-hint" className="text-ink">
          {t('home.atRisk', { minutes })}
        </p>
      ) : header.practicedToday ? (
        <p className="text-sm text-ink-soft">{t('home.chain.secured')}</p>
      ) : null}
    </section>
  )
}

export function DailyRing({ day }: { day: HomeView['day'] }): React.JSX.Element {
  const { t } = useTranslation('home')
  const { lang, units } = useUnits()
  const done = formatDuration(lang, day.sec / 60, units)
  const target = formatDuration(lang, day.targetSec / 60, units)
  const label = t('home.ring.label', { done, target })
  return (
    <section
      data-testid="home-ring"
      aria-label={t('home.ring.title')}
      className="flex items-center gap-4 rounded-xl border border-line bg-paper-raised p-4"
    >
      <Ring value={day.sec} max={day.targetSec} label={label} size={96}>
        {formatPercent(lang, day.fraction)}
      </Ring>
      <div className="flex flex-col gap-1">
        <p className="font-semibold">{label}</p>
        <p className="text-sm text-ink-soft">
          {day.met
            ? t('home.ring.met')
            : t('home.ring.left', {
                left: formatDuration(lang, Math.max(0, day.targetSec - day.sec) / 60, units)
              })}
        </p>
      </div>
    </section>
  )
}

export function ContinueCard({
  target,
  secondary = false
}: {
  target: ContinueTarget | null
  secondary?: boolean
}): React.JSX.Element {
  const { t } = useTranslation('home')
  const dispatch = useDispatch()
  const readonly = useReadonly()
  return (
    <section
      data-testid="home-continue"
      aria-label={t('home.continue.title')}
      className="flex flex-col gap-2 rounded-xl border border-line bg-paper-raised p-4"
    >
      <h3 className="text-lg font-semibold">{t('home.continue.title')}</h3>
      {target ? (
        <>
          <p className="text-ink-soft" data-testid="continue-path">
            {target.path.join(' › ')}
          </p>
          <div>
            <Button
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
              <Play size={16} aria-hidden="true" />
              {t('home.continue.button')}
            </Button>
          </div>
        </>
      ) : (
        <p className="text-ink-soft">{t('home.continue.none')}</p>
      )}
    </section>
  )
}

function MasteryCard({ m }: { m: MasteryCardView }): React.JSX.Element {
  const { t } = useTranslation('home')
  const { lang, units } = useUnits()
  const done = formatHours(lang, m.rolledSec / 60, units)
  const target = formatHours(lang, m.targetSec / 60, units, 0)
  const text = t('home.masteries.hours', { done, target })
  return (
    <li>
      <button
        type="button"
        data-testid={`mastery-card-${m.id}`}
        aria-label={t('home.masteries.cardLabel', {
          title: m.title,
          rank: m.rank.name[lang],
          hours: text
        })}
        onClick={() => navigate(`mastery/${m.id}`)}
        className="flex w-full items-center gap-3 rounded-xl border border-line bg-paper-raised p-3 text-left hover:bg-paper-sunken"
      >
        <Bonsai seed={m.id} hours={m.rolledSec / 3600} size={72} />
        <span className="flex min-w-0 flex-1 flex-col gap-1">
          <span className="truncate font-semibold">{m.title}</span>
          <span className="text-sm text-ink-soft">{m.rank.name[lang]}</span>
          <ProgressBar
            value={m.rolledSec}
            max={m.targetSec}
            label={text}
            color={m.color ?? 'var(--jade)'}
            height={6}
          />
          <span className="text-sm text-ink-soft">{text}</span>
          <span className="text-xs text-ink-soft">
            {m.rank.nextName === null
              ? t('home.masteries.top')
              : m.nextRankEtaDays === null
                ? t('home.masteries.etaNone')
                : t('home.masteries.eta', { count: Math.max(1, Math.round(m.nextRankEtaDays)) })}
          </span>
        </span>
      </button>
    </li>
  )
}

export function MasteryCards({ items }: { items: MasteryCardView[] }): React.JSX.Element | null {
  const { t } = useTranslation('home')
  if (items.length === 0) return null
  return (
    <section data-testid="home-masteries" className="flex flex-col gap-3">
      <h3 className="text-lg font-semibold">{t('home.masteries.heading')}</h3>
      <ul className="grid gap-3 md:grid-cols-2">
        {items.map((m) => (
          <MasteryCard key={m.id} m={m} />
        ))}
      </ul>
    </section>
  )
}

export function NextAchievements({ items }: { items: NextAchievementView[] }): React.JSX.Element {
  const { t } = useTranslation('home')
  const { lang } = useUnits()
  return (
    <section data-testid="home-achievements" className="flex flex-col gap-3">
      <h3 className="text-lg font-semibold">{t('home.achievements.heading')}</h3>
      {items.length === 0 ? (
        <p className="text-ink-soft">{t('home.achievements.none')}</p>
      ) : (
        <ul className="grid gap-3 md:grid-cols-2">
          {items.map((a) => (
            <li
              key={a.key}
              data-testid={`next-achievement-${a.key}`}
              className="flex items-center gap-3 rounded-xl border border-line bg-paper-raised p-3"
            >
              <Medal tier={a.tier} glyph={a.glyph} locked size={44} />
              <span className="flex min-w-0 flex-1 flex-col gap-1">
                <span className="font-medium">{a.name[lang]}</span>
                <span className="text-sm text-ink-soft">{a.description[lang]}</span>
                <ProgressBar
                  value={a.progress.ratio}
                  max={1}
                  label={t('home.achievements.barLabel', {
                    name: a.name[lang],
                    pct: formatPercent(lang, a.progress.ratio)
                  })}
                  height={5}
                />
              </span>
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}
