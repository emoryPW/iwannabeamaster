// Results, Level window (scr/results 1.1, 2, 7): portrait, Lv, XP pips that fill, caption and the level-up banner.
import { useEffect } from 'react'
import { useTranslation } from 'react-i18next'
import { heroView } from '@core/views/quest'
import { levelProgress, pipLayout } from '@core/progress/levels'
import {
  formatHoursCeil,
  formatHoursFloor,
  formatNumber,
  type DurationUnits
} from '@shared/i18n/format'
import { RANKS } from '@shared/ranks'
import type { ResultsView } from '@shared/views'
import type { Lang } from '@shared/types'
import { useDerived, usePrefs } from '@renderer/data'
import { useReducedMotion } from '@renderer/feel'
import { MasteryPortrait, Panel } from '@renderer/skins'
import { Chip } from '@renderer/ui/Chip'
import { ProgressBar } from '@renderer/ui/ProgressBar'
import { playCue } from '../celebrations/audio'

/** Pips of the Results bar: floor(204 / 5) at Full. */
export const RESULT_PIPS = 40
const MAX_TICKS = 12
const FILL_DELAY_MS = 250
const STEP_MS = 90
const FILL_MAX_MS = 1500

/** How the fill runs: whole pips gained and the per-pip step (at most 1.5 s in total). */
export function fillPlan(
  pips: number,
  fromFraction: number,
  toFraction: number
): { steps: number; stepMs: number } {
  const steps = Math.max(1, Math.ceil(toFraction * pips) - Math.floor(fromFraction * pips))
  return { steps, stepMs: Math.min(STEP_MS, FILL_MAX_MS / steps) }
}

export function LevelWindow({
  view,
  lang,
  units
}: {
  view: ResultsView
  lang: Lang
  units: DurationUnits
}): React.JSX.Element | null {
  const { t } = useTranslation(['results', 'common', 'hud'])
  const [prefs] = usePrefs()
  const system = useReducedMotion(prefs.reduceMotion === 'on')
  const reduceMotion = prefs.reduceMotion === 'off' ? false : system
  const root = view.path.at(-1)
  const rootId = root?.nodeId ?? null
  const hero = useDerived(
    'resultsHero',
    ({ state, ctx }) => (rootId ? heroView(state, ctx, rootId) : null),
    { deps: [rootId] }
  )
  const before = levelProgress(root?.beforeSec ?? 0)
  const after = levelProgress(root?.afterSec ?? 0)
  const leveledUp = after.level > before.level
  const layout = pipLayout(after.level, RESULT_PIPS)
  const plan = fillPlan(layout.pips, leveledUp ? 0 : before.fraction, after.fraction)
  const animate = !reduceMotion && root !== undefined && root.afterSec > root.beforeSec
  const fillMs = plan.steps * plan.stepMs
  const sound = prefs.sound && !prefs.quiet

  // One soft tick per gained pip while the fill runs (at most 12); never under Reduce Motion or Quiet.
  useEffect(() => {
    if (!animate || !sound) return undefined
    const ids: ReturnType<typeof setTimeout>[] = []
    const n = Math.min(MAX_TICKS, plan.steps)
    for (let i = 0; i < n; i++) {
      const at = FILL_DELAY_MS + ((i + 1) * fillMs) / n
      ids.push(setTimeout(() => playCue('tick', true, prefs.volume), at))
    }
    return () => ids.forEach(clearTimeout)
    // The fill is a one-shot per mount.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  if (!root) return null
  const num = (n: number): string => formatNumber(lang, n)
  const unit = t('common:xp.unit')
  const rank = RANKS[view.rank.after]?.name[lang] ?? ''
  const gainedXp = Math.floor((root.afterSec - root.beforeSec) / 60)
  const barLabel = t('results:level.bar', {
    title: root.title,
    level: after.level,
    done: num(after.xpInto),
    total: `${num(after.xpSpan)} ${unit}`
  })
  const style = {
    '--from': `${(leveledUp ? 0 : before.fraction) * 100}%`,
    '--n': plan.steps,
    '--step-ms': `${plan.stepMs}ms`,
    '--fill-ms': `${fillMs}ms`
  } as React.CSSProperties
  return (
    <Panel
      level={3}
      title={t('results:level.heading')}
      testId="results-level"
      win="results-level"
      className="pq-res-level"
    >
      <div
        data-testid="results-level-root"
        data-levelup={leveledUp ? 'true' : undefined}
        className="pq-res-level-body"
      >
        <span className="pq-res-portrait">
          <MasteryPortrait hero={hero} size="token" />
        </span>
        <div className="pq-res-level-main">
          <div className="pq-res-level-top">
            <p className="pq-text pq-res-level-name">
              <span className="pq-res-title" title={root.title}>
                {root.title}
              </span>{' '}
              <span className="pq-res-rank">{rank}</span>
            </p>
            <span className="pq-res-lv">{t('common:level.short', { level: after.level })}</span>
          </div>
          <span
            data-testid="results-level-bar"
            className="pq-res-xp"
            data-anim={animate ? '' : undefined}
            style={style}
          >
            <ProgressBar
              variant="pips"
              segments={layout.pips}
              value={after.xpInto}
              max={after.xpSpan}
              label={barLabel}
            />
          </span>
          {leveledUp ? (
            <p
              data-testid="results-level-banner"
              className="pq-text pq-res-banner"
              data-anim={animate ? '' : undefined}
              style={style}
            >
              <Chip tone="cyan">{t('results:level.new')}</Chip>{' '}
              {after.level - before.level === 1
                ? t('results:level.reached', { level: after.level })
                : t('results:level.reachedMany', { from: before.level, to: after.level })}
            </p>
          ) : (
            <p className="pq-text pq-res-caption">
              {t('results:level.into', {
                done: formatHoursFloor(lang, after.intoSec, units),
                total: formatHoursFloor(lang, after.spanSec, units)
              })}
              {'. '}
              {t('results:level.toGo', {
                left: formatHoursCeil(lang, after.remainingSec, units, 1),
                next: after.level + 1
              })}
            </p>
          )}
          <p className="pq-figs pq-res-xp-caption" title={t('common:xp.hint')}>
            {t('results:level.xp', { done: num(after.xpInto), total: num(after.xpSpan), unit })}{' '}
            <span className="pq-res-gain">
              {t('results:level.gained', { count: num(gainedXp), unit })}
            </span>
          </p>
          {layout.hoursPerPip > 1 ? (
            <p className="pq-text pq-res-pip">
              {t('hud:hero.pip', { count: layout.hoursPerPip, unit: units.h })}
            </p>
          ) : null}
        </div>
      </div>
    </Panel>
  )
}
