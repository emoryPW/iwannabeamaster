// A mountain gate (paifang) and the painted ridge behind the road. Reached gates are cinnabar with blue-green tiles, the
// current one has an ochre roof, unreached ones are dashed ink outlines on pale paper. The road line and the names are
// drawn by the RankTrack part.
import { ROAD_H, ROAD_W, roadPath } from '../model'
import type { GateState } from '../model'
import { cun, moss, needles, ridgeFill, ripples, smooth, type Pt } from './paint'
import {
  AZU_DEEP,
  BLUE,
  CIN,
  CIN_DEEP,
  CIN_GLOW,
  DIM,
  EARTH,
  EARTH_DEEP,
  GREEN,
  INK,
  JADE_DEEP,
  OCHRE,
  OCHRE_DEEP,
  OCHRE_PALE,
  SILK
} from './palette'

/** The gate in its own box: x -20..20, y -24..6 (the road point is the origin, the pillars stand on it). */
export function GateArt({ state }: { state: GateState }): React.JSX.Element {
  const locked = state === 'next' || state === 'ahead'
  const roof = state === 'current' ? OCHRE : locked ? SILK : '#4f7f84'
  const pillar = locked ? SILK : CIN
  const line = locked ? DIM : INK
  const dash = locked ? '2.6 1.8' : undefined
  return (
    <svg className="dq-gate" viewBox="-20 -24 40 30" aria-hidden="true" focusable="false">
      <g stroke={line} strokeWidth="0.8" strokeLinejoin="round" strokeDasharray={dash}>
        <path d="M-12 5H12" strokeWidth="1.1" />
        <rect x="-9.6" y="-8" width="3.6" height="13" fill={pillar} />
        <rect x="6" y="-8" width="3.6" height="13" fill={pillar} />
        <rect x="-11" y="-10.4" width="22" height="3.2" fill={pillar} />
        <rect x="-8" y="-6.6" width="16" height="2.2" fill={locked ? SILK : OCHRE_PALE} />
        <path
          d="M-18 -19.6Q-11.4 -14.4 -9 -15.4H9Q11.4 -14.4 18 -19.6L14.4 -11H-14.4Z"
          fill={roof}
        />
        <path
          d="M-12 -15.2L-13.4 -11.4M-6 -15.4L-6.6 -11.2M0 -15.4V-11.2M6 -15.4L6.6 -11.2M12 -15.2L13.4 -11.4"
          fill="none"
          strokeWidth="0.45"
        />
        <path d="M-4 -23.4H4L5.4 -19.2H-5.4Z" fill={roof} />
      </g>
      {locked ? null : (
        <g fill="none" stroke={state === 'current' ? CIN_DEEP : OCHRE_DEEP} strokeWidth="0.5">
          <path d="M-7.8 -5.6H7.8M-8 -9.2V4M8 -9.2V4" opacity="0.5" />
          <circle cx="0" cy="-5.5" r="1.1" fill={CIN} stroke="none" />
        </g>
      )}
    </svg>
  )
}

const FAR_R: readonly Pt[] = [
  [-10, 52],
  [60, 34],
  [124, 46],
  [196, 14],
  [262, 40],
  [330, 24],
  [410, 50],
  [488, 18],
  [560, 42],
  [650, 10],
  [730, 40],
  [810, 20],
  [890, 46],
  [974, 12],
  [1060, 38],
  [1130, 22],
  [1210, 34]
]
const MID_R: readonly Pt[] = [
  [-10, 66],
  [80, 46],
  [150, 58],
  [230, 38],
  [310, 60],
  [400, 44],
  [490, 62],
  [580, 42],
  [670, 60],
  [760, 40],
  [850, 62],
  [940, 38],
  [1030, 58],
  [1120, 40],
  [1210, 56]
]
const FAR_PATH = ridgeFill(FAR_R, 120)
const MID_PATH = ridgeFill(MID_R, 120)
const FAR_CUN = cun(FAR_R, { count: 120, len: [6, 22], floor: 62, seed: 91, lean: 0.1 })
const MID_CUN = cun(MID_R, { count: 110, len: [5, 18], floor: 78, seed: 92, lean: -0.08 })
const MID_MOSS = moss(MID_R, 90, 93, 8)
const FAR_EDGE = smooth(FAR_R)
const MID_EDGE = smooth(MID_R)
const WAVES = ripples(0, 74, 1200, 40, 90, 94)
const CLOUDS: readonly (readonly [number, number, number])[] = [
  [60, 34, 120],
  [380, 22, 90],
  [660, 40, 130],
  [930, 20, 100]
]
const GROVES: readonly (readonly [number, number, number])[] = [
  [128, 62, 1],
  [318, 60, 0.9],
  [610, 58, 1.1],
  [796, 58, 0.9],
  [1004, 56, 1],
  [1160, 50, 0.8]
]

/** Two ridges (stone blue, stone green) with hanging strokes, mist, pine groves and a river with a sail. */
export function RoadScenery({ uid }: { uid: string }): React.JSX.Element {
  return (
    <svg
      className="dq-road-scenery"
      viewBox={`0 0 ${ROAD_W} ${ROAD_H}`}
      preserveAspectRatio="none"
      aria-hidden="true"
      focusable="false"
    >
      <defs>
        <linearGradient id={`dq-rs-${uid}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#dfe6d2" />
          <stop offset=".6" stopColor="#f2e9cf" />
          <stop offset="1" stopColor="#f0dfb6" />
        </linearGradient>
        <linearGradient id={`dq-rf-${uid}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={BLUE[2]} />
          <stop offset="1" stopColor={BLUE[0]} />
        </linearGradient>
        <linearGradient id={`dq-rg-${uid}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={GREEN[3]} />
          <stop offset="1" stopColor={GREEN[0]} />
        </linearGradient>
        <linearGradient id={`dq-rm-${uid}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#f6ecd6" stopOpacity="0" />
          <stop offset=".5" stopColor="#f6ecd6" stopOpacity=".8" />
          <stop offset="1" stopColor="#f6ecd6" stopOpacity="0" />
        </linearGradient>
        <clipPath id={`dq-rfc-${uid}`}>
          <path d={FAR_PATH} />
        </clipPath>
        <clipPath id={`dq-rmc-${uid}`}>
          <path d={MID_PATH} />
        </clipPath>
      </defs>
      <rect width="1200" height="176" fill={`url(#dq-rs-${uid})`} />
      <circle cx="1040" cy="40" r="15" fill={CIN_GLOW} opacity=".5" />
      {CLOUDS.map(([x, y, w], i) => (
        <path
          key={i}
          d={`M${x} ${y}q${w * 0.1} -8 ${w * 0.25} -4q${w * 0.1} -9 ${w * 0.25} -1q${w * 0.15} -6 ${w * 0.22} 3q${w * 0.1} 0 ${w * 0.13} 4Z`}
          fill="#f8f0dc"
          stroke={OCHRE}
          strokeWidth="0.7"
          opacity=".9"
          vectorEffect="non-scaling-stroke"
        />
      ))}
      <g transform="translate(0 56)">
        <path d={FAR_PATH} fill={`url(#dq-rf-${uid})`} />
        <g clipPath={`url(#dq-rfc-${uid})`}>
          <path
            d={FAR_CUN}
            fill="none"
            stroke={BLUE[3]}
            strokeWidth="0.8"
            opacity=".6"
            vectorEffect="non-scaling-stroke"
          />
        </g>
        <path
          d={FAR_EDGE}
          fill="none"
          stroke={AZU_DEEP}
          strokeWidth="0.9"
          opacity=".7"
          vectorEffect="non-scaling-stroke"
        />
        <rect x="0" y="30" width="1200" height="26" fill={`url(#dq-rm-${uid})`} />
        <path d={MID_PATH} fill={`url(#dq-rg-${uid})`} />
        <g clipPath={`url(#dq-rmc-${uid})`}>
          <path
            d={MID_CUN}
            fill="none"
            stroke={JADE_DEEP}
            strokeWidth="0.8"
            opacity=".55"
            vectorEffect="non-scaling-stroke"
          />
          <path
            d={MID_MOSS}
            fill="none"
            stroke={JADE_DEEP}
            strokeWidth="1.4"
            opacity=".6"
            strokeLinecap="round"
            vectorEffect="non-scaling-stroke"
          />
        </g>
        <path
          d={MID_EDGE}
          fill="none"
          stroke={JADE_DEEP}
          strokeWidth="0.9"
          opacity=".75"
          vectorEffect="non-scaling-stroke"
        />
        {GROVES.map(([x, y, s], i) => (
          <g key={i} transform={`translate(${x} ${y})`}>
            <path
              d={`M0 0L1 ${-14 * s}`}
              stroke={EARTH_DEEP}
              strokeWidth="1.2"
              vectorEffect="non-scaling-stroke"
            />
            <path
              d={needles(1, -14 * s, 12 * s, 14, 100 + i, 230)}
              fill="none"
              stroke={JADE_DEEP}
              strokeWidth="0.8"
              vectorEffect="non-scaling-stroke"
            />
            <path
              d={needles(7 * s, -8 * s, 9 * s, 10, 120 + i, 200)}
              fill="none"
              stroke={JADE_DEEP}
              strokeWidth="0.8"
              vectorEffect="non-scaling-stroke"
            />
          </g>
        ))}
        <rect x="0" y="70" width="1200" height="52" fill={BLUE[1]} opacity=".55" />
        <path
          d={WAVES}
          fill="none"
          stroke="#f6ecd6"
          strokeWidth="0.9"
          opacity=".8"
          vectorEffect="non-scaling-stroke"
        />
        <g transform="translate(906 86)">
          <path
            d="M-12 0Q0 4 12 0L10 -2H-10Z"
            fill={EARTH}
            stroke={INK}
            strokeWidth="0.7"
            vectorEffect="non-scaling-stroke"
          />
          <path
            d="M0 -2V-14L8 -4Z"
            fill={SILK}
            stroke={INK}
            strokeWidth="0.6"
            vectorEffect="non-scaling-stroke"
          />
        </g>
      </g>
    </svg>
  )
}

/** The pale road through every gate, over the painting (always vector, so it follows the gates over a raster too). */
export function RoadRibbon({ n }: { n: number }): React.JSX.Element {
  const d = roadPath(Math.max(2, n))
  return (
    <svg
      className="dq-road-ribbon"
      viewBox={`0 0 ${ROAD_W} ${ROAD_H}`}
      preserveAspectRatio="none"
      aria-hidden="true"
      focusable="false"
    >
      <path
        d={d}
        fill="none"
        stroke={EARTH_DEEP}
        strokeWidth="7"
        strokeLinecap="round"
        opacity=".5"
        vectorEffect="non-scaling-stroke"
      />
      <path
        d={d}
        fill="none"
        stroke={OCHRE_PALE}
        strokeWidth="5"
        strokeLinecap="round"
        vectorEffect="non-scaling-stroke"
      />
      <path
        d={d}
        fill="none"
        stroke={OCHRE_DEEP}
        strokeWidth="0.9"
        strokeDasharray="1 5"
        strokeLinecap="round"
        opacity=".9"
        vectorEffect="non-scaling-stroke"
      />
    </svg>
  )
}
