// HUD portrait link and the hero window (scr/shell 2.2): name, Lv, rank, XP pips, progress line.
import { ProgressBar } from '@renderer/ui/ProgressBar'
import type { HeroView } from '@shared/questViews'
import { MasteryPortrait, Panel } from '../../parts'
import { heroTexts, useHudFmt } from './hud'

/** The 36 x 36 portrait; a link to the hero mastery, or the silhouette without a link. */
export function HeroPortrait({ hero }: { hero: HeroView | null }): React.JSX.Element {
  const f = useHudFmt()
  if (!hero) {
    return (
      <span className="pq-hud-portrait" data-testid="hud-portrait" data-silhouette="">
        <MasteryPortrait hero={null} size="hud" />
      </span>
    )
  }
  const x = heroTexts(hero, f, 36)
  return (
    <a
      className="pq-hud-portrait"
      href={`#/mastery/${hero.masteryId}`}
      data-testid="hud-portrait"
      aria-label={f.t('hud:hero.open', { title: hero.title, level: x.levelSpoken, rank: x.rank })}
    >
      <MasteryPortrait hero={hero} size="hud" />
    </a>
  )
}

export interface HeroWindowProps {
  hero: HeroView | null
  /** Pips that fit: `MAX_PIPS.full`, `MAX_PIPS.medium`, or 20 at Tight. */
  maxPips: number
  /** Narrow windows hide the rank name (Compact). */
  compact?: boolean
  /** Tight tier flag for narrow HUD layout. */
  tight?: boolean
}

export function HeroWindow({
  hero,
  maxPips,
  compact = false,
  tight = false
}: HeroWindowProps): React.JSX.Element {
  const f = useHudFmt()
  if (!hero) {
    const none = f.t('hud:hero.none')
    const hint = f.t('hud:hero.noneHint')
    return (
      <Panel
        as="div"
        level="none"
        win="hud"
        className="pq-hudwin pq-hud-hero"
        testId="hud-hero"
        ariaLabel={`${none}${f.sep.stop}${hint}`}
      >
        <div className="pq-hud-lines" title={hint}>
          <span className="pq-hud-l14 pq-head">{none}</span>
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
      className="pq-hudwin pq-hud-hero"
      testId="hud-hero"
      ariaLabel={x.full}
    >
      <div
        className="pq-hud-lines"
        title={x.full}
        data-compact={compact ? '' : undefined}
        data-tight={tight ? '' : undefined}
      >
        <div className="pq-hud-l14">
          <span className="pq-hud-name pq-head" title={hero.title}>
            {hero.title}
          </span>
          <span className="pq-hud-lv pq-figs">{x.levelText}</span>
          <span className="pq-hud-rank">{x.rank}</span>
        </div>
        <div className="pq-hud-l6">
          <span data-testid="hud-xp" className="pq-hud-pips">
            <ProgressBar
              variant="pips"
              segments={x.pips}
              value={hero.level.xpInto}
              max={hero.level.xpSpan}
              label={x.bar}
            />
          </span>
          {x.caption ? <span className="pq-hud-cap">{x.caption}</span> : null}
        </div>
        <p className="pq-hud-l10 pq-figs">
          <span>{x.line}</span> <span>{x.xp}</span>
        </p>
      </div>
    </Panel>
  )
}
