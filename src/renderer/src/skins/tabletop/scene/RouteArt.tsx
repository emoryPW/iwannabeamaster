// The route plate (the `tabletop.route` ArtSlot falls back to it): a long engraved strip behind the rank shields.
// A far range with lee-side strokes, a river with a bridge, rolling fields in stripes, a coast with stippled shallows
// and small groves. It is washed pale so the ink of the shields and their labels stays the loudest thing on the page.
import { inkRng, stipple } from '../../_kit/ink'
import { LEATHER_DK } from './palette'
import {
  broadleaf,
  pine,
  polyPath,
  ridgeLine,
  ridgePoints,
  ridgeShade,
  tufts,
  type Tree
} from './terrain'

const W = 2048
const H = 320
const FAR = ridgePoints(61, 104, 60, 26, W)
const MID = ridgePoints(73, 150, 26, 22, W)
const FAR_D = polyPath(FAR, 190)
const MID_D = polyPath(MID, 230)
const FIELDS = (() => {
  const rnd = inkRng(77)
  let d = ''
  for (let i = 0; i < 26; i++) {
    const x = 40 + rnd() * (W - 160)
    const y = 168 + rnd() * 60
    const w = 40 + rnd() * 70
    const h = 8 + rnd() * 10
    for (let k = 0; k <= h; k += 2.4) d += `M${x.toFixed(1)} ${(y + k).toFixed(1)}h${w.toFixed(1)}`
  }
  return d
})()
const GROVES: Tree[] = (() => {
  const rnd = inkRng(81)
  const out: Tree[] = []
  for (let i = 0; i < 60; i++) {
    const x = rnd() * W
    const y = 150 + rnd() * 90
    out.push(
      rnd() < 0.62
        ? pine(x, y, 14 + rnd() * 14, 500 + i)
        : broadleaf(x, y, 14 + rnd() * 10, 600 + i)
    )
  }
  return out
})()
const RIVER = `M${W * 0.3} 120C${W * 0.32} 160 ${W * 0.28} 190 ${W * 0.31} 236S${W * 0.33} 300 ${W * 0.3} 330`
const RIVER2 = `M${W * 0.8} 118C${W * 0.77} 150 ${W * 0.82} 190 ${W * 0.79} 236S${W * 0.78} 300 ${W * 0.8} 330`

export function RouteArt(): React.JSX.Element {
  return (
    <svg
      className="tt-route-svg"
      viewBox={`0 0 ${W} ${H}`}
      preserveAspectRatio="xMidYMid slice"
      aria-hidden="true"
      focusable="false"
    >
      <defs>
        <linearGradient id="tt-route-wash" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#D5DAD0" />
          <stop offset=".42" stopColor="#E6E1C8" />
          <stop offset="1" stopColor="#CFD3AE" />
        </linearGradient>
        <clipPath id="tt-route-far">
          <path d={FAR_D} />
        </clipPath>
      </defs>
      <rect width={W} height={H} fill="url(#tt-route-wash)" />
      <path d={FAR_D} fill="#B9BDB9" opacity=".7" />
      <g clipPath="url(#tt-route-far)">
        <path
          d={ridgeShade(FAR, 190, 4, 4.2)}
          stroke="#6B7078"
          strokeWidth="0.8"
          opacity=".5"
          fill="none"
        />
      </g>
      <path
        d={ridgeLine(FAR)}
        fill="none"
        stroke="#4A4F5A"
        strokeWidth="1.2"
        opacity=".6"
        strokeLinejoin="round"
      />
      <path d={MID_D} fill="#C9D0B0" opacity=".85" />
      <path d={ridgeLine(MID)} fill="none" stroke="#5B6B4C" strokeWidth="1" opacity=".6" />
      <path d={FIELDS} stroke="#7B8C5C" strokeWidth="1" opacity=".5" />
      <path
        d={RIVER}
        fill="none"
        stroke="#9DBFC0"
        strokeWidth="14"
        opacity=".7"
        strokeLinecap="round"
      />
      <path
        d={RIVER}
        fill="none"
        stroke="#4F6E78"
        strokeWidth="1"
        opacity=".6"
        transform="translate(-7 0)"
      />
      <path
        d={RIVER}
        fill="none"
        stroke="#4F6E78"
        strokeWidth="1"
        opacity=".6"
        transform="translate(7 0)"
      />
      <path
        d={RIVER2}
        fill="none"
        stroke="#9DBFC0"
        strokeWidth="14"
        opacity=".7"
        strokeLinecap="round"
      />
      <path
        d={RIVER2}
        fill="none"
        stroke="#4F6E78"
        strokeWidth="1"
        opacity=".6"
        transform="translate(-7 0)"
      />
      <path
        d={RIVER2}
        fill="none"
        stroke="#4F6E78"
        strokeWidth="1"
        opacity=".6"
        transform="translate(7 0)"
      />
      <path
        d={stipple({ x: 0, y: 232, w: W, h: 80 }, { count: 520, r: [0.4, 0.9], seed: 91 })}
        fill="#7B8C5C"
        opacity=".45"
      />
      {GROVES.map((t, i) => (
        <g key={i} opacity=".72">
          <path d={t.trunk} fill={LEATHER_DK} />
          <path
            d={t.body}
            fill="#8FA27C"
            stroke="#3B5240"
            strokeWidth="0.7"
            strokeLinejoin="round"
          />
          <path d={t.rim} fill="none" stroke="#E9F0D8" strokeWidth="0.6" opacity=".7" />
        </g>
      ))}
      <path
        d={tufts({ x: 0, y: 236, w: W, h: 70 }, 220, 95)}
        stroke="#4F6A45"
        strokeWidth="0.8"
        opacity=".55"
        fill="none"
        strokeLinecap="round"
      />
      {[W * 0.3, W * 0.8].map((x) => (
        <g key={x} transform={`translate(${x - 30} 184)`} opacity=".8">
          <path d="M0 22Q30-4 60 22" fill="none" stroke="#5C5648" strokeWidth="5" />
          <path d="M0 22Q30-4 60 22" fill="none" stroke="#D8C9A5" strokeWidth="3" />
          <path d="M8 18v8M20 10v16M32 8v18M44 10v16M54 18v8" stroke="#5C5648" strokeWidth="0.7" />
        </g>
      ))}
    </svg>
  )
}
