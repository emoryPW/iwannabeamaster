// The 360 x 200 card-album celebration stage: cards on green felt, HTML and inline SVG plus CSS, never a canvas
// (CEL-04). Rank up: the next rank card flips face-up. Level up: a sticker is slapped on. Master: a full-art gold
// card. Every animation is finite and sits under `.ca-anim`; Reduce Motion renders the final frame without it.
import { memo } from 'react'
import type { AchievementItemView } from '@shared/questViews'
import { AchievementItem } from '../../parts'
import type { CelebrationArtProps } from '../../types'
import { Card, CardBack } from './Card'
import { Flecks } from './Flecks'
import { CAMP_GLYPHS, FlameGlyph, RankGlyph, candyOf } from './glyphs'

/** Steps of the planted camp: six album slots, each filled by a sticker card. */
export const CAMP_STEPS = 6

const clamp = (n: number, lo: number, hi: number): number => Math.max(lo, Math.min(hi, n))

/** Flecks by tier: 1 a few candy pieces, 4 a storm of candy and gold foil. */
export function fleckCounts(tier: number, kind: CelebrationArtProps['kind']): [number, number] {
  const t = clamp(tier, 1, 4)
  if (kind === 'master') return [28, 16]
  return [6 + t * 4, t >= 3 ? (t - 2) * 6 : 0]
}

/** The kinds that end in a holographic burst (a card turning over). */
const HOLO_KINDS: readonly CelebrationArtProps['kind'][] = ['rankUp', 'master', 'achievement']

function RankUp({ p }: { p: CelebrationArtProps }): React.JSX.Element {
  const rank = clamp(p.rankIndex ?? 0, 0, 11)
  const flip = !p.reduceMotion
  return (
    <div className="ca-scene" data-testid="celebration-rank">
      {rank > 0 && (
        <Card
          size="sm"
          candy={candyOf(rank - 1)}
          className="ca-pos-left"
          face={<RankGlyph index={rank - 1} />}
          plate={<span className="ca-card-num">{rank}</span>}
        />
      )}
      <Card
        candy={candyOf(rank)}
        flip={flip}
        className="ca-pos-mid ca-hero"
        testid="celebration-card"
        face={<RankGlyph index={rank} />}
        plate={<span className="ca-card-num">{rank + 1}</span>}
      />
      <CardBack className="ca-pos-right" />
    </div>
  )
}

function LevelUp({ p }: { p: CelebrationArtProps }): React.JSX.Element {
  return (
    <div className="ca-scene" data-testid="celebration-level">
      <div className="ca-page-card" aria-hidden="true">
        <span />
        <span />
        <span />
      </div>
      <div className="ca-impact" />
      <div className="ca-sticker" data-testid="celebration-sticker">
        <span className="ca-sticker-lv">Lv</span> <b className="ca-sticker-n">{p.level ?? 0}</b>
      </div>
    </div>
  )
}

function Streak({ p }: { p: CelebrationArtProps }): React.JSX.Element {
  const days = Math.max(0, Math.floor(p.days ?? 0))
  const lit = Math.min(days, 24)
  return (
    <div className="ca-scene" data-testid="celebration-streak">
      <div className="ca-embers" data-testid="celebration-embers" data-count={lit}>
        {Array.from({ length: lit }, (_, i) => (
          <i key={i} data-candy={candyOf(i)} />
        ))}
      </div>
      <Card
        candy={days > 0 ? 'orange' : 'dim'}
        className="ca-pos-mid ca-hero ca-flame-card"
        testid="celebration-flame"
        face={
          <span className="ca-flame" data-lit={days > 0 ? '' : undefined}>
            <FlameGlyph />
          </span>
        }
        plate={<span className="ca-card-num">{days}</span>}
      />
    </div>
  )
}

function Master({ p }: { p: CelebrationArtProps }): React.JSX.Element {
  const flip = !p.reduceMotion
  return (
    <div className="ca-scene" data-testid="celebration-master">
      <div className="ca-rays" aria-hidden="true" />
      <Card
        size="sm"
        candy={candyOf(9)}
        className="ca-pos-left ca-fan-left"
        face={<RankGlyph index={9} />}
      />
      <Card
        size="sm"
        candy={candyOf(10)}
        className="ca-pos-right ca-fan-right"
        face={<RankGlyph index={10} />}
      />
      <Card
        candy="gold"
        flip={flip}
        className="ca-pos-mid ca-hero ca-full-art"
        testid="celebration-card"
        face={<RankGlyph index={11} />}
        plate={<span className="ca-card-num">12</span>}
      />
      <span className="ca-twinkle ca-twinkle--a" aria-hidden="true" />
      <span className="ca-twinkle ca-twinkle--b" aria-hidden="true" />
      <span className="ca-twinkle ca-twinkle--c" aria-hidden="true" />
    </div>
  )
}

/** The camp builds up with the onboarding progress: six album slots fill with sticker cards. */
function Planted({ p }: { p: CelebrationArtProps }): React.JSX.Element {
  const step = clamp(Math.round((p.progress ?? 0) * CAMP_STEPS), 0, CAMP_STEPS)
  return (
    <div className="ca-scene" data-testid="celebration-camp" data-step={step}>
      <div className="ca-album-page">
        {CAMP_GLYPHS.map((g, i) => (
          <span
            key={i}
            className="ca-slot"
            data-filled={i < step ? '' : undefined}
            data-candy={candyOf(i)}
          >
            {i < step && <RankGlyph index={g} />}
          </span>
        ))}
      </div>
    </div>
  )
}

function itemView(p: CelebrationArtProps): AchievementItemView {
  return {
    key: 'celebration',
    name: p.label,
    description: '',
    family: 'HOURS',
    n: null,
    tier: p.tier,
    glyph: p.glyph ?? 'star',
    state: 'earned',
    progress: null,
    earnedOn: null,
    isNew: false,
    sync: null,
    inGameOnly: false,
    edited: false
  }
}

function Achievement({ p }: { p: CelebrationArtProps }): React.JSX.Element {
  const rank = p.rankIndex
  const flip = !p.reduceMotion
  if (rank !== undefined) {
    const r = clamp(rank, 0, 11)
    return (
      <div className="ca-scene" data-testid="celebration-rank">
        <Card
          candy={candyOf(r)}
          flip={flip}
          className="ca-pos-mid ca-hero"
          testid="celebration-card"
          face={<RankGlyph index={r} />}
          plate={<span className="ca-card-num">{r + 1}</span>}
        />
      </div>
    )
  }
  return (
    <div className="ca-scene">
      <div className="ca-item" data-testid="celebration-item">
        <div className={`ca-item-inner${flip ? ' ca-flip' : ''}`}>
          <div className="ca-item-front">
            <AchievementItem item={itemView(p)} size="detail" />
          </div>
          {flip && <div className="ca-card-back ca-item-back" />}
        </div>
      </div>
    </div>
  )
}

function StageImpl(p: CelebrationArtProps): React.JSX.Element {
  const animate = !p.reduceMotion
  const [candy, gold] = fleckCounts(p.tier, p.kind)
  const seed = (p.rankIndex ?? 0) * 31 + (p.level ?? 0) + (p.days ?? 0) + p.tier * 5 + 3
  const planted = p.kind === 'planted'
  return (
    <div
      className={`ca-cel-stage${animate ? ' ca-anim' : ''}`}
      data-testid="celebration-stage"
      data-kind={p.kind}
      data-tier={p.tier}
      data-motion={animate ? 'on' : 'off'}
      role="img"
      aria-label={p.label}
    >
      <div className="ca-cel-art" aria-hidden="true">
        <div className="ca-felt" />
        {p.kind === 'rankUp' && <RankUp p={p} />}
        {p.kind === 'master' && <Master p={p} />}
        {p.kind === 'levelUp' && <LevelUp p={p} />}
        {p.kind === 'streak' && <Streak p={p} />}
        {planted && <Planted p={p} />}
        {p.kind === 'achievement' && <Achievement p={p} />}
        {animate && HOLO_KINDS.includes(p.kind) && (
          <div className="ca-holo" data-testid="celebration-holo" />
        )}
        {!planted && <Flecks seed={seed} candy={candy} gold={gold} animate={animate} />}
      </div>
    </div>
  )
}

export const Stage = memo(StageImpl)
