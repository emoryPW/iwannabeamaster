// A Tokaido station print (44 x 44): thatched hut, signpost, arched bridge, torii, inn, pines, sailboat, claw wave,
// castle, stone lantern, moon and cloud, snow peak. Each is its own drawing with a heavier outline and finer detail
// strokes. Reached stations are inked in colour on a tinted ground; the ones ahead are dashed outlines on paper
// (karazuri, blind print). The traveller marker is drawn by the road.
import { STATION_TONES, type StationState } from '../model'
import { CEDAR, INK, MATSU_DEEP, OCHRE, PRUS, SHU, TILE, TONE_FILL, WASHI3 } from './palette'

interface Ink {
  main: string
  fine: string
  fill: string
  accent: string
  deep: string
  reached: boolean
}

const m = { strokeWidth: 1.7, strokeLinejoin: 'round', strokeLinecap: 'round' } as const
const f = { strokeWidth: 0.8, strokeLinecap: 'round', fill: 'none' } as const

type Draw = (c: Ink) => React.JSX.Element

const DRAWS: readonly Draw[] = [
  (c) => (
    <g>
      <path d="M5 35h34" stroke={c.fine} {...f} />
      <path d="M8 22Q22 8 36 22L34 24H10Z" fill={c.accent} stroke={c.main} {...m} />
      <path d="M12 21l-1 3M17 17l-1 6M22 14.5v8.5M27 17l1 6M32 21l1 3" stroke={c.fine} {...f} />
      <path d="M11 24h22v11H11Z" fill={c.fill} stroke={c.main} {...m} />
      <path d="M19 35V27h6v8" fill={c.deep} stroke={c.main} strokeWidth="1.2" />
      <path d="M13 28h3M28 28h3M13 31h3M28 31h3" stroke={c.fine} {...f} />
      <path d="M33 14q2-3 0-6q-2-3 1-5" stroke={c.fine} {...f} />
    </g>
  ),
  (c) => (
    <g>
      <path d="M5 35Q14 29 22 33T39 31" stroke={c.fine} {...f} />
      <path d="M22 7V37" stroke={c.main} strokeWidth="2.4" strokeLinecap="round" />
      <path d="M9 10h20l5 3.4L29 17H9Z" fill={c.fill} stroke={c.main} {...m} />
      <path d="M12 12.6h14M12 14.6h12" stroke={c.fine} {...f} />
      <path
        d="M22 22h14l3 2.6-3 2.6H22Z"
        fill={c.accent}
        stroke={c.main}
        strokeWidth="1.4"
        strokeLinejoin="round"
      />
      <path d="M17 37h10" stroke={c.main} strokeWidth="2" strokeLinecap="round" />
    </g>
  ),
  (c) => (
    <g>
      <path d="M4 33h36" stroke={c.fine} {...f} />
      <path d="M4 36h8M16 36h10M30 36h10" stroke={c.fine} {...f} />
      <path d="M5 29Q22 9 39 29V32H5Z" fill={c.fill} stroke={c.main} {...m} />
      <path d="M12 25l-2 7M18 20l-1 12M25 20l1 12M32 25l2 7" stroke={c.fine} {...f} />
      <path
        d="M5 29Q22 9 39 29"
        stroke={c.accent}
        strokeWidth="2.4"
        fill="none"
        strokeLinecap="round"
      />
      <path
        d="M9 22v-4M16 15v-4M28 15v-4M35 22v-4M9 18h26"
        stroke={c.main}
        strokeWidth="1.2"
        strokeLinecap="round"
      />
    </g>
  ),
  (c) => (
    <g>
      <path d="M4 36h36" stroke={c.fine} {...f} />
      <path d="M2 28L12 18l8 6 7-9 15 13" stroke={c.fine} {...f} />
      <path d="M6 12Q22 8 38 12L40 15Q22 11 4 15Z" fill={c.accent} stroke={c.main} {...m} />
      <path d="M9 19h26" stroke={c.main} strokeWidth="2" strokeLinecap="round" />
      <path d="M12 15v21M32 15v21" stroke={c.main} strokeWidth="3.2" strokeLinecap="round" />
      <path d="M10 36h5M29 36h5" stroke={c.main} strokeWidth="2.2" strokeLinecap="round" />
      <path d="M22 19v-4" stroke={c.main} strokeWidth="1.4" />
    </g>
  ),
  (c) => (
    <g>
      <path d="M5 37h34" stroke={c.fine} {...f} />
      <path d="M9 22h26v15H9Z" fill={c.fill} stroke={c.main} {...m} />
      <path d="M4 22Q22 13 40 22Z" fill={c.accent} stroke={c.main} {...m} />
      <path d="M12 19.4h20M16 17.4h12" stroke={c.fine} {...f} />
      <path d="M13 26h8v11M25 26h6v8h-6z" stroke={c.main} strokeWidth="1.2" fill={c.deep} />
      <path d="M25 30h6M28 26v8" stroke={c.fine} {...f} />
      <path d="M10 22v-7h4v5M30 22v-7h4v7" stroke={c.main} strokeWidth="1.2" fill="none" />
      <path d="M33 25v5" stroke={SHU} strokeWidth="2.6" strokeLinecap="round" />
    </g>
  ),
  (c) => (
    <g>
      <path d="M4 37h36" stroke={c.fine} {...f} />
      <path
        d="M13 37Q14 28 11 22"
        stroke={CEDAR}
        strokeWidth="2.4"
        fill="none"
        strokeLinecap="round"
      />
      <path
        d="M31 37Q30 26 33 18"
        stroke={CEDAR}
        strokeWidth="2"
        fill="none"
        strokeLinecap="round"
      />
      <path d="M3 21Q9 14 18 18Q22 22 16 24Q9 22 3 25Z" fill={c.fill} stroke={c.main} {...m} />
      <path d="M22 15Q30 6 41 11Q42 17 34 17Q28 14 22 19Z" fill={c.accent} stroke={c.main} {...m} />
      <path d="M7 21l-1-3M11 20l-1-3M25 14l-1-3M31 12l0-3M36 13l1-3" stroke={c.fine} {...f} />
      <path d="M20 28Q26 24 30 28" stroke={c.fine} {...f} />
    </g>
  ),
  (c) => (
    <g>
      <path d="M4 36h36" stroke={c.fine} {...f} />
      <path d="M22 5V30" stroke={c.main} strokeWidth="1.8" strokeLinecap="round" />
      <path d="M23 7L35 28H23Z" fill={c.fill} stroke={c.main} {...m} />
      <path d="M23 13h8M23 19h10M23 24h11" stroke={c.fine} {...f} />
      <path d="M21 10L11 28H21Z" fill={c.accent} stroke={c.main} {...m} />
      <path d="M8 31h28l-4 5H12Z" fill={c.deep} stroke={c.main} {...m} />
      <path d="M14 33.5h16" stroke={c.fine} {...f} />
    </g>
  ),
  (c) => (
    <g>
      <path d="M4 37h36" stroke={c.fine} {...f} />
      <path
        d="M4 31Q14 30 20 24Q27 15 36 18Q40 24 34 26Q30 22 26 25Q31 31 40 30V37H4Z"
        fill={c.fill}
        stroke={c.main}
        {...m}
      />
      <path
        d="M33 18l2-4M36 20l3-3M30 17l1-4"
        stroke={c.main}
        strokeWidth="1.3"
        strokeLinecap="round"
      />
      <path d="M8 34Q14 32 18 34M22 35q5-2 9 0" stroke={c.fine} {...f} />
      <path d="M9 40h5M26 40h9" stroke={c.fine} {...f} />
    </g>
  ),
  (c) => (
    <g>
      <path d="M4 38h36" stroke={c.main} strokeWidth="1.8" strokeLinecap="round" />
      <path d="M8 38l2-9h24l2 9Z" fill={c.deep} stroke={c.main} {...m} />
      <path d="M12 29V21h20v8Z" fill={c.fill} stroke={c.main} {...m} />
      <path d="M8 21Q22 16 36 21L34 23H10Z" fill={c.accent} stroke={c.main} {...m} />
      <path d="M14 16V9h16v7Z" fill={c.fill} stroke={c.main} {...m} />
      <path d="M10 9Q22 4 34 9L32 11H12Z" fill={c.accent} stroke={c.main} {...m} />
      <path d="M16 25h3M25 25h3M19 13h6M12 33h20M10 36h24" stroke={c.fine} {...f} />
      <path d="M22 4V1" stroke={c.main} strokeWidth="1.4" />
    </g>
  ),
  (c) => (
    <g>
      <path d="M10 38h24" stroke={c.main} strokeWidth="1.8" strokeLinecap="round" />
      <path d="M13 38l1-4h16l1 4Z" fill={c.deep} stroke={c.main} {...m} />
      <path d="M19 34V19h6v15" fill={c.fill} stroke={c.main} {...m} />
      <path d="M13 19h18l-2-6H15Z" fill={c.fill} stroke={c.main} {...m} />
      <rect x="21" y="22" width="2" height="8" fill={OCHRE} stroke={c.main} strokeWidth=".8" />
      <path d="M10 13Q22 4 34 13Q22 10 10 13Z" fill={c.accent} stroke={c.main} {...m} />
      <path d="M22 5V2" stroke={c.main} strokeWidth="1.8" strokeLinecap="round" />
      <circle cx="22" cy="1.4" r="1.4" fill={c.accent} stroke={c.main} strokeWidth=".8" />
      <path d="M15 16h14" stroke={c.fine} {...f} />
    </g>
  ),
  (c) => (
    <g>
      <path d="M31 8a8 8 0 1 0 5 13a6.4 6.4 0 0 1-5-13Z" fill={c.accent} stroke={c.main} {...m} />
      <path
        d="M5 30Q5 22 13 22Q16 14 24 16Q30 17 31 23Q38 24 37 30Q37 33 33 33H9Q5 33 5 30Z"
        fill={c.fill}
        stroke={c.main}
        {...m}
      />
      <path d="M10 28q4-3 8 0M20 26q5-3 9 0M13 31h18" stroke={c.fine} {...f} />
      <path d="M8 38h10M22 38h14" stroke={c.fine} {...f} />
    </g>
  ),
  (c) => (
    <g>
      <path d="M2 37L22 6L42 37Z" fill={c.fill} stroke={c.main} {...m} />
      <path
        d="M14 20l3 4 3-3 2 4 3-4 3 3 3-4 3 5-6-8Q22 12 14 20Z"
        fill={WASHI3}
        stroke={c.main}
        strokeWidth="1.2"
        strokeLinejoin="round"
      />
      <path d="M12 32l-4 5M18 30l-3 7M27 30l3 7M33 32l4 5M22 28v9" stroke={c.fine} {...f} />
      <path d="M2 37h40" stroke={c.main} strokeWidth="1.8" strokeLinecap="round" />
      <circle cx="36" cy="10" r="3" fill={c.accent} stroke={c.main} strokeWidth="1" />
    </g>
  )
]

export function StationTile({
  index,
  state
}: {
  index: number
  state: StationState
}): React.JSX.Element {
  const locked = state === 'next' || state === 'ahead'
  const tone = STATION_TONES[index % STATION_TONES.length]
  const bg = locked ? '#EFE4CC' : TONE_FILL[tone]
  const line = locked ? '#7A7468' : INK
  const ink: Ink = locked
    ? { main: line, fine: line, fill: 'none', accent: 'none', deep: 'none', reached: false }
    : {
        main: INK,
        fine: INK,
        fill: WASHI3,
        accent: tone === 'shu' ? '#E7B28E' : SHU,
        deep: tone === 'matsu' ? MATSU_DEEP : tone === 'prussian' ? PRUS : TILE,
        reached: true
      }
  return (
    <svg className="uk-stile" viewBox="0 0 44 44" aria-hidden="true" focusable="false">
      <rect
        x="2"
        y="2"
        width="40"
        height="40"
        rx="3"
        fill={bg}
        stroke={line}
        strokeWidth="2.2"
        strokeDasharray={locked ? '3 3' : undefined}
      />
      {locked ? null : (
        <rect
          x="4.6"
          y="4.6"
          width="34.8"
          height="34.8"
          rx="1.6"
          fill="none"
          stroke={WASHI3}
          strokeWidth=".7"
          opacity=".7"
        />
      )}
      {DRAWS[index % DRAWS.length](ink)}
    </svg>
  )
}
