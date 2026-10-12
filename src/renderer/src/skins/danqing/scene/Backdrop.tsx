// The mountain pavilion at night: lacquer-dark sky and stars, the moon, gilt-line auspicious clouds, far azurite and near
// jade mountains with gilt ridge lines, mist, a stone terrace, the pavilion on its cliff, the lantern ropes (one lantern
// per log of the chain), a pine and the signpost post. Static: no animation at all. The scholar, the pavilion lantern
// and the signpost tablet are HTML over it.
import { useId } from 'react'
import { RopeLantern } from './Lantern'
import { ROPES, VIEWBOX, SIGN, lanternSlots, ropePath } from './layout'
import type { LanternState } from '../model'
import { CIN, CIN_FILL, DEEP, GILT, GILT_LIGHT, JADE, JADE_DEEP, MOON, WOOD } from './palette'

export interface BackdropProps {
  lanterns: readonly LanternState[]
  /** The signpost post (absent for the empty scene). */
  post: boolean
  /** The pavilion lantern is lit (a warm glow around it). */
  lampLit?: boolean
}

const STARS: readonly (readonly [number, number])[] = [
  [40, 30],
  [150, 18],
  [260, 44],
  [380, 22],
  [470, 60],
  [690, 20],
  [640, 120],
  [20, 110]
]

function Cloud({ x, y, s, o }: { x: number; y: number; s: number; o: number }): React.JSX.Element {
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`} opacity={o}>
      <path
        d="M0 26Q-2 14 10 14Q14 2 28 8Q40 0 50 12Q64 10 62 24Q70 28 64 36H6Q-4 34 0 26Z"
        fill="#2a1a1c"
        stroke={GILT}
        strokeWidth="1.6"
      />
      <path
        d="M20 22A6 6 0 1 1 26 28M44 24A5 5 0 1 1 49 29"
        fill="none"
        stroke={GILT}
        strokeWidth="1.4"
      />
    </g>
  )
}

function Pine({ x, y, s }: { x: number; y: number; s: number }): React.JSX.Element {
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <path d="M-3 0L-2 -44L2 -44L3 0Z" fill="#4a2a18" />
      {(
        [
          [-34, 18, 20],
          [-52, 14, 17],
          [-68, 10, 14]
        ] as const
      ).map(([cy, rx, h]) => (
        <ellipse
          key={cy}
          cx="0"
          cy={cy}
          rx={rx}
          ry={h / 2.4}
          fill={JADE_DEEP}
          stroke={GILT}
          strokeWidth="1"
          opacity="0.95"
        />
      ))}
    </g>
  )
}

export function Backdrop({ lanterns, post, lampLit = false }: BackdropProps): React.JSX.Element {
  const uid = useId().replace(/[^a-zA-Z0-9]/g, '')
  const id = (n: string): string => `dq-${n}-${uid}`
  const slots = lanternSlots(lanterns.length)
  const ropes = new Set(slots.map((p) => p.rope))
  return (
    <svg
      className="dq-scene-art"
      viewBox={VIEWBOX}
      preserveAspectRatio="xMidYMid slice"
      aria-hidden="true"
      focusable="false"
    >
      <defs>
        <linearGradient id={id('sky')} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#150e12" />
          <stop offset=".55" stopColor="#3b2120" />
          <stop offset="1" stopColor="#6a3a26" />
        </linearGradient>
        <linearGradient id={id('far')} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#3a82a3" />
          <stop offset="1" stopColor="#1e4a5e" />
        </linearGradient>
        <linearGradient id={id('mid')} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={JADE} />
          <stop offset="1" stopColor={JADE_DEEP} />
        </linearGradient>
        <linearGradient id={id('ter')} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#7a4a26" />
          <stop offset="1" stopColor="#2a1a12" />
        </linearGradient>
        <radialGradient id={id('glow')}>
          <stop offset="0" stopColor="#ffb070" stopOpacity=".85" />
          <stop offset="1" stopColor="#ffb070" stopOpacity="0" />
        </radialGradient>
        <radialGradient id={id('halo')}>
          <stop offset="0" stopColor={MOON} stopOpacity=".35" />
          <stop offset="1" stopColor={MOON} stopOpacity="0" />
        </radialGradient>
      </defs>
      <rect width="704" height="346" fill={`url(#${id('sky')})`} />
      {STARS.map(([x, y]) => (
        <circle key={`${x}-${y}`} cx={x} cy={y} r="1.5" fill={GILT_LIGHT} />
      ))}
      <circle cx="590" cy="64" r="64" fill={`url(#${id('halo')})`} />
      <circle cx="590" cy="64" r="24" fill={MOON} />
      <circle cx="582" cy="58" r="22" fill="#f3eddd" />
      <Cloud x={60} y={54} s={1} o={0.9} />
      <Cloud x={300} y={26} s={0.8} o={0.85} />
      <Cloud x={440} y={96} s={0.7} o={0.8} />
      <Cloud x={640} y={150} s={0.6} o={0.7} />
      {/* far mountains: azurite, snow caps, gilt ridge, a waterfall */}
      <path
        d="M0 214L40 166L84 196L132 124L194 190L246 146L304 204L360 112L424 196L486 152L546 208L604 132L664 188L704 156V272H0Z"
        fill={`url(#${id('far')})`}
      />
      <path
        d="M132 124L148 150L120 150ZM360 112L378 140L346 140ZM604 132L620 156L590 158Z"
        fill={MOON}
        opacity=".35"
      />
      <path
        d="M0 214L40 166L84 196L132 124L194 190L246 146L304 204L360 112L424 196L486 152L546 208L604 132L664 188L704 156"
        fill="none"
        stroke={GILT}
        strokeWidth="1.5"
        opacity=".75"
      />
      <path
        d="M366 124C364 150 372 170 368 196"
        fill="none"
        stroke={MOON}
        strokeWidth="3"
        opacity=".55"
      />
      {/* near mountains: mineral green */}
      <path
        d="M0 252L72 198L124 236L194 176L266 240L338 210L428 254L508 200L588 244L654 206L704 232V300H0Z"
        fill={`url(#${id('mid')})`}
      />
      <path
        d="M0 252L72 198L124 236L194 176L266 240L338 210L428 254L508 200L588 244L654 206L704 232"
        fill="none"
        stroke={GILT}
        strokeWidth="1.5"
        opacity=".7"
      />
      <ellipse cx="300" cy="238" rx="190" ry="10" fill={MOON} opacity=".12" />
      <ellipse cx="560" cy="226" rx="150" ry="8" fill={MOON} opacity=".1" />
      {/* the stone terrace */}
      <path d="M0 276Q80 262 150 272L704 276V346H0Z" fill={`url(#${id('ter')})`} />
      {Array.from({ length: 4 }, (_, r) => (
        <g key={r} stroke={DEEP} strokeWidth="1.2" opacity=".7">
          <path d={`M0 ${292 + r * 16}H704`} />
          {Array.from({ length: 14 }, (_, c) => (
            <path key={c} d={`M${c * 54 + (r % 2) * 27} ${292 + r * 16}v16`} />
          ))}
        </g>
      ))}
      {/* the cliff and the pavilion */}
      <path
        d="M0 262L0 232Q40 222 78 236Q130 222 200 244L248 280H0Z"
        fill={WOOD}
        stroke={GILT}
        strokeWidth="1.5"
      />
      <path d="M16 250Q60 244 100 256" stroke="#3a2414" strokeWidth="2" fill="none" />
      <rect x="58" y="232" width="116" height="8" fill="#2c2a30" stroke={GILT} />
      {[70, 96, 138, 162].map((x) => (
        <rect key={x} x={x} y="196" width="6" height="36" fill={CIN} />
      ))}
      <rect x="68" y="214" width="106" height="4" fill={CIN_FILL} />
      <path
        d="M40 198Q62 204 70 188L162 188Q172 204 192 198L174 208H58Z"
        fill="#2c2a30"
        stroke={GILT}
        strokeWidth="1.6"
      />
      <path
        d="M66 188Q92 184 100 170H132Q140 184 166 188Z"
        fill="#34323a"
        stroke={GILT}
        strokeWidth="1.6"
      />
      <path d="M116 170V154" stroke={GILT} strokeWidth="2" />
      <circle cx="116" cy="152" r="4" fill={CIN} stroke={GILT} />
      {lampLit ? <circle cx="116" cy="212" r="24" fill={`url(#${id('glow')})`} /> : null}
      {/* the lantern ropes: one lantern per log of the chain */}
      <path d="M192 198V218" stroke={GILT} strokeWidth="1.4" />
      <path d="M332 198V276" stroke={WOOD} strokeWidth="5" />
      <circle cx="332" cy="198" r="4" fill={GILT} />
      {slots.length > 0 ? (
        <g data-testid="camp-lanterns" data-count={slots.length}>
          {ROPES.map((r, i) =>
            ropes.has(i) ? (
              <path key={i} d={ropePath(r)} fill="none" stroke={GILT} strokeWidth="1.6" />
            ) : null
          )}
          {slots.map((p, i) => (
            <g
              key={i}
              transform={`translate(${p.x.toFixed(1)} ${p.y.toFixed(1)}) scale(${p.s.toFixed(3)})`}
            >
              <RopeLantern state={lanterns[i]} glow={id('glow')} />
            </g>
          ))}
        </g>
      ) : null}
      <Pine x={668} y={288} s={1.3} />
      {post ? (
        <path d={`M${SIGN.x} ${SIGN.bottom}V${SIGN.foot}`} stroke={WOOD} strokeWidth="5" />
      ) : null}
    </svg>
  )
}
