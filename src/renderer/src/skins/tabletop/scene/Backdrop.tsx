// The camp backdrop (decorative, aria-hidden): a night sky with a crescent moon and stars, hills and pines, the red tent
// with its banner, a d20 and a compass rose in the sky, the campfire (flame size follows the flame level) with the
// woodpile beside it (one log per campfire log) and, when there is a next rank, the post of the signpost.
import { FIRE, PILE, SIGN, VIEWBOX } from './layout'
import {
  AMBER,
  BRASS,
  BRASS_LT,
  FLAME,
  FLAME_CORE,
  FLAME_LT,
  FOREST,
  INK,
  LEATHER,
  LEATHER_DK,
  OXBLOOD,
  PARCH,
  WAX
} from './palette'
import { pileSlot, type LogState } from '../model'

const STARS: readonly (readonly [number, number, number])[] = [
  [60, 40, 1.6],
  [150, 70, 1.2],
  [260, 30, 1.8],
  [330, 75, 1.2],
  [410, 40, 1.6],
  [520, 90, 1.2],
  [600, 30, 1.6],
  [210, 110, 1.1],
  [470, 120, 1.1],
  [30, 120, 1.2],
  [690, 110, 1.2]
]

const FLAME_SCALE = { 1: 0.8, 2: 1, 3: 1.14, 4: 1.28 } as const

function Pile({ logs }: { logs: readonly LogState[] }): React.JSX.Element | null {
  if (logs.length === 0) return null
  return (
    <g
      data-testid="camp-logs"
      data-count={logs.length}
      transform={`translate(${PILE.x} ${PILE.base})`}
    >
      {logs.map((state, i) => {
        const p = pileSlot(i)
        return (
          <g key={i} data-log={state} transform={`translate(${p.x.toFixed(1)} ${p.y.toFixed(1)})`}>
            {state === 'ghost' ? (
              <circle
                r="5"
                fill="none"
                stroke={PARCH}
                strokeWidth="1.4"
                strokeDasharray="2.4 2.4"
                opacity=".6"
              />
            ) : (
              <>
                <circle r="5.2" fill={LEATHER} stroke={INK} strokeWidth="1.6" />
                <circle
                  r="2.4"
                  fill={state === 'lit' ? AMBER : LEATHER_DK}
                  stroke={INK}
                  strokeWidth="0.8"
                />
                {state === 'half' ? <path d="M0 -2.4a2.4 2.4 0 0 0 0 4.8z" fill={AMBER} /> : null}
              </>
            )}
          </g>
        )
      })}
    </g>
  )
}

export function Backdrop({
  logs,
  flameLevel,
  burning,
  post
}: {
  logs: readonly LogState[]
  flameLevel: 1 | 2 | 3 | 4
  burning: boolean
  post: boolean
}): React.JSX.Element {
  const s = FLAME_SCALE[flameLevel] ?? 1
  return (
    <svg
      className="tt-scene-art"
      viewBox={VIEWBOX}
      preserveAspectRatio="xMidYMid slice"
      aria-hidden="true"
      focusable="false"
    >
      <defs>
        <linearGradient id="tt-sky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#2c1a33" />
          <stop offset=".45" stopColor="#6b3452" />
          <stop offset=".72" stopColor="#d98a4a" />
          <stop offset="1" stopColor="#f0c27a" />
        </linearGradient>
        <radialGradient id="tt-glow">
          <stop offset="0" stopColor={FLAME_LT} stopOpacity=".6" />
          <stop offset="1" stopColor={FLAME_LT} stopOpacity="0" />
        </radialGradient>
      </defs>
      <rect width="700" height="360" fill="url(#tt-sky)" />
      <g fill="#F7E8C4">
        {STARS.map(([x, y, r]) => (
          <circle key={`${x}-${y}`} cx={x} cy={y} r={r} />
        ))}
      </g>
      <circle cx="120" cy="110" r="22" fill="#F7E8C4" />
      <circle cx="130" cy="104" r="20" fill="#5a2f50" />
      <path
        d="M0 215q90-60 190-12t190-8 180-26 140 24v167H0z"
        fill="#4a2f58"
        stroke={INK}
        strokeWidth="2"
      />
      <path
        d="M0 250q120-45 240-10t230-8 230 12v116H0z"
        fill="#24472d"
        stroke={INK}
        strokeWidth="2"
      />
      <g fill="#1b3623" stroke={INK} strokeWidth="1.5">
        <path d="M40 255l14-48 14 48z" />
        <path d="M80 262l11-38 11 38z" />
        <path d="M600 248l14-50 14 50z" />
        <path d="M640 256l11-36 11 36z" />
        <path d="M560 258l10-30 10 30z" />
      </g>
      <path d="M0 282q200-20 400-8t300-10v96H0z" fill="#3d6a3f" stroke={INK} strokeWidth="2" />
      <path d="M0 326q250-22 700-4v38H0z" fill={LEATHER} stroke={INK} strokeWidth="2" />
      <g stroke={INK} strokeWidth="1.2" opacity=".5">
        <path d="M60 340l14-4M140 346l14-4M260 338l14-4M380 348l14-4M520 342l14-4M630 346l14-4" />
      </g>
      <g stroke="#1f4229" strokeWidth="2" fill="none">
        <path d="M120 300l3-8 3 8M330 296l3-8 3 8M560 300l3-8 3 8M690 292l3-8 3 8" />
      </g>

      {/* the tent with its banner pole */}
      <path
        d="M395 312l75-118 75 118z"
        fill={WAX}
        stroke={INK}
        strokeWidth="3"
        strokeLinejoin="round"
      />
      <path d="M470 194l-18 118h36z" fill="#8a1c22" />
      <path
        d="M423 312l47-74 47 74z"
        fill="none"
        stroke={PARCH}
        strokeWidth="3"
        strokeDasharray="7 5"
      />
      <path d="M455 312l15-34 15 34z" fill={INK} stroke={INK} strokeWidth="2" />
      <path d="M470 194V168" stroke={INK} strokeWidth="3" />
      <path d="M470 168l22 7-22 8z" fill={BRASS} stroke={INK} strokeWidth="1.5" />

      {/* the signpost's post (the board is HTML) */}
      {post ? (
        <rect
          x={SIGN.x - 4}
          y={SIGN.plateBottom}
          width="8"
          height={SIGN.foot - SIGN.plateBottom}
          fill={LEATHER}
          stroke={INK}
          strokeWidth="1.6"
        />
      ) : null}

      {/* the campfire: glow, crossed logs and, while the chain runs, the flames */}
      {burning ? <circle cx={FIRE.x} cy="300" r={85 * s} fill="url(#tt-glow)" /> : null}
      <g stroke={INK} strokeWidth="2">
        <rect
          x="158"
          y="302"
          width="64"
          height="10"
          rx="4"
          fill={LEATHER}
          transform="rotate(-8 190 307)"
        />
        <rect
          x="158"
          y="302"
          width="64"
          height="10"
          rx="4"
          fill="#8a5a34"
          transform="rotate(8 190 307)"
        />
      </g>
      {burning ? (
        <g
          data-flame={flameLevel}
          transform={`translate(${FIRE.x} 306) scale(${s}) translate(${-FIRE.x} -306)`}
        >
          <path
            d="M190 305c-24-6-30-24-14-44 2 10 8 14 12 14-4-16 2-28 10-40 4 18 24 30 18 52-3 11-12 16-26 18z"
            fill={FLAME}
            stroke={INK}
            strokeWidth="2"
          />
          <path
            d="M190 304c-12-4-15-14-6-26 2 6 5 8 7 8-1-9 2-15 7-21 3 10 12 17 9 30-2 6-7 8-17 9z"
            fill={FLAME_LT}
          />
          <path
            d="M190 303c-5-2-7-7-2-13 1 3 2 4 3 4 0-4 1-6 3-9 1 5 5 8 3 13-1 3-3 4-7 5z"
            fill={FLAME_CORE}
          />
          {flameLevel >= 3 ? (
            <g fill={BRASS_LT}>
              <circle cx="168" cy="262" r="1.8" />
              <circle cx="214" cy="270" r="1.5" />
              <circle cx="196" cy="236" r="1.6" />
            </g>
          ) : null}
          {flameLevel >= 4 ? (
            <g fill={FLAME_CORE}>
              <circle cx="178" cy="240" r="1.4" />
              <circle cx="208" cy="248" r="1.8" />
              <circle cx="188" cy="224" r="1.3" />
            </g>
          ) : null}
        </g>
      ) : (
        <g fill="#5a2a1c" stroke={INK} strokeWidth="1">
          <circle cx="182" cy="304" r="2.6" />
          <circle cx="197" cy="306" r="2.2" />
        </g>
      )}
      <Pile logs={logs} />

      {/* a d20 and a compass rose in the sky */}
      <g transform="translate(552 62)">
        <path
          d="M0-30l26 15v30L0 30-26 15v-30z"
          fill={OXBLOOD}
          stroke={BRASS}
          strokeWidth="3"
          strokeLinejoin="round"
        />
        <path
          d="M0-30L-12 6h24zM-26-15L-12 6M26-15L12 6M-26 15L-12 6M26 15L12 6M-12 6L0 30M12 6L0 30"
          fill="none"
          stroke={BRASS}
          strokeWidth="1.5"
        />
        <text
          x="0"
          y="2"
          textAnchor="middle"
          fontFamily="Cinzel,serif"
          fontWeight="700"
          fontSize="11"
          fill="#F3D98A"
        >
          20
        </text>
      </g>
      <g transform="translate(628 66)">
        <circle r="30" fill={PARCH} stroke={INK} strokeWidth="2.5" />
        <circle r="24" fill="none" stroke={LEATHER} strokeWidth="1" strokeDasharray="2 3" />
        <path d="M0-26L5 0 0 26-5 0z" fill={OXBLOOD} stroke={INK} strokeWidth="1.2" />
        <path d="M-26 0L0-5 26 0 0 5z" fill={FOREST} stroke={INK} strokeWidth="1.2" />
        <circle r="3" fill={BRASS} stroke={INK} strokeWidth="1" />
      </g>
    </svg>
  )
}
