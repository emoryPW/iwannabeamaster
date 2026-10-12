// The camp inset scenery (decorative, aria-hidden). It is always vector: the `tabletop.home` ArtSlot is the atlas map, and
// this is the small camp vignette set on it. Drawn in 700 x 360 units and shown through the crop in layout.ts: a dusk sky
// with a moon and engraved stars, two hatched ridges with snow, a walled hamlet across a lake, a road to the camp, rows
// of pines and broadleaf trees, a meadow, the red tent with its patch, ropes and pennant, a barrel, bedroll, d20 and
// lantern. The data-bearing campfire, woodpile and signpost post are CampLayer.
import { contour, inkRng, stipple } from '../../_kit/ink'
import { Props, Tent } from './CampProps'
import { VIEWBOX } from './layout'
import { INK, LEATHER_DK } from './palette'
import {
  broadleaf,
  hamlet,
  pine,
  polyPath,
  ridgeCaps,
  ridgeLine,
  ridgePoints,
  ridgeShade,
  tufts,
  type Tree
} from './terrain'

const FAR = ridgePoints(11, 178, 78, 15)
const NEAR = ridgePoints(23, 214, 46, 12)
const FAR_D = polyPath(FAR, 240)
const NEAR_D = polyPath(NEAR, 262)

const STARS: readonly (readonly [number, number, number])[] = [
  [52, 34, 3.2],
  [148, 62, 2],
  [262, 26, 3.6],
  [338, 70, 2],
  [420, 38, 3],
  [506, 84, 2],
  [596, 24, 2.6],
  [214, 104, 1.6],
  [468, 118, 1.6],
  [24, 112, 2],
  [684, 108, 2.2],
  [360, 16, 1.8],
  [90, 78, 1.6]
]
const sparkle = (x: number, y: number, s: number): string =>
  `M${x - s} ${y}h${s * 2}M${x} ${y - s}v${s * 2}M${x - s * 0.45} ${y - s * 0.45}l${s * 0.9} ${s * 0.9}M${x + s * 0.45} ${y - s * 0.45}l${-s * 0.9} ${s * 0.9}`
const STAR_D = STARS.map(([x, y, s]) => sparkle(x, y, s)).join('')
const STAR_DOTS = stipple({ x: 0, y: 0, w: 700, h: 150 }, { count: 90, r: [0.35, 0.8], seed: 5 })

const CLOUDS = [
  [30, 150, 90],
  [250, 134, 120],
  [470, 156, 100],
  [584, 128, 70]
]
  .map(([x, y, w]) => `M${x} ${y}q${w / 2} ${-9} ${w} 0q${-w / 2} ${4} ${-w} 0Z`)
  .join('')

const ROAD_L = contour(
  [
    { x: 118, y: 232 },
    { x: 150, y: 246 },
    { x: 214, y: 258 },
    { x: 268, y: 280 },
    { x: 300, y: 330 }
  ],
  { wobble: 1.6, step: 14, seed: 7 }
)
const ROAD_R = contour(
  [
    { x: 346, y: 330 },
    { x: 284, y: 276 },
    { x: 226, y: 253 },
    { x: 160, y: 243 },
    { x: 126, y: 232 }
  ],
  { wobble: 1.6, step: 14, seed: 9 }
)
const ROAD_D = `${ROAD_L}${ROAD_R.replace(/^M/, 'L')}Z`

const MID_TREES: Tree[] = []
const rr = inkRng(31)
for (let i = 0; i < 38; i++) {
  const x = 230 + rr() * 470
  const y = 240 + rr() * 22
  if (x > 355 && x < 540 && y > 252) continue
  MID_TREES.push(
    rr() < 0.7 ? pine(x, y, 16 + rr() * 16, 100 + i) : broadleaf(x, y, 16 + rr() * 12, 200 + i)
  )
}
const LEFT_TREES: Tree[] = []
for (let i = 0; i < 16; i++) {
  const x = 4 + rr() * 150
  LEFT_TREES.push(pine(x, 262 + rr() * 16, 14 + rr() * 18, 300 + i))
}
const FRONT: Tree[] = [
  pine(18, 360, 118, 401),
  pine(54, 352, 86, 402),
  pine(676, 356, 112, 403),
  pine(642, 360, 80, 404),
  pine(700, 340, 92, 405)
]
const HAM = hamlet(104, 224, 0.95)

function Trees({
  list,
  fill,
  rim,
  line
}: {
  list: Tree[]
  fill: string
  rim: string
  line: string
}): React.JSX.Element {
  return (
    <g>
      {list.map((t, i) => (
        <g key={i}>
          <path d={t.trunk} fill={LEATHER_DK} />
          <path d={t.body} fill={fill} stroke={line} strokeWidth="0.7" strokeLinejoin="round" />
          <path d={t.rim} fill="none" stroke={rim} strokeWidth="0.6" opacity=".7" />
        </g>
      ))}
    </g>
  )
}

export function BackdropArt(): React.JSX.Element {
  return (
    <svg
      className="tt-art-svg"
      viewBox={VIEWBOX}
      preserveAspectRatio="xMidYMid slice"
      aria-hidden="true"
      focusable="false"
    >
      <defs>
        <linearGradient id="tt-sky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#1f2a3d" />
          <stop offset=".34" stopColor="#3f4568" />
          <stop offset=".58" stopColor="#8a5f6b" />
          <stop offset=".78" stopColor="#d79a6a" />
          <stop offset="1" stopColor="#efc98a" />
        </linearGradient>
        <linearGradient id="tt-haze" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#efc98a" stopOpacity="0" />
          <stop offset="1" stopColor="#efc98a" stopOpacity=".55" />
        </linearGradient>
        <linearGradient id="tt-lake" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#7d8fa0" />
          <stop offset="1" stopColor="#3f5568" />
        </linearGradient>
        <linearGradient id="tt-meadow" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#4d6a3f" />
          <stop offset=".55" stopColor="#3f5a37" />
          <stop offset="1" stopColor="#4a4630" />
        </linearGradient>
        <radialGradient id="tt-moonglow">
          <stop offset="0" stopColor="#F7E8C4" stopOpacity=".5" />
          <stop offset="1" stopColor="#F7E8C4" stopOpacity="0" />
        </radialGradient>
        <clipPath id="tt-far-clip">
          <path d={FAR_D} />
        </clipPath>
        <clipPath id="tt-near-clip">
          <path d={NEAR_D} />
        </clipPath>
      </defs>

      {/* far: sky, stars, moon, cloud bands */}
      <rect width="700" height="360" fill="url(#tt-sky)" />
      <path d={STAR_DOTS} fill="#F7E8C4" opacity=".7" />
      <path d={STAR_D} stroke="#F7E8C4" strokeWidth="0.8" strokeLinecap="round" opacity=".85" />
      <circle cx="120" cy="100" r="56" fill="url(#tt-moonglow)" />
      <path
        d="M120 80A20 20 0 1 0 120 120A25 25 0 0 1 120 80Z"
        fill="#F7E8C4"
        stroke="#EFD9A0"
        strokeWidth="0.6"
      />
      <path
        d="M113 94q-3 6 0 12M116 90q-2 4-1 7"
        stroke="#C9B27A"
        strokeWidth="0.6"
        fill="none"
        opacity=".7"
      />
      <path d={CLOUDS} fill="#E8B88A" opacity=".28" />
      <path
        d={CLOUDS}
        fill="none"
        stroke="#F7E8C4"
        strokeWidth="0.6"
        opacity=".4"
        transform="translate(6 3)"
      />

      {/* far ridge with snow and engraved lee-side strokes */}
      <path d={FAR_D} fill="#5C607A" />
      <g clipPath="url(#tt-far-clip)">
        <path
          d={ridgeShade(FAR, 240, 3)}
          stroke="#33384F"
          strokeWidth="0.7"
          opacity=".75"
          fill="none"
        />
        <rect y="150" width="700" height="90" fill="url(#tt-haze)" />
      </g>
      <g clipPath="url(#tt-far-clip)">
        <path
          d={ridgeCaps(FAR, 52, 240)}
          fill="#F1E6C8"
          stroke="#8A8CA0"
          strokeWidth="0.5"
          strokeLinejoin="round"
        />
      </g>
      <path
        d={ridgeLine(FAR)}
        fill="none"
        stroke="#2B3046"
        strokeWidth="1.1"
        strokeLinejoin="round"
      />

      {/* middle: near ridge, lake, hamlet */}
      <path d={NEAR_D} fill="#4A5D62" />
      <g clipPath="url(#tt-near-clip)">
        <path
          d={ridgeShade(NEAR, 262, 8, 3.8)}
          stroke="#26383A"
          strokeWidth="0.6"
          opacity=".7"
          fill="none"
        />
        <rect y="190" width="700" height="72" fill="url(#tt-haze)" opacity=".7" />
      </g>
      <path d={ridgeLine(NEAR)} fill="none" stroke="#1F302F" strokeWidth="0.9" />
      <path
        d="M0 236q60-10 130-4t100 4q-40 12-110 14T0 250z"
        fill="url(#tt-lake)"
        stroke="#233a4a"
        strokeWidth="0.7"
      />
      <path
        d="M14 241h60M40 246h90M102 238h70M150 244h60"
        stroke="#C8D4D8"
        strokeWidth="0.6"
        opacity=".55"
      />
      <path d="M118 232l1 14M122 234l-1 10" stroke="#F7E8C4" strokeWidth="0.6" opacity=".4" />
      <path
        d="M62 226q40-14 100-6t110 22L0 266z"
        fill="#3F5A3C"
        stroke="#1F302F"
        strokeWidth="0.7"
        opacity=".0"
      />
      <path
        d="M52 232q50-14 110-4 20 3 32 8-40 4-80 2z"
        fill="#4D6A3F"
        stroke="#1F302F"
        strokeWidth="0.8"
      />
      <path d={HAM.walls} fill="#D8C9A5" stroke={INK} strokeWidth="0.7" strokeLinejoin="round" />
      <path d={HAM.roofs} fill="#9A3532" stroke={INK} strokeWidth="0.7" strokeLinejoin="round" />
      <path d={HAM.lines} fill="none" stroke={INK} strokeWidth="0.5" />
      <path d={HAM.lit} fill="#F5B83D" />
      <path
        d="M0 266q70-16 150-12t130 6q80-10 150-18t140 4q60 6 130 4v110H0z"
        fill="url(#tt-meadow)"
        stroke="#1F302F"
        strokeWidth="0.9"
      />

      {/* middle: the road and the woods */}
      <path
        d={ROAD_D}
        fill="#C9AE7A"
        stroke="#6B5A3A"
        strokeWidth="0.8"
        strokeLinejoin="round"
        opacity=".92"
      />
      <path
        d="M140 244q40 6 90 14M240 262q30 10 44 26"
        stroke="#8A7650"
        strokeWidth="0.6"
        strokeDasharray="3 4"
        fill="none"
      />
      <Trees list={LEFT_TREES} fill="#2F4C38" rim="#7FA27F" line="#1B2F22" />
      <Trees list={MID_TREES} fill="#365A40" rim="#8FB38C" line="#1B2F22" />
      <path
        d={stipple({ x: 220, y: 250, w: 480, h: 30 }, { count: 160, r: [0.4, 0.9], seed: 21 })}
        fill="#1B2F22"
        opacity=".55"
      />

      {/* near: meadow, tufts, stones */}
      <path
        d={tufts({ x: 4, y: 288, w: 690, h: 66 }, 120, 41)}
        fill="none"
        stroke="#2D4A2E"
        strokeWidth="0.8"
        strokeLinecap="round"
      />
      <path
        d={tufts({ x: 4, y: 300, w: 690, h: 54 }, 50, 43)}
        fill="none"
        stroke="#8AAE74"
        strokeWidth="0.7"
        strokeLinecap="round"
        opacity=".7"
      />
      <path
        d={stipple({ x: 4, y: 296, w: 690, h: 60 }, { count: 36, r: [0.7, 1.3], seed: 47 })}
        fill="#E3C8C0"
        opacity=".85"
      />
      <path
        d={stipple({ x: 4, y: 296, w: 690, h: 60 }, { count: 22, r: [0.7, 1.2], seed: 49 })}
        fill="#E8C86A"
        opacity=".85"
      />

      <Tent />
      <Props />
      <Trees list={FRONT} fill="#233E2C" rim="#6F9570" line="#12231A" />
    </svg>
  )
}
