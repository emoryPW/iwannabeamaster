// The 360 x 200 tabletop celebration stage: inline SVG on a parchment map plus CSS sparks, never a canvas (CEL-04).
// Every animation is finite and sits under `.tt-anim`; Reduce Motion renders the final frame without it.
import { memo } from 'react'
import type { AchievementItemView } from '@shared/questViews'
import { AchievementItem } from '../../parts'
import type { CelebrationArtProps } from '../../types'
import { Sparks } from './Sparks'
import {
  Crown,
  D20,
  Ground,
  Hero,
  K,
  MapBackdrop,
  RoomTile,
  Signpost,
  Stamp,
  Tent,
  Torch,
  Tree,
  WaxSeal
} from './art'

/** Steps of the planted camp: ground, tent, tree, fire, signpost, hero. */
export const CAMP_STEPS = 6

const clamp = (n: number, lo: number, hi: number): number => Math.max(lo, Math.min(hi, n))

/** Flecks by tier: 1 a few sparks, 4 a shower of sparks and parchment scraps. */
export function fleckCounts(tier: number, kind: CelebrationArtProps['kind']): [number, number] {
  const t = clamp(tier, 1, 4)
  if (kind === 'master') return [28, 16]
  return [6 + t * 4, t >= 3 ? (t - 2) * 6 : 0]
}

/** A room tile of 44 units, scaled by `s` and centred on (cx, cy). */
function Room({
  index,
  cx,
  cy,
  s,
  className
}: {
  index: number
  cx: number
  cy: number
  s: number
  className?: string
}): React.JSX.Element {
  return (
    <g transform={`translate(${cx - 22 * s} ${cy - 22 * s}) scale(${s})`} className={className}>
      <RoomTile index={index} />
    </g>
  )
}

/** The d20 at (x, y): it rolls in and settles on the natural 20. */
function Die({ x, y, s = 1 }: { x: number; y: number; s?: number }): React.JSX.Element {
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <g className="tt-roll">
        <D20 />
      </g>
    </g>
  )
}

function RankUp({ p, grand }: { p: CelebrationArtProps; grand: boolean }): React.JSX.Element {
  const rank = clamp(p.rankIndex ?? 0, 0, 11)
  const room = clamp(p.regionIndex ?? rank, 0, 11)
  return (
    <>
      <MapBackdrop />
      <Ground />
      <path
        d="M90 172H262"
        stroke={K.oxblood}
        strokeWidth="3"
        strokeDasharray="2 8"
        strokeLinecap="round"
      />
      {room > 0 && (
        <g opacity=".75">
          <Room index={room - 1} cx={90} cy={98} s={1.4} />
        </g>
      )}
      <Room index={room} cx={262} cy={84} s={1.9} className="tt-tile" />
      <g transform="translate(262 172)">
        <g className="tt-hop">
          <Hero pose={grand ? 'cheer' : 'stand'} />
        </g>
      </g>
      <g transform="translate(320 46)">
        <g className="tt-stamp">
          <WaxSeal text={String(rank + 1)} gold={grand} />
        </g>
      </g>
    </>
  )
}

function LevelUp({ p }: { p: CelebrationArtProps }): React.JSX.Element {
  return (
    <>
      <MapBackdrop />
      <rect
        x="96"
        y="44"
        width="168"
        height="124"
        rx="3"
        fill={K.paper}
        stroke={K.ink}
        strokeWidth="2.5"
      />
      <g className="tt-impress">
        <circle cx="180" cy="106" r="48" fill="none" stroke={K.oxblood} strokeWidth="4" />
        <circle
          cx="180"
          cy="106"
          r="41"
          fill="none"
          stroke={K.oxblood}
          strokeWidth="1.5"
          strokeDasharray="3 4"
        />
        <text
          x="180"
          y="116"
          textAnchor="middle"
          fontSize="28"
          fontWeight="700"
          fill={K.oxblood}
          style={{ fontFamily: 'var(--font-num, serif)' }}
        >
          {`Lv ${p.level ?? 0}`}
        </text>
      </g>
      <g transform="translate(304 70)">
        <g className="tt-press">
          <Stamp />
        </g>
      </g>
    </>
  )
}

function Streak({ p }: { p: CelebrationArtProps }): React.JSX.Element {
  const days = Math.max(0, Math.floor(p.days ?? 0))
  const lit = Math.min(days, 24)
  const gold = p.tier === 4
  const minis = Array.from({ length: lit }, (_, i) => {
    const a = Math.PI * (0.12 + (0.76 * i) / 23)
    return { x: 180 - Math.cos(a) * 158, y: 36 + Math.sin(a) * 18 }
  })
  return (
    <>
      <MapBackdrop />
      <Ground />
      {minis.map((m, i) => (
        <g key={i} transform={`translate(${m.x.toFixed(1)} ${m.y.toFixed(1)}) scale(.38)`}>
          <Torch lit gold={gold} />
        </g>
      ))}
      <circle className="tt-glow" cx="180" cy="86" r="46" fill={K.amber} opacity=".3" />
      <g transform="translate(180 136) scale(1.5)">
        <Torch lit={days > 0} gold={gold} />
      </g>
      <rect
        x="150"
        y="134"
        width="60"
        height="24"
        rx="2"
        fill={K.paper}
        stroke={K.ink}
        strokeWidth="2.5"
      />
      <text
        x="180"
        y="152"
        textAnchor="middle"
        fontSize="17"
        fontWeight="700"
        fill={K.ink}
        style={{ fontFamily: 'var(--font-num, serif)' }}
      >
        {days}
      </text>
    </>
  )
}

function Master(): React.JSX.Element {
  return (
    <>
      <MapBackdrop />
      <Ground />
      <g className="tt-rays" stroke={K.brass} strokeWidth="3" strokeLinecap="round">
        {Array.from({ length: 14 }, (_, i) => {
          const a = (Math.PI * (i + 0.5)) / 14
          return (
            <path
              key={i}
              d={`M${(180 - Math.cos(a) * 52).toFixed(1)} ${(88 - Math.sin(a) * 52).toFixed(1)}L${(180 - Math.cos(a) * 68).toFixed(1)} ${(88 - Math.sin(a) * 68).toFixed(1)}`}
            />
          )
        })}
      </g>
      <path
        d="M20 172H128"
        stroke={K.oxblood}
        strokeWidth="3"
        strokeDasharray="2 8"
        strokeLinecap="round"
      />
      <Room index={11} cx={180} cy={134} s={1.8} />
      <g transform="translate(180 94) scale(1.4)">
        <g className="tt-drop">
          <Crown />
        </g>
      </g>
      <g transform="translate(70 172)">
        <Hero pose="cheer" />
      </g>
      <g transform="translate(312 52)">
        <g className="tt-stamp">
          <WaxSeal text="12" gold />
        </g>
      </g>
    </>
  )
}

/** The camp builds up with the onboarding progress: ground, tent, tree, fire, signpost, hero. */
function Planted({ p }: { p: CelebrationArtProps }): React.JSX.Element {
  const step = clamp(Math.round((p.progress ?? 0) * CAMP_STEPS), 0, CAMP_STEPS)
  return (
    <g data-testid="celebration-camp" data-step={step}>
      <MapBackdrop />
      {step >= 1 && <Ground />}
      {step >= 2 && (
        <g transform="translate(250 168)">
          <Tent />
        </g>
      )}
      {step >= 3 && (
        <g transform="translate(64 168)">
          <Tree />
        </g>
      )}
      {step >= 4 && (
        <g transform="translate(196 168) scale(1.1)">
          <Torch lit gold={false} />
        </g>
      )}
      {step >= 5 && (
        <g transform="translate(316 170)">
          <Signpost />
        </g>
      )}
      {step >= 6 && (
        <g transform="translate(130 168)">
          <Hero />
        </g>
      )}
    </g>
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
  return (
    <>
      <MapBackdrop />
      <Ground />
      {rank !== undefined ? (
        <>
          <Die x={80} y={112} />
          <Room index={clamp(rank, 0, 11)} cx={206} cy={104} s={1.9} className="tt-tile" />
          <g transform="translate(300 62)">
            <g className="tt-stamp">
              <WaxSeal text={String(clamp(rank, 0, 11) + 1)} gold={p.tier === 4} />
            </g>
          </g>
        </>
      ) : (
        <>
          <Die x={62} y={104} />
          <Die x={298} y={110} s={0.8} />
        </>
      )}
    </>
  )
}

function StageImpl(p: CelebrationArtProps): React.JSX.Element {
  const animate = !p.reduceMotion
  const [sparks, scraps] = fleckCounts(p.tier, p.kind)
  const seed = (p.rankIndex ?? 0) * 31 + (p.level ?? 0) + (p.days ?? 0) + p.tier * 5 + 3
  const planted = p.kind === 'planted'
  const plain = p.kind === 'achievement' && p.rankIndex === undefined
  return (
    <div
      className={`tt-cel-stage${animate ? ' tt-anim' : ''}`}
      data-testid="celebration-stage"
      data-kind={p.kind}
      data-tier={p.tier}
      data-motion={animate ? 'on' : 'off'}
      role="img"
      aria-label={p.label}
    >
      <div className="tt-cel-art" aria-hidden="true">
        <svg viewBox="0 0 360 200" preserveAspectRatio="xMidYMid slice" focusable="false">
          {p.kind === 'rankUp' && <RankUp p={p} grand={false} />}
          {p.kind === 'master' && <Master />}
          {p.kind === 'levelUp' && <LevelUp p={p} />}
          {p.kind === 'streak' && <Streak p={p} />}
          {planted && <Planted p={p} />}
          {p.kind === 'achievement' && <Achievement p={p} />}
        </svg>
        {plain && (
          <div className="tt-cel-item">
            <AchievementItem item={itemView(p)} size="detail" />
          </div>
        )}
        {!planted && <Sparks seed={seed} sparks={sparks} scraps={scraps} animate={animate} />}
      </div>
    </div>
  )
}

export const Stage = memo(StageImpl)
