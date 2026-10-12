// A mountain gate (paifang) and the ridge behind the road. Reached gates are cinnabar, the current one gilt with
// cinnabar pillars, unreached ones dashed lacquer. The road line and the names are drawn by the RankTrack part.
import { ROAD_H, ROAD_W, roadPath } from '../model'
import type { GateState } from '../model'
import { CIN, CIN_FILL, DEEP, DIM, GILT, GILT_LIGHT, PANEL } from './palette'

/** The gate in its own box: x -20..20, y -24..6 (the road point is the origin, the pillars stand on it). */
export function GateArt({ state }: { state: GateState }): React.JSX.Element {
  const locked = state === 'next' || state === 'ahead'
  const roof = state === 'current' ? GILT : locked ? PANEL : CIN
  const pillar = state === 'current' ? CIN : locked ? PANEL : CIN_FILL
  const line = locked ? DIM : GILT_LIGHT
  return (
    <svg className="dq-gate" viewBox="-20 -24 40 30" aria-hidden="true" focusable="false">
      <g
        stroke={line}
        strokeWidth="1.2"
        strokeLinejoin="round"
        strokeDasharray={locked ? '3 2' : undefined}
      >
        <rect x="-10" y="-8" width="3.5" height="12" fill={pillar} />
        <rect x="6.5" y="-8" width="3.5" height="12" fill={pillar} />
        <rect x="-11" y="-9" width="22" height="3.5" fill={pillar} />
        <path d="M-17 -19Q-11 -14 -9 -15H9Q11 -14 17 -19L14 -10H-14Z" fill={roof} />
      </g>
    </svg>
  )
}

/** Two ridges (azurite, mineral green) with gilt ridge lines, a dark ground strip and the dotted road. */
export function RoadScenery({ n, uid }: { n: number; uid: string }): React.JSX.Element {
  const d = roadPath(Math.max(2, n))
  return (
    <svg
      className="dq-road-scenery"
      viewBox={`0 0 ${ROAD_W} ${ROAD_H}`}
      preserveAspectRatio="none"
      aria-hidden="true"
      focusable="false"
    >
      <defs>
        <linearGradient id={`dq-rf-${uid}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#2f6f8f" />
          <stop offset="1" stopColor="#1b3c4c" />
        </linearGradient>
        <linearGradient id={`dq-rg-${uid}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#3e9c7a" />
          <stop offset="1" stopColor="#1d5240" />
        </linearGradient>
      </defs>
      <path
        d="M0 62L80 26L150 52L240 8L330 52L440 22L540 54L650 12L760 50L870 8L980 46L1090 14L1200 40V90H0Z"
        fill={`url(#dq-rf-${uid})`}
        opacity=".85"
      />
      <path
        d="M0 66L100 42L190 60L290 34L400 62L510 40L620 64L730 36L840 62L950 32L1060 58L1200 28V90H0Z"
        fill={`url(#dq-rg-${uid})`}
        opacity=".9"
      />
      <path
        d="M0 66L100 42L190 60L290 34L400 62L510 40L620 64L730 36L840 62L950 32L1060 58L1200 28"
        fill="none"
        stroke={GILT}
        strokeWidth="1.2"
        opacity=".6"
        vectorEffect="non-scaling-stroke"
      />
      <path
        d={d}
        fill="none"
        stroke={DEEP}
        strokeWidth="6"
        strokeLinecap="round"
        vectorEffect="non-scaling-stroke"
      />
      <path
        d={d}
        fill="none"
        stroke="#eae2cf"
        strokeWidth="2"
        strokeDasharray="1 6"
        strokeLinecap="round"
        opacity=".9"
        vectorEffect="non-scaling-stroke"
      />
    </svg>
  )
}
