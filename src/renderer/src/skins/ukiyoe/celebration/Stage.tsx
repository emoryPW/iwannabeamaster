// The 360 x 200 ukiyo-e celebration stage: inline SVG scenery plus CSS petals, never a canvas (CEL-04).
// Every animation is finite and sits under `.uk-anim`; Reduce Motion renders the final frame without it.
import { memo } from 'react'
import type { AchievementItemView } from '@shared/questViews'
import { AchievementItem } from '../../parts'
import type { CelebrationArtProps } from '../../types'
import { Petals } from './Petals'
import {
  Fuji,
  K,
  Lantern,
  Pine,
  Road,
  Signpost,
  SkyDefs,
  StationSeal,
  StationTile,
  Teahouse,
  Traveller
} from './art'

/** Steps of the planted camp: ground, teahouse, pine, lantern, signpost, traveller. */
export const CAMP_STEPS = 6

const clamp = (n: number, lo: number, hi: number): number => Math.max(lo, Math.min(hi, n))

/** Flecks by tier: 1 a few petals, 4 a storm of petals and gold leaf. */
export function fleckCounts(tier: number, kind: CelebrationArtProps['kind']): [number, number] {
  const t = clamp(tier, 1, 4)
  if (kind === 'master') return [28, 16]
  return [6 + t * 4, t >= 3 ? (t - 2) * 6 : 0]
}

function Sky({ dawn = false }: { dawn?: boolean }): React.JSX.Element {
  return (
    <>
      <rect width="360" height="200" fill={dawn ? 'url(#ukc-dawn)' : 'url(#ukc-sky)'} />
      <ellipse cx="90" cy="118" rx="120" ry="9" fill={K.window} opacity=".55" />
      <ellipse cx="290" cy="104" rx="100" ry="7" fill={K.window} opacity=".5" />
    </>
  )
}

function RankUp({ p, grand }: { p: CelebrationArtProps; grand: boolean }): React.JSX.Element {
  const rank = clamp(p.rankIndex ?? 0, 0, 11)
  const station = clamp(p.regionIndex ?? rank, 0, 11)
  return (
    <>
      <Sky />
      <circle cx="60" cy="48" r="20" fill={K.ochre} stroke={K.ink} strokeWidth="2.5" />
      <g transform="translate(140 168)">
        <Fuji />
      </g>
      <Road />
      <g transform="translate(236 168) translate(0 -72) scale(1.7)" className="uk-tile">
        <StationTile index={station} />
      </g>
      <path d="M262 150v18" stroke={K.ink} strokeWidth="3" />
      <g transform="translate(150 150)">
        <g className="uk-walk">
          <Traveller pose={grand ? 'cheer' : 'stand'} />
        </g>
      </g>
      <g transform="translate(312 70)">
        <g className="uk-stamp">
          <StationSeal text={String(rank + 1)} gold={grand} />
        </g>
      </g>
    </>
  )
}

function LevelUp({ p }: { p: CelebrationArtProps }): React.JSX.Element {
  return (
    <>
      <Sky />
      <circle cx="300" cy="46" r="18" fill={K.ochre} stroke={K.ink} strokeWidth="2.5" />
      <g transform="translate(70 166)">
        <Pine />
      </g>
      <Road />
      <g transform="translate(250 168)">
        <path d="M0 0V-92" stroke={K.ink} strokeWidth="5" />
        <rect
          x="-44"
          y="-122"
          width="88"
          height="40"
          fill={K.window}
          stroke={K.ink}
          strokeWidth="2.5"
        />
        <rect
          x="-44"
          y="-122"
          width="88"
          height="10"
          fill={K.shuDeep}
          stroke={K.ink}
          strokeWidth="2.5"
        />
        <text
          x="0"
          y="-90"
          textAnchor="middle"
          fontSize="22"
          fontWeight="800"
          fill={K.ink}
          style={{ fontFamily: 'var(--font-num, serif)' }}
        >
          {`Lv ${p.level ?? 0}`}
        </text>
      </g>
      <g transform="translate(150 150)">
        <g className="uk-walk">
          <Traveller />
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
    return { x: 180 - Math.cos(a) * 158, y: 20 + Math.sin(a) * 18 }
  })
  return (
    <>
      <Sky dawn />
      <path d="M22 20Q180 56 338 20" fill="none" stroke={K.ink} strokeWidth="2" />
      {minis.map((m, i) => (
        <g key={i} transform={`translate(${m.x.toFixed(1)} ${m.y.toFixed(1)}) scale(.28)`}>
          <Lantern lit gold={gold} />
        </g>
      ))}
      <circle className="uk-glow" cx="180" cy="104" r="46" fill={K.ochre} opacity=".35" />
      <g transform="translate(180 62) scale(1.5)">
        <g className="uk-sway">
          <Lantern lit={days > 0} gold={gold} />
        </g>
      </g>
      <Road />
      <rect
        x="150"
        y="134"
        width="60"
        height="22"
        fill={K.window}
        stroke={K.ink}
        strokeWidth="2.5"
      />
      <text
        x="180"
        y="152"
        textAnchor="middle"
        fontSize="17"
        fontWeight="800"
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
      <Sky dawn />
      <g className="uk-sun">
        <circle cx="180" cy="70" r="40" fill={K.ochre} stroke={K.ink} strokeWidth="2.5" />
        <g stroke={K.ochre} strokeWidth="3" strokeLinecap="round" className="uk-rays">
          {Array.from({ length: 14 }, (_, i) => {
            const a = (Math.PI * (i + 0.5)) / 14
            return (
              <path
                key={i}
                d={`M${(180 - Math.cos(a) * 52).toFixed(1)} ${(70 - Math.sin(a) * 52).toFixed(1)}L${(180 - Math.cos(a) * 70).toFixed(1)} ${(70 - Math.sin(a) * 70).toFixed(1)}`}
              />
            )
          })}
        </g>
      </g>
      <g transform="translate(180 172) scale(1.3)">
        <Fuji />
      </g>
      <Road />
      <g transform="translate(86 152) scale(.8)">
        <Traveller pose="cheer" />
      </g>
      <g transform="translate(306 54)">
        <g className="uk-stamp">
          <StationSeal text="12" gold />
        </g>
      </g>
    </>
  )
}

/** The camp builds up with the onboarding progress: ground, teahouse, pine, lantern, signpost, traveller. */
function Planted({ p }: { p: CelebrationArtProps }): React.JSX.Element {
  const step = clamp(Math.round((p.progress ?? 0) * CAMP_STEPS), 0, CAMP_STEPS)
  return (
    <g data-testid="celebration-camp" data-step={step}>
      <Sky />
      <circle cx="296" cy="50" r="18" fill={K.ochre} stroke={K.ink} strokeWidth="2.5" />
      <g transform="translate(120 168)">
        <Fuji />
      </g>
      {step >= 1 && <Road />}
      {step >= 2 && (
        <g transform="translate(250 168)">
          <Teahouse />
        </g>
      )}
      {step >= 3 && (
        <g transform="translate(60 168)">
          <Pine />
        </g>
      )}
      {step >= 4 && (
        <g transform="translate(204 112)">
          <Lantern lit gold={false} />
        </g>
      )}
      {step >= 5 && (
        <g transform="translate(316 170)">
          <Signpost />
        </g>
      )}
      {step >= 6 && (
        <g transform="translate(150 150)">
          <Traveller />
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
      <Sky />
      <circle cx="68" cy="48" r="18" fill={K.ochre} stroke={K.ink} strokeWidth="2.5" />
      <Road />
      {rank !== undefined ? (
        <>
          <g transform="translate(138 168) translate(0 -88) scale(1.9)">
            <StationTile index={clamp(rank, 0, 11)} />
          </g>
          <g transform="translate(230 82)">
            <g className="uk-stamp">
              <StationSeal text={String(clamp(rank, 0, 11) + 1)} gold={p.tier === 4} />
            </g>
          </g>
        </>
      ) : (
        <rect
          x="132"
          y="150"
          width="96"
          height="14"
          fill={K.window}
          stroke={K.ink}
          strokeWidth="2.5"
        />
      )}
    </>
  )
}

function StageImpl(p: CelebrationArtProps): React.JSX.Element {
  const animate = !p.reduceMotion
  const [petals, leaves] = fleckCounts(p.tier, p.kind)
  const seed = (p.rankIndex ?? 0) * 31 + (p.level ?? 0) + (p.days ?? 0) + p.tier * 5 + 3
  const planted = p.kind === 'planted'
  const plain = p.kind === 'achievement' && p.rankIndex === undefined
  return (
    <div
      className={`uk-cel-stage${animate ? ' uk-anim' : ''}`}
      data-testid="celebration-stage"
      data-kind={p.kind}
      data-tier={p.tier}
      data-motion={animate ? 'on' : 'off'}
      role="img"
      aria-label={p.label}
    >
      <div className="uk-cel-art" aria-hidden="true">
        <svg viewBox="0 0 360 200" preserveAspectRatio="xMidYMid slice" focusable="false">
          <SkyDefs />
          {p.kind === 'rankUp' && <RankUp p={p} grand={false} />}
          {p.kind === 'master' && <Master />}
          {p.kind === 'levelUp' && <LevelUp p={p} />}
          {p.kind === 'streak' && <Streak p={p} />}
          {planted && <Planted p={p} />}
          {p.kind === 'achievement' && <Achievement p={p} />}
        </svg>
        {plain && (
          <div className="uk-cel-item">
            <AchievementItem item={itemView(p)} size="detail" />
          </div>
        )}
        {!planted && <Petals seed={seed} petals={petals} leaves={leaves} animate={animate} />}
      </div>
    </div>
  )
}

export const Stage = memo(StageImpl)
