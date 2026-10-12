// The sunset camp card art (ported from the approved mockup): a purple-to-orange sky, a low sun, three hills, pines,
// the fire's glow and log pile, an orange tent, and a row of logs along the ground (one per campfire log of the chain).
// Static: no animation. The adventurer, the flame, the signpost plate and every word are HTML over it.
import type { LogState } from '../model'
import { VIEWBOX } from './layout'
import { CORAL, CREAM, FELT, INK, ORANGE, WOOD } from './palette'

const STARS: readonly (readonly [number, number, number])[] = [
  [60, 30, 1.6],
  [150, 58, 1.2],
  [260, 22, 1.8],
  [420, 40, 1.3],
  [520, 20, 1.7],
  [640, 52, 1.3],
  [590, 88, 1.1],
  [90, 96, 1.1]
]

function LogRow({ logs }: { logs: readonly LogState[] }): React.JSX.Element | null {
  if (logs.length === 0) return null
  const pitch = Math.min(23, 640 / logs.length)
  const x0 = 350 - ((logs.length - 1) * pitch) / 2
  return (
    <g data-testid="camp-logs" data-count={logs.length}>
      {logs.map((s, i) => {
        const w = Math.min(19, pitch - 3)
        const x = x0 + i * pitch - w / 2
        return (
          <g key={i} data-log={s} transform={`translate(${x.toFixed(1)} 276)`}>
            {s === 'ghost' ? (
              <rect
                width={w}
                height="9"
                rx="4.5"
                fill="none"
                stroke={CREAM}
                strokeOpacity=".65"
                strokeWidth="1.5"
                strokeDasharray="3 2.500"
              />
            ) : (
              <g>
                <rect width={w} height="9" rx="4.5" fill={WOOD} stroke={INK} strokeWidth="1.5" />
                <rect
                  x="1"
                  y="1"
                  width={s === 'half' ? w / 2 - 1 : w - 2}
                  height="7"
                  rx="3.500"
                  fill={s === 'half' ? ORANGE : CORAL}
                  opacity=".95"
                />
              </g>
            )}
          </g>
        )
      })}
    </g>
  )
}

export function Backdrop({
  logs,
  flameLevel
}: {
  logs: readonly LogState[]
  flameLevel: 1 | 2 | 3 | 4
}): React.JSX.Element {
  return (
    <svg
      className="ca-scene-art"
      viewBox={VIEWBOX}
      preserveAspectRatio="xMidYMid slice"
      aria-hidden="true"
      focusable="false"
    >
      <defs>
        <linearGradient id="ca-sky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#5A3F8C" />
          <stop offset=".45" stopColor="#C45A7A" />
          <stop offset=".78" stopColor="#F08A4C" />
          <stop offset="1" stopColor="#F8CE6A" />
        </linearGradient>
        <radialGradient id="ca-glow" cx=".5" cy=".5" r=".5">
          <stop offset="0" stopColor="#FFD66B" stopOpacity=".75" />
          <stop offset="1" stopColor="#FFD66B" stopOpacity="0" />
        </radialGradient>
      </defs>
      <rect width="700" height="300" fill="url(#ca-sky)" />
      <g fill="#FFF4D2">
        {STARS.map(([x, y, r]) => (
          <circle key={`${x}-${y}`} cx={x} cy={y} r={r} />
        ))}
      </g>
      <circle cx="560" cy="170" r="46" fill="#FFE59A" />
      <path d="M0 190 Q90 130 190 170 T380 160 T560 175 T700 150 V300 H0z" fill="#8E6CC0" />
      <path d="M0 215 Q120 170 240 205 T470 195 T700 190 V300 H0z" fill="#3FA58A" />
      <path d="M0 245 Q160 215 330 240 T700 230 V300 H0z" fill="#2E8A5E" />
      <rect y="262" width="700" height="38" fill="#145744" />
      <g fill={FELT}>
        <path d="M60 235l14-34 14 34z" />
        <path d="M72 218l12-28 12 28z" transform="translate(-4 4)" />
        <path d="M620 232l16-38 16 38z" />
        <path d="M634 214l13-30 13 30z" transform="translate(-2 6)" />
      </g>
      <g fill={WOOD}>
        <rect x="72" y="235" width="4" height="10" />
        <rect x="636" y="232" width="4" height="12" />
      </g>
      <ellipse
        cx="190"
        cy="244"
        rx={70 + flameLevel * 12}
        ry={30 + flameLevel * 4}
        fill="url(#ca-glow)"
      />
      <g transform="translate(190 232)" data-fire="">
        <path d="M-30 12l60-8M-28 6l58 10" stroke={WOOD} strokeWidth="7" strokeLinecap="round" />
      </g>
      <g transform="translate(470 238)">
        <path d="M-62 0L0-92 62 0z" fill={ORANGE} />
        <path d="M0-92L62 0H20z" fill="#C96A14" />
        <path d="M0-60L22 0H-22z" fill={INK} />
        <path
          d="M-62 0L0-92 62 0"
          stroke="#F3C53A"
          strokeWidth="5"
          fill="none"
          strokeLinejoin="round"
        />
        <path d="M-8-92l8-12 8 12" fill="#F3C53A" />
      </g>
      <LogRow logs={logs} />
    </svg>
  )
}
