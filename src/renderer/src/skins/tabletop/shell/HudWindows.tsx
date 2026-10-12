// The HUD windows and the Today window of the tabletop frame (ids as in the pixel shell): portrait, hero,
// practice, mastery slots with the More popover. Streak, rest tokens and the Steam dot come from the header slots.
// Lives outside `parts/` so it may read the data layer through the shared ui components.
import { useEffect, useId, useLayoutEffect, useRef, useState } from 'react'
import { Chip } from '@renderer/ui/Chip'
import { ProgressBar } from '@renderer/ui/ProgressBar'
import type { HeroView, HudView } from '@shared/questViews'
import { Icon, MasteryPortrait, Panel } from '../../parts'
import {
  MAX_PIPS,
  heroTexts,
  practiceTexts,
  slotTexts,
  todayTexts,
  useHudFmt,
  type DayKey,
  type HudOther
} from './hudText'

/** The portrait cell: a link to the hero mastery, or the silhouette without a link. */
export function HeroPortrait({ hero }: { hero: HeroView | null }): React.JSX.Element {
  const f = useHudFmt()
  if (!hero) {
    return (
      <span className="tt-hud-portrait" data-testid="hud-portrait" data-silhouette="">
        <MasteryPortrait hero={null} size="hud" />
      </span>
    )
  }
  const x = heroTexts(hero, f, MAX_PIPS.full)
  return (
    <a
      className="tt-hud-portrait"
      href={`#/mastery/${hero.masteryId}`}
      data-testid="hud-portrait"
      aria-label={f.t('hud:hero.open', { title: hero.title, level: x.levelSpoken, rank: x.rank })}
    >
      <MasteryPortrait hero={hero} size="hud" />
    </a>
  )
}

export function HeroWindow({
  hero,
  maxPips
}: {
  hero: HeroView | null
  maxPips: number
}): React.JSX.Element {
  const f = useHudFmt()
  if (!hero) {
    const none = f.t('hud:hero.none')
    const hint = f.t('hud:hero.noneHint')
    return (
      <Panel
        as="div"
        level="none"
        win="hud"
        className="tt-hudwin tt-hud-hero"
        testId="hud-hero"
        ariaLabel={`${none}${f.sep.stop}${hint}`}
      >
        <div className="tt-hud-lines" title={hint}>
          <span className="tt-hud-name">{none}</span>
        </div>
      </Panel>
    )
  }
  const x = heroTexts(hero, f, maxPips)
  return (
    <Panel
      as="div"
      level="none"
      win="hud"
      className="tt-hudwin tt-hud-hero"
      testId="hud-hero"
      ariaLabel={x.full}
    >
      <div className="tt-hud-lines" title={x.full}>
        <div className="tt-hud-nm">
          <span className="tt-hud-name" title={hero.title}>
            {hero.title}
          </span>
          <span className="tt-hud-lv tt-figs">{x.levelText}</span>
          <span className="tt-hud-rank">{x.rank}</span>
        </div>
        <div className="tt-hud-pipsrow">
          <span data-testid="hud-xp" className="tt-hud-pips">
            <ProgressBar
              variant="pips"
              segments={x.pips}
              value={hero.level.xpInto}
              max={hero.level.xpSpan}
              label={x.bar}
            />
          </span>
          {x.caption ? <span className="tt-hud-cap">{x.caption}</span> : null}
        </div>
        <p className="tt-hud-small tt-figs">
          <span>{x.line}</span> <span>{x.xp}</span>
        </p>
      </div>
    </Panel>
  )
}

/** Practice Lv and all-time hours. The exact duration is never cut: when it is wider than the line the
 * one-decimal hours figure takes over (the exact text stays in the accessible name and the title). */
export function PracticeWindow({ practice }: { practice: HudView['practice'] }): React.JSX.Element {
  const f = useHudFmt()
  const x = practiceTexts(practice, f)
  const line = useRef<HTMLParagraphElement>(null)
  const exact = useRef<HTMLSpanElement>(null)
  const [fit, setFit] = useState<'exact' | 'compact'>('exact')
  useLayoutEffect(() => {
    const p = line.current
    const e = exact.current
    if (!p || !e) return
    const measure = (): void => setFit(e.offsetWidth > p.clientWidth ? 'compact' : 'exact')
    measure()
    if (typeof ResizeObserver === 'undefined') return
    const ro = new ResizeObserver(measure)
    ro.observe(p)
    return () => ro.disconnect()
  }, [x.time])
  return (
    <Panel
      as="div"
      level="none"
      win="hud"
      className="tt-hudwin tt-hud-practice"
      testId="hud-practice"
      ariaLabel={x.label}
    >
      <div className="tt-hud-lines" title={x.help}>
        <p className="tt-hud-small tt-hud-head">{x.title}</p>
        <p ref={line} className="tt-hud-big tt-figs tt-hud-time" data-fit={fit}>
          <span ref={exact} className="tt-hud-exact">
            {x.time}
          </span>
          <span className="tt-hud-compact" aria-hidden="true">
            {x.compact}
          </span>
        </p>
        <p className="tt-hud-small">
          <span>{x.allTime}</span>
          <span className="tt-hud-rings" aria-hidden="true">
            {Array.from({ length: practice.rings }, (_, i) => (
              <i key={i} />
            ))}
          </span>
        </p>
      </div>
    </Panel>
  )
}

export function MasterySlot({ other }: { other: HudOther }): React.JSX.Element {
  const f = useHudFmt()
  const x = slotTexts(other, f)
  return (
    <Panel
      as="div"
      level="none"
      win="hud"
      className="tt-hudwin tt-hud-slot"
      testId={`hud-slot-${other.id}`}
      ariaLabel={other.title}
    >
      <a
        className="tt-hud-lines"
        href={`#/mastery/${other.id}`}
        data-testid={`hud-mastery-${other.id}`}
        data-archived={other.archived ? '' : undefined}
        aria-label={x.label}
        title={x.label}
      >
        <span className="tt-hud-row">
          <span className="tt-hud-sname">{other.title}</span>
          <span className="tt-hud-lvn tt-figs">{x.lv}</span>
        </span>
        <span className="tt-hud-big tt-figs">
          {x.hours} {x.rank}
        </span>
        <span className="tt-hud-small">{x.goal}</span>
      </a>
    </Panel>
  )
}

/** The `More masteries` chip and its popover: not modal, Esc and outside click close. */
function MorePopover({ others }: { others: readonly HudOther[] }): React.JSX.Element {
  const f = useHudFmt()
  const [open, setOpen] = useState(false)
  const panelId = useId()
  const button = useRef<HTMLButtonElement>(null)
  const root = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent): void => {
      if (e.key !== 'Escape') return
      setOpen(false)
      button.current?.focus()
    }
    const onDown = (e: MouseEvent): void => {
      if (root.current && !root.current.contains(e.target as Node)) setOpen(false)
    }
    document.addEventListener('keydown', onKey)
    document.addEventListener('mousedown', onDown)
    return () => {
      document.removeEventListener('keydown', onKey)
      document.removeEventListener('mousedown', onDown)
    }
  }, [open])
  const label = f.t('hud:others.moreCount', { count: others.length })
  return (
    <div className="tt-hud-more" ref={root}>
      <button
        ref={button}
        type="button"
        className="tt-hud-morebtn"
        data-testid="hud-more"
        aria-expanded={open}
        aria-controls={panelId}
        aria-label={`${f.t('hud:others.more')}${f.sep.colon}${label}`}
        title={f.t('hud:others.more')}
        onClick={() => setOpen((v) => !v)}
      >
        <Icon name="ui.party" size={16} />
        <span className="tt-figs">{`+${String(others.length)}`}</span>
      </button>
      {open ? (
        <div
          id={panelId}
          className="tt-hud-morepanel"
          data-testid="hud-more-panel"
          role="group"
          aria-label={f.t('hud:others.more')}
        >
          {others.map((o) => {
            const x = slotTexts(o, f)
            return (
              <a
                key={o.id}
                href={`#/mastery/${o.id}`}
                className="tt-hud-morerow"
                data-testid={`hud-more-${o.id}`}
                data-archived={o.archived ? '' : undefined}
                aria-label={x.label}
                onClick={() => setOpen(false)}
              >
                <span
                  className="tt-hud-swatch"
                  aria-hidden="true"
                  style={o.color ? ({ '--swatch': o.color } as React.CSSProperties) : undefined}
                />
                <span className="tt-hud-sname">{o.title}</span>
                <span className="tt-hud-lvn tt-figs">{x.lv}</span>
                <span className="tt-hud-rank">{x.rank}</span>
              </a>
            )
          })}
        </div>
      ) : null}
    </div>
  )
}

/** Full: two slots, or slot A and the More chip when there are three or more. Medium: the chip only. */
export function MasterySlots({
  others,
  tier
}: {
  others: readonly HudOther[]
  tier: 'full' | 'medium'
}): React.JSX.Element | null {
  if (others.length === 0) return null
  if (tier === 'medium') return <MorePopover others={others} />
  if (others.length <= 2) {
    return (
      <>
        {others.map((o) => (
          <MasterySlot key={o.id} other={o} />
        ))}
      </>
    )
  }
  return (
    <>
      <MasterySlot other={others[0]} />
      <MorePopover others={others.slice(1)} />
    </>
  )
}

export function HudRow({
  hud,
  tier
}: {
  hud: HudView
  tier: 'full' | 'medium'
}): React.JSX.Element {
  return (
    <>
      <HeroPortrait hero={hud.hero} />
      <HeroWindow hero={hud.hero} maxPips={MAX_PIPS[tier]} />
      <PracticeWindow practice={hud.practice} />
      <MasterySlots others={hud.others} tier={tier} />
    </>
  )
}

/** The Today window: date, daily meter, status. Full layout only (the left column). */
export function TodayWindow({
  today,
  day
}: {
  today: HudView['today']
  day: DayKey
}): React.JSX.Element {
  const f = useHudFmt()
  const x = todayTexts(today, day, f)
  return (
    <Panel
      as="div"
      level="none"
      win="hud"
      className="tt-hudwin tt-hud-today"
      testId="hud-today"
      ariaLabel={x.label}
    >
      <div className="tt-hud-lines" title={x.label}>
        <p className="tt-hud-small tt-hud-row" data-testid="hud-today-header">
          <span>{x.title}</span>
          <span className="tt-figs">{x.date}</span>
        </p>
        <p className="tt-hud-big tt-figs" data-testid="hud-today-amount">
          {x.amount}
        </p>
        <ProgressBar
          variant="blocks"
          size="S"
          segments={10}
          value={Math.min(today.sec, today.targetSec)}
          max={today.targetSec}
          label={f.t('home:home.ring.label', {
            done: f.duration(today.sec),
            target: f.duration(today.targetSec)
          })}
        />
        <p
          className="tt-hud-status"
          data-testid="hud-today-status"
          data-met={today.met ? '' : undefined}
        >
          {today.met ? (
            <Chip tone="lime" shape="check">
              {x.status}
            </Chip>
          ) : (
            <span className="tt-figs">{x.status}</span>
          )}
        </p>
        {x.bonus ? (
          <p className="tt-hud-small" data-testid="hud-today-bonus">
            <span className="tt-figs">{x.bonus}</span>
          </p>
        ) : null}
      </div>
    </Panel>
  )
}
