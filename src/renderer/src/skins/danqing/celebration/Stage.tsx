// The 360 x 200 danqing celebration stage: inline SVG scenery plus CSS flecks, never a canvas (CEL-04).
// Every animation is finite and sits under `.dq-anim`; Reduce Motion renders the final frame without it.
import { memo } from 'react'
import type { AchievementItemView } from '@shared/questViews'
import { AchievementItem } from '../../parts'
import type { CelebrationArtProps } from '../../types'
import { Flecks } from './Flecks'
import {
  Cloud,
  Gate,
  K,
  Lantern,
  Moon,
  Mountains,
  Pavilion,
  Pine,
  Ribbon,
  Scholar,
  SealPlate,
  Signpost,
  Sky,
  SkyDefs,
  Terrace,
  ribbonPath
} from './art'

/** Steps of the planted camp: ridge and road, pavilion, pine, lantern, signpost, scholar. */
export const CAMP_STEPS = 6

const clamp = (n: number, lo: number, hi: number): number => Math.max(lo, Math.min(hi, n))

/** Flecks by tier: [petals, ribbon flecks, rising lanterns]. Tier 1 a few petals, tier 4 a storm of petals and ribbons. */
export function fleckCounts(
  tier: number,
  kind: CelebrationArtProps['kind']
): [number, number, number] {
  const t = clamp(tier, 1, 4)
  if (kind === 'master') return [28, 12, 6]
  const lanterns = kind === 'streak' ? 4 + t * 2 : t >= 3 ? 3 : 0
  return [6 + t * 4, t >= 3 ? (t - 2) * 5 : 0, lanterns]
}

/** Two ribbons flying across the stage, a cinnabar one and a gilt one. */
function Ribbons({ y = 50 }: { y?: number }): React.JSX.Element {
  return (
    <>
      <Ribbon
        d={ribbonPath(-10, 370, y, 8, 1.5, 0)}
        color={K.cinnabar}
        core={K.giltLight}
        width={4}
        delay={0}
      />
      <Ribbon
        d={ribbonPath(-10, 370, y + 16, 7, 1.5, 2)}
        color={K.gilt}
        core={K.moon}
        width={3}
        delay={0.25}
      />
    </>
  )
}

/** The big paifang gate at (x, 172): the dark gate is there first, then the lit one fades in over it. */
function BigGate({ x, number }: { x: number; number?: number }): React.JSX.Element {
  return (
    <g transform={`translate(${x} 172)`}>
      <circle className="dq-glow" cx="0" cy="-34" r="64" fill="url(#dqc-gold)" />
      <g transform="scale(3.4)">
        <Gate state="fut" />
        <g className="dq-lit">
          <Gate state="cur" />
        </g>
      </g>
      <rect
        x="-18"
        y="-26"
        width="36"
        height="20"
        fill="#3a2a12"
        stroke={K.gilt}
        strokeWidth="1.4"
      />
      {number === undefined ? (
        <path
          d="M-10 -19h20M-10 -13h12"
          stroke={K.giltLight}
          strokeWidth="1.6"
          strokeLinecap="round"
        />
      ) : (
        <text
          x="0"
          y="-10"
          textAnchor="middle"
          fontSize="16"
          fontWeight="700"
          fill={K.giltLight}
          style={{ fontFamily: 'var(--font-num, serif)' }}
        >
          {number}
        </text>
      )}
    </g>
  )
}

function Backdrop({ moon = [300, 38] as [number, number], dim = false }): React.JSX.Element {
  return (
    <>
      <Sky />
      <Moon x={moon[0]} y={moon[1]} r={13} />
      <Cloud x={24} y={26} s={0.6} o={0.8} />
      <Cloud x={196} y={52} s={0.45} o={0.7} />
      <Mountains dim={dim} />
      <Terrace />
    </>
  )
}

function RankUp({ p }: { p: CelebrationArtProps }): React.JSX.Element {
  const rank = clamp(p.rankIndex ?? 0, 0, 11)
  return (
    <>
      <Backdrop />
      {[0, 1, 2, 3].map((i) => (
        <g key={i} transform={`translate(${28 + i * 36} 176) scale(.7)`}>
          <Gate state={i < rank ? 'past' : 'fut'} />
        </g>
      ))}
      <BigGate x={252} number={rank + 1} />
      <Ribbons />
    </>
  )
}

function LevelUp({ p }: { p: CelebrationArtProps }): React.JSX.Element {
  const level = String(p.level ?? 0)
  return (
    <>
      <Sky />
      <Moon x={58} y={40} r={12} />
      <Cloud x={248} y={28} s={0.6} o={0.8} />
      <Mountains dim />
      <Terrace />
      <circle cx="180" cy="96" r="74" fill="url(#dqc-gold)" />
      <Ribbons y={64} />
      <g transform="translate(180 96)">
        <g className="dq-stamp" data-testid="celebration-levelseal">
          <rect
            x="-36"
            y="-36"
            width="72"
            height="72"
            rx="5"
            fill={K.cinnabarFill}
            stroke={K.gilt}
            strokeWidth="3"
          />
          <rect
            x="-30"
            y="-30"
            width="60"
            height="60"
            rx="2"
            fill="none"
            stroke={K.gilt}
            strokeWidth="1.2"
            opacity=".85"
          />
          <text
            x="0"
            y="-12"
            textAnchor="middle"
            fontSize="12"
            fontWeight="700"
            fill={K.giltLight}
            style={{ fontFamily: 'var(--font-num, serif)' }}
          >
            Lv
          </text>
          <text
            x="0"
            y="20"
            textAnchor="middle"
            fontSize={level.length > 2 ? 24 : 32}
            fontWeight="700"
            fill={K.moon}
            style={{ fontFamily: 'var(--font-num, serif)' }}
          >
            {level}
          </text>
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
    const t = lit === 1 ? 0.5 : i / (lit - 1)
    return { x: 24 + t * 312, y: 20 + Math.sin(Math.PI * t) * 18 }
  })
  return (
    <>
      <Sky />
      <Moon x={312} y={92} r={10} />
      <Mountains dim />
      <Terrace />
      <path d="M22 20Q180 56 338 20" fill="none" stroke={K.gilt} strokeWidth="1.6" />
      {minis.map((m, i) => (
        <g key={i} transform={`translate(${m.x.toFixed(1)} ${m.y.toFixed(1)}) scale(.55)`}>
          <Lantern lit gold={gold} />
        </g>
      ))}
      <circle className="dq-glow" cx="180" cy="98" r="50" fill="url(#dqc-glow)" />
      <g transform="translate(180 54) scale(2)">
        <g className="dq-sway">
          <Lantern lit={days > 0} gold={gold} />
        </g>
      </g>
      <rect
        x="150"
        y="140"
        width="60"
        height="26"
        rx="2"
        fill="#3a2a12"
        stroke={K.gilt}
        strokeWidth="1.6"
      />
      <text
        x="180"
        y="160"
        textAnchor="middle"
        fontSize="19"
        fontWeight="700"
        fill={K.giltLight}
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
      <g className="dq-sun">
        <circle cx="180" cy="104" r="72" fill="url(#dqc-gold)" />
        <circle cx="180" cy="104" r="36" fill={K.giltLight} />
      </g>
      <Cloud x={40} y={46} s={0.6} o={0.75} />
      <Cloud x={262} y={86} s={0.5} o={0.7} />
      <Ribbons y={30} />
      <path
        d="M0 150L50 124L100 142L150 110L212 140L270 116L320 138L360 120V176H0Z"
        fill="url(#dqc-far)"
        opacity=".9"
      />
      <path
        d="M16 176L100 124L132 104L146 94H214L228 104L260 124L344 176Z"
        fill="url(#dqc-far)"
        stroke={K.gilt}
        strokeWidth="1.4"
      />
      <path d="M146 94L180 84L214 94Z" fill={K.moon} opacity=".4" />
      <path d="M0 160L60 140L130 156L200 138L280 158L360 142V176H0Z" fill="url(#dqc-mid)" />
      <Terrace />
      <g transform="translate(180 96) scale(.72)">
        <Pavilion />
      </g>
      <g transform="translate(314 62) scale(1.5)">
        <g className="dq-stamp">
          <SealPlate text="12" gold />
        </g>
      </g>
    </>
  )
}

/** The camp builds up with the onboarding progress: ridge, pavilion, pine, lantern, signpost, scholar. */
function Planted({ p }: { p: CelebrationArtProps }): React.JSX.Element {
  const step = clamp(Math.round((p.progress ?? 0) * CAMP_STEPS), 0, CAMP_STEPS)
  return (
    <g data-testid="celebration-camp" data-step={step}>
      <Sky />
      <Moon x={304} y={40} r={12} />
      <Mountains />
      <Terrace />
      {step >= 2 && (
        <g transform="translate(110 176) scale(.8)">
          <Pavilion />
        </g>
      )}
      {step >= 3 && (
        <g transform="translate(30 178) scale(.9)">
          <Pine />
        </g>
      )}
      {step >= 4 && (
        <g transform="translate(212 126) scale(1.4)">
          <Lantern lit />
        </g>
      )}
      {step >= 5 && (
        <g transform="translate(324 178)">
          <Signpost />
        </g>
      )}
      {step >= 6 && (
        <g transform="translate(262 178) scale(.8)">
          <Scholar />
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
  const n = rank === undefined ? undefined : clamp(rank, 0, 11)
  return (
    <>
      <Backdrop moon={[60, 38]} dim={n === undefined} />
      {n !== undefined ? (
        <>
          <BigGate x={124} />
          <g transform="translate(246 96) scale(2.6)">
            <g className="dq-stamp">
              <SealPlate text={String(n + 1)} gold={p.tier === 4} />
            </g>
          </g>
          <Ribbons y={40} />
        </>
      ) : (
        <>
          <circle cx="180" cy="100" r="70" fill="url(#dqc-gold)" />
          <Ribbons y={34} />
        </>
      )}
    </>
  )
}

function StageImpl(p: CelebrationArtProps): React.JSX.Element {
  const animate = !p.reduceMotion
  const [petals, ribbons, lanterns] = fleckCounts(p.tier, p.kind)
  const seed = (p.rankIndex ?? 0) * 31 + (p.level ?? 0) + (p.days ?? 0) + p.tier * 5 + 3
  const planted = p.kind === 'planted'
  const plain = p.kind === 'achievement' && p.rankIndex === undefined
  return (
    <div
      className={`dq-cel-stage${animate ? ' dq-anim' : ''}`}
      data-testid="celebration-stage"
      data-kind={p.kind}
      data-tier={p.tier}
      data-motion={animate ? 'on' : 'off'}
      role="img"
      aria-label={p.label}
    >
      <div className="dq-cel-art" aria-hidden="true">
        <svg viewBox="0 0 360 200" preserveAspectRatio="xMidYMid slice" focusable="false">
          <SkyDefs />
          {p.kind === 'rankUp' && <RankUp p={p} />}
          {p.kind === 'master' && <Master />}
          {p.kind === 'levelUp' && <LevelUp p={p} />}
          {p.kind === 'streak' && <Streak p={p} />}
          {planted && <Planted p={p} />}
          {p.kind === 'achievement' && <Achievement p={p} />}
        </svg>
        {plain && (
          <div className="dq-cel-item">
            <AchievementItem item={itemView(p)} size="detail" />
          </div>
        )}
        {!planted && (
          <Flecks
            seed={seed}
            petals={petals}
            ribbons={ribbons}
            lanterns={lanterns}
            animate={animate}
          />
        )}
      </div>
    </div>
  )
}

export const Stage = memo(StageImpl)
