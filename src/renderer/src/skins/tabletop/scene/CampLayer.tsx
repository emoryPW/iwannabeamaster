// The camp layer: the parts of the plate that carry data and are always vector, drawn over the replaceable scenery.
// The campfire (the flame size follows the flame level) and the woodpile (one log per campfire log).
import { FIRE, PILE, VIEWBOX } from './layout'
import { BRASS_LT, FLAME, FLAME_CORE, FLAME_LT, INK, LEATHER, LEATHER_DK, PARCH } from './palette'
import { pileSlot, type LogState } from '../model'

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
                strokeWidth="1.2"
                strokeDasharray="2.4 2.4"
                opacity=".7"
              />
            ) : (
              <>
                <circle r="5.2" fill={LEATHER} stroke={INK} strokeWidth="1.2" />
                <circle r="3.6" fill="none" stroke={LEATHER_DK} strokeWidth="0.5" />
                <circle
                  r="2.4"
                  fill={state === 'lit' ? '#D98A4A' : LEATHER_DK}
                  stroke={INK}
                  strokeWidth="0.7"
                />
                <circle r="1" fill="none" stroke={INK} strokeWidth="0.4" />
                {state === 'half' ? <path d="M0 -2.4a2.4 2.4 0 0 0 0 4.8z" fill="#D98A4A" /> : null}
              </>
            )}
          </g>
        )
      })}
    </g>
  )
}

const RING = Array.from({ length: 11 }, (_, i) => {
  const a = (i / 11) * Math.PI * 2
  return { x: Math.cos(a) * 40, y: Math.sin(a) * 9.5, r: 3.6 + ((i * 7) % 5) * 0.5 }
})

export function CampLayer({
  logs,
  flameLevel,
  burning
}: {
  logs: readonly LogState[]
  flameLevel: 1 | 2 | 3 | 4
  burning: boolean
}): React.JSX.Element {
  const s = FLAME_SCALE[flameLevel] ?? 1
  return (
    <svg
      className="tt-camp-svg"
      viewBox={VIEWBOX}
      preserveAspectRatio="xMidYMid slice"
      aria-hidden="true"
      focusable="false"
    >
      <defs>
        <radialGradient id="tt-glow">
          <stop offset="0" stopColor={FLAME_LT} stopOpacity=".62" />
          <stop offset=".5" stopColor={FLAME} stopOpacity=".2" />
          <stop offset="1" stopColor={FLAME_LT} stopOpacity="0" />
        </radialGradient>
      </defs>
      {burning ? <circle cx={FIRE.x} cy="300" r={90 * s} fill="url(#tt-glow)" /> : null}
      <ellipse cx={FIRE.x} cy="312" rx="50" ry="9" fill="#1b2a1c" opacity=".4" />
      <g stroke={INK} strokeWidth="1.2">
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
          fill="#8A5A34"
          transform="rotate(8 190 307)"
        />
      </g>
      <path
        d="M164 306l14-2M200 309l16 1M168 311l12-3"
        stroke={INK}
        strokeWidth="0.5"
        opacity=".55"
      />
      {burning ? (
        <g
          data-flame={flameLevel}
          transform={`translate(${FIRE.x} 306) scale(${s}) translate(${-FIRE.x} -306)`}
        >
          <path
            d="M190 305c-24-6-30-24-14-44 2 10 8 14 12 14-4-16 2-28 10-40 4 18 24 30 18 52-3 11-12 16-26 18z"
            fill={FLAME}
            stroke={INK}
            strokeWidth="1.3"
            strokeLinejoin="round"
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
              <circle cx="168" cy="262" r="1.4" />
              <circle cx="214" cy="270" r="1.2" />
              <circle cx="196" cy="236" r="1.3" />
            </g>
          ) : null}
          {flameLevel >= 4 ? (
            <g fill={FLAME_CORE}>
              <circle cx="178" cy="240" r="1.1" />
              <circle cx="208" cy="248" r="1.4" />
              <circle cx="188" cy="224" r="1" />
            </g>
          ) : null}
        </g>
      ) : (
        <g fill="#5a2a1c" stroke={INK} strokeWidth="0.8">
          <circle cx="182" cy="304" r="2.4" />
          <circle cx="197" cy="306" r="2" />
        </g>
      )}
      {RING.map((p, i) => (
        <ellipse
          key={i}
          cx={FIRE.x + p.x}
          cy={312 + p.y}
          rx={p.r}
          ry={p.r * 0.7}
          fill={i % 3 === 0 ? '#8C8576' : '#6E685C'}
          stroke={INK}
          strokeWidth="0.9"
        />
      ))}
      <Pile logs={logs} />
    </svg>
  )
}
