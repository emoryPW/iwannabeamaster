// Character sheet window (scr/mastery 1.1): portrait with gear slots, name, rank, level, hours and three bars.
import { useTranslation } from 'react-i18next'
import type { HeroView } from '@shared/questViews'
import type { MasteryView } from '@shared/views'
import { MASTERY_HOURS } from '@shared/constants'
import { OUTFITS } from '@shared/regions'
import { RANKS } from '@shared/ranks'
import { timeEquivalent } from '@core/views/questLists'
import { Icon, MasteryPortrait, Panel } from '@renderer/skins'
import { ProgressBar } from '@renderer/ui/ProgressBar'
import { useFmt, type Fmt } from './format'

type T = (key: string, opts?: Record<string, unknown>) => string
type SlotKey = 'head' | 'body' | 'hand'

function slotLabels(hero: HeroView, lang: Fmt['lang'], t: T): readonly [string, string, string] {
  const now = OUTFITS[hero.outfit.tier]
  const next = hero.outfit.nextTier === null ? null : OUTFITS[hero.outfit.nextTier]
  const label = (slot: SlotKey): string => {
    const base = { slot: t(`sheet.slot.${slot}`), item: now?.gear[slot][lang] ?? '' }
    return next
      ? t('sheet.slotLabel', { ...base, next: next.gear[slot][lang] })
      : t('sheet.slotLast', base)
  }
  return [label('head'), label('body'), label('hand')]
}

interface BarProps {
  id: string
  scale: string
  value: number
  max: number
  detail: string
  fraction: number
  fmt: Fmt
  t: T
}

/** One blocks bar with its label line; the percent is read from exact seconds. */
function SheetBar({
  id,
  scale,
  value,
  max,
  detail,
  fraction,
  fmt,
  t
}: BarProps): React.JSX.Element {
  const pct = fraction > 0 && fraction < 0.0005 ? t('sheet.pctLess') : fmt.pctSpaced(fraction)
  const label = t('sheet.barLabel', { scale, pct, detail })
  return (
    <div className="pq-sheet-bar" data-testid={id} title={label}>
      <div className="pq-sheet-bar-line pq-text">
        <span>{scale}</span>
        <span className="pq-figs">{pct}</span>
      </div>
      <ProgressBar value={value} max={max} label={label} variant="blocks" segments={10} size="S" />
    </div>
  )
}

/** Title-bar toggle that folds the sheet and Skills into one line (G-19). */
function SheetToggle({
  collapsed,
  onToggle,
  t
}: {
  collapsed: boolean
  onToggle: () => void
  t: T
}): React.JSX.Element {
  const label = t(collapsed ? 'sheet.expand' : 'sheet.collapse')
  return (
    <button
      type="button"
      className="pq-sheet-toggle"
      data-testid="sheet-toggle"
      aria-expanded={!collapsed}
      aria-label={label}
      title={label}
      onClick={onToggle}
    >
      <Icon name={collapsed ? 'ui.chevronD' : 'ui.chevronU'} size={8} />
    </button>
  )
}

export function CharacterSheet({
  view,
  hero,
  collapsed = false,
  skillsTotal = 0,
  onToggle
}: {
  view: MasteryView
  hero: HeroView | null
  /** The one-line summary replaces the body; Skills is hidden by the page. */
  collapsed?: boolean
  skillsTotal?: number
  onToggle?: () => void
}): React.JSX.Element {
  const { t: tt } = useTranslation(['mastery', 'common'])
  const t: T = (key, opts) => tt(key, opts as never) as unknown as string
  const fmt = useFmt()
  const lang = fmt.lang
  const level = hero?.level
  const rank = RANKS[view.rank.index]
  const rankName = view.rank.name[lang]
  const hourText = (hours: number): string => `${fmt.number(hours)} ${fmt.units.h}`
  const whole = (sec: number): string => fmt.number(Math.floor(sec / 3600))
  const outfit = hero ? OUTFITS[hero.outfit.tier] : undefined
  const nextOutfit =
    hero && hero.outfit.nextTier !== null ? OUTFITS[hero.outfit.nextTier] : undefined
  // The tail of `sheet.since` after the rank name ("rank, since 250 h"), so the rank keeps its own element.
  const sinceTail =
    rank && rank.minHours > 0
      ? (t('sheet.since', { rank: '\u0000', hours: hourText(rank.minHours) }).split('\u0000')[1] ??
        '')
      : ''
  const days = timeEquivalent(view.rolledSec).days
  const rankSpan = hero?.rankSpanSec ?? 0
  const toggle = onToggle ? (
    <SheetToggle collapsed={collapsed} onToggle={onToggle} t={t} />
  ) : undefined
  if (collapsed) {
    return (
      <Panel
        level="none"
        title={t('sheet.title')}
        actions={toggle}
        testId="mastery-sheet"
        className="pq-mastery-sheet"
      >
        <p className="pq-sheet-summary pq-text pq-figs" data-testid="sheet-summary">
          {t('sheet.folded', {
            name: view.title,
            rank: rankName,
            level: level?.level ?? 0,
            progress: t('header.hours', {
              done: fmt.hoursFixed(view.rolledSec),
              target: fmt.number(MASTERY_HOURS)
            }),
            skills: skillsTotal
          })}
        </p>
      </Panel>
    )
  }
  return (
    <Panel
      level="none"
      title={t('sheet.title')}
      actions={toggle}
      testId="mastery-sheet"
      className="pq-mastery-sheet"
    >
      <div className="pq-sheet-grid">
        <div className="pq-sheet-left">
          <MasteryPortrait
            hero={hero}
            size="sheet"
            showNextOutfit
            labels={{ slots: hero ? slotLabels(hero, lang, t) : ['', '', ''] }}
          />
          {outfit ? (
            <p className="pq-sheet-outfit pq-text">
              <span>{t('sheet.outfit', { name: outfit.name[lang] })}</span>
              <span className="pq-sheet-soft">
                {nextOutfit &&
                hero?.outfit.nextAtHours !== null &&
                hero?.outfit.nextAtHours !== undefined
                  ? t('sheet.outfitNext', {
                      name: nextOutfit.name[lang],
                      hours: hourText(hero.outfit.nextAtHours)
                    })
                  : t('sheet.outfitTop')}
              </span>
            </p>
          ) : null}
          {view.archived ? (
            <p className="pq-sheet-note pq-read">{t('header.archived')}</p>
          ) : (
            <>
              <p className="pq-sheet-eq pq-text pq-figs">
                {t('sheet.equivalent', { count: days })}
              </p>
              {view.why ? (
                <p className="pq-sheet-why pq-read" title={view.why}>
                  {t('sheet.why', { why: view.why })}
                </p>
              ) : null}
            </>
          )}
        </div>
        <div className="pq-sheet-right">
          <h2 className="pq-sheet-name pq-head" data-testid="mastery-title" title={view.title}>
            {view.title}
          </h2>
          <p className="pq-sheet-rank pq-text">
            <span data-testid="mastery-rank" className="pq-sheet-rankname">
              {rankName}
            </span>
            {sinceTail ? <span className="pq-sheet-soft">{sinceTail}</span> : null}
          </p>
          <div className="pq-sheet-lv">
            <span className="pq-display pq-sheet-level" data-testid="sheet-level">
              {tt('common:level.short', { level: level?.level ?? 0 })}
            </span>
            <p className="pq-sheet-hours pq-text pq-figs" data-testid="mastery-hours">
              {t('header.hours', {
                done: fmt.hoursFixed(view.rolledSec),
                target: fmt.number(MASTERY_HOURS)
              })}
            </p>
          </div>
          <p className="pq-sheet-count pq-text pq-sheet-soft">
            <span>{t('sheet.rolled')}</span>{' '}
            <span>{t('sheet.credited', { hours: fmt.hoursFixed(view.creditedSec) })}</span>
          </p>
          {level ? (
            <SheetBar
              id="sheet-bar-level"
              scale={t('sheet.barLevel', { from: level.level, to: level.level + 1 })}
              value={level.intoSec}
              max={level.spanSec}
              detail={`${whole(level.intoSec)} / ${hourText(level.spanHours)}`}
              fraction={level.fraction}
              fmt={fmt}
              t={t}
            />
          ) : null}
          {hero && hero.nextRankName ? (
            <SheetBar
              id="sheet-bar-rank"
              scale={t('sheet.barRank', { rank: hero.nextRankName[lang] })}
              value={hero.rankIntoSec}
              max={rankSpan}
              detail={`${whole(hero.rankIntoSec)} / ${hourText(Math.round(rankSpan / 3600))}`}
              fraction={rankSpan > 0 ? hero.rankIntoSec / rankSpan : 0}
              fmt={fmt}
              t={t}
            />
          ) : null}
          <SheetBar
            id="sheet-bar-master"
            scale={t('sheet.barMaster')}
            value={view.rolledSec}
            max={view.targetSec}
            detail={`${whole(view.rolledSec)} / ${hourText(MASTERY_HOURS)}`}
            fraction={Math.min(1, view.rolledSec / view.targetSec)}
            fmt={fmt}
            t={t}
          />
        </div>
      </div>
    </Panel>
  )
}
