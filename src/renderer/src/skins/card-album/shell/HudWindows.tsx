// The HUD windows and the Today window of the card-album frame (ids as in the pixel shell): portrait, hero,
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
      <span className="ca-hud-portrait" data-testid="hud-portrait" data-silhouette="">
        <MasteryPortrait hero={null} size="hud" />
      </span>
    )
  }
  const x = heroTexts(hero, f, MAX_PIPS.full)
  return (
    <a
      className="ca-hud-portrait"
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
        className="ca-hudwin ca-hud-hero"
        testId="hud-hero"
        ariaLabel={`${none}${f.sep.stop}${hint}`}
      >
        <div className="ca-hud-lines" title={hint}>
          <span className="ca-hud-name">{none}</span>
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
      className="ca-hudwin ca-hud-hero"
      testId="hud-hero"
      ariaLabel={x.full}
    >
      <div className="ca-hud-lines" title={x.full}>
        <div className="ca-hud-nm">
          <span className="ca-hud-name" title={hero.title}>
            {hero.title}
          </span>
          <span className="ca-hud-lv ca-figs">{x.levelText}</span>
          <span className="ca-hud-rank">{x.rank}</span>
        </div>
        <div className="ca-hud-pipsrow">
          <span data-testid="hud-xp" className="ca-hud-pips">
            <ProgressBar
              variant="pips"
              segments={x.pips}
              value={hero.level.xpInto}
              max={hero.level.xpSpan}
              label={x.bar}
            />
          </span>
          {x.caption ? <span className="ca-hud-cap">{x.caption}</span> : null}
        </div>
        <p className="ca-hud-small ca-figs">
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
      className="ca-hudwin ca-hud-practice"
      testId="hud-practice"
      ariaLabel={x.label}
    >
      <div className="ca-hud-lines" title={x.help}>
        <p className="ca-hud-small ca-hud-head">{x.title}</p>
        <p ref={line} className="ca-hud-big ca-figs ca-hud-time" data-fit={fit}>
          <span ref={exact} className="ca-hud-exact">
            {x.time}
          </span>
          <span className="ca-hud-compact" aria-hidden="true">
            {x.compact}
          </span>
        </p>
        <p className="ca-hud-small">
          <span>{x.allTime}</span>
          <span className="ca-hud-rings" aria-hidden="true">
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
      className="ca-hudwin ca-hud-slot"
      testId={`hud-slot-${other.id}`}
      ariaLabel={other.title}
    >
      <a
        className="ca-hud-lines"
        href={`#/mastery/${other.id}`}
        data-testid={`hud-mastery-${other.id}`}
        data-archived={other.archived ? '' : undefined}
        aria-label={x.label}
        title={x.label}
      >
        <span className="ca-hud-row">
          <span className="ca-hud-sname">{other.title}</span>
          <span className="ca-hud-lvn ca-figs">{x.lv}</span>
        </span>
        <span className="ca-hud-big ca-figs">
          {x.hours} {x.rank}
        </span>
        <span className="ca-hud-small">{x.goal}</span>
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
    <div className="ca-hud-more" ref={root}>
      <button
        ref={button}
        type="button"
        className="ca-hud-morebtn"
        data-testid="hud-more"
        aria-expanded={open}
        aria-controls={panelId}
        aria-label={`${f.t('hud:others.more')}${f.sep.colon}${label}`}
        title={f.t('hud:others.more')}
        onClick={() => setOpen((v) => !v)}
      >
        <Icon name="ui.party" size={16} />
        <span className="ca-figs">{`+${String(others.length)}`}</span>
      </button>
      {open ? (
        <div
          id={panelId}
          className="ca-hud-morepanel"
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
                className="ca-hud-morerow"
                data-testid={`hud-more-${o.id}`}
                data-archived={o.archived ? '' : undefined}
                aria-label={x.label}
                onClick={() => setOpen(false)}
              >
                <span
                  className="ca-hud-swatch"
                  aria-hidden="true"
                  style={o.color ? ({ '--swatch': o.color } as React.CSSProperties) : undefined}
                />
                <span className="ca-hud-sname">{o.title}</span>
                <span className="ca-hud-lvn ca-figs">{x.lv}</span>
                <span className="ca-hud-rank">{x.rank}</span>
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
      className="ca-hudwin ca-hud-today"
      testId="hud-today"
      ariaLabel={x.label}
    >
      <div className="ca-hud-lines" title={x.label}>
        <p className="ca-hud-small ca-hud-row" data-testid="hud-today-header">
          <span>{x.title}</span>
          <span className="ca-figs">{x.date}</span>
        </p>
        <p className="ca-hud-big ca-figs" data-testid="hud-today-amount">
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
          className="ca-hud-status"
          data-testid="hud-today-status"
          data-met={today.met ? '' : undefined}
        >
          {today.met ? (
            <Chip tone="lime" shape="check">
              {x.status}
            </Chip>
          ) : (
            <span className="ca-figs">{x.status}</span>
          )}
        </p>
        {x.bonus ? (
          <p className="ca-hud-small" data-testid="hud-today-bonus">
            <span className="ca-figs">{x.bonus}</span>
          </p>
        ) : null}
      </div>
    </Panel>
  )
}
