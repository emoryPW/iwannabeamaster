// The twelve rank-card illustrations: one small landscape per rank (a tent in a meadow, a signpost on a road, paw prints
// in the snow, an anvil in forge light, a hero's crest, a sunlit range, a boat at sea, a pine wood, a castle on a hill, a
// gemstone in a cave, a star over the night, a crown on a cushion). Each is drawn on a 60 x 40 window with its own sky,
// ground and subject, with fine 0.7 px linework; the card's rim and state (locked, next, current) are CSS around it.
import { hatch } from '../../_kit/ink'
import type { CardGlyph } from '../model'
import { CREAM, GOLD, INK, WOOD } from './palette'

const L = {
  fill: 'none',
  stroke: INK,
  strokeWidth: 0.7,
  strokeLinecap: 'round',
  strokeLinejoin: 'round'
} as const
const O = { stroke: INK, strokeWidth: 0.7, strokeLinejoin: 'round' } as const

function Sky({ a, b }: { a: string; b: string }): React.JSX.Element {
  return (
    <>
      <rect width="60" height="40" fill={a} />
      <path d="M0 0h60v22q-30 8-60 0z" fill={b} opacity=".55" />
    </>
  )
}

const GRASS = hatch({ x: 0, y: 30, w: 60, h: 10 }, { angle: 80, gap: 2.4, breakup: 0.5, seed: 3 })

function Scene({ name }: { name: CardGlyph }): React.JSX.Element {
  switch (name) {
    case 'tent':
      return (
        <g>
          <Sky a="#F0B9A0" b="#F7DDB0" />
          <circle cx="47" cy="10" r="4" fill="#FFF0B8" />
          <path d="M0 28q14-6 26-2t34 0v14H0z" fill="#7DB08A" />
          <path d={GRASS} stroke="#4C8F70" strokeWidth=".5" fill="none" />
          <path d="M14 33L30 11l16 22z" fill="#CF6A58" {...O} />
          <path d="M30 11l16 22H36z" fill="#A04A3C" opacity=".6" />
          <path d="M30 14L25 33h10z" fill="#2B2432" />
          <path d="M30 11V7l5 1.500-5 1.500" fill={GOLD} {...O} />
          <path d="M10 33h40" {...L} />
        </g>
      )
    case 'sign':
      return (
        <g>
          <Sky a="#D9C8A0" b="#F4E4B8" />
          <path d="M0 26q20-6 60 0v14H0z" fill="#C9B07A" />
          <path
            d="M18 40q10-12 12-14M42 40Q36 30 34 26"
            stroke="#9A8250"
            strokeWidth="1.200"
            fill="none"
          />
          <rect x="29" y="12" width="2.600" height="22" fill={WOOD} {...O} />
          <path d="M16 11h22l4 3-4 3H16z" fill="#E2C16F" {...O} />
          <path d="M44 20H26l-4 3 4 3h18z" fill="#62B3AE" {...O} />
          <path d="M20 14h14M28 23h12" {...L} strokeWidth=".4" />
        </g>
      )
    case 'paw':
      return (
        <g>
          <Sky a="#B7D2DA" b="#E4EFF1" />
          <path d="M0 24q16-5 30-1t30-1v18H0z" fill="#F4F8F8" />
          <path d="M0 30q20-4 60 0M0 35q24-3 60 0" stroke="#B5CBD3" strokeWidth=".6" fill="none" />
          {[
            [16, 33, 0.9],
            [27, 28, 0.8],
            [37, 32, 0.9],
            [47, 26, 0.8]
          ].map(([x, y, s]) => (
            <g key={`${x}`} fill="#6A7F8A" transform={`translate(${x} ${y}) scale(${s})`}>
              <ellipse cx="0" cy="1.500" rx="2.800" ry="2.200" />
              <circle cx="-3" cy="-1.800" r=".95" />
              <circle cx="-1" cy="-3.100" r=".95" />
              <circle cx="1.300" cy="-3.100" r=".95" />
              <circle cx="3.200" cy="-1.800" r=".95" />
            </g>
          ))}
          <path d="M6 12l2-3 2 3zM50 8l2-3 2 3z" fill="#fff" opacity=".8" />
        </g>
      )
    case 'anvil':
      return (
        <g>
          <rect width="60" height="40" fill="#3A2F3C" />
          <circle cx="30" cy="24" r="18" fill="#E3905A" opacity=".35" />
          <path d="M0 33h60v7H0z" fill="#241D28" />
          <path d="M16 20h26c0 5-4 7-9 7v4h5v3H20v-3h5v-4c-6 0-9-2-9-7z" fill="#7D8896" {...O} />
          <path d="M16 20h26" stroke="#E8EEF4" strokeWidth=".8" />
          <path d="M20 20l-6-2h-3" stroke="#7D8896" strokeWidth="2" fill="none" />
          <path
            d="M38 12l2-4M44 14l3-3M33 9l1-4"
            stroke="#FFD27A"
            strokeWidth=".9"
            strokeLinecap="round"
          />
          <circle cx="46" cy="10" r=".8" fill="#FFD27A" />
        </g>
      )
    case 'hero':
      return (
        <g>
          <Sky a="#A798CC" b="#E0D3F1" />
          <circle cx="44" cy="11" r="5" fill="#F7F3E8" opacity=".7" />
          <path d="M10 40c0-9 7-12 20-12s20 3 20 12z" fill="#A9B3C0" {...O} />
          <path d="M26 28h8l-1 5h-6z" fill="#EBBB93" {...O} />
          <circle cx="30" cy="20" r="7" fill="#EBBB93" {...O} />
          <path d="M23 19a7 7 0 0 1 14 0c-3-3-6-4-7-4s-4 1-7 4z" fill="#7D8896" />
          <path d="M24 13l1-5 3 3 2-4 2 4 3-3 1 5z" fill="#E2C16F" {...O} />
          <circle cx="27.500" cy="21" r=".7" fill={INK} />
          <circle cx="32.500" cy="21" r=".7" fill={INK} />
          <path d="M28.500 24q1.500 1 3 0" {...L} />
        </g>
      )
    case 'sun':
      return (
        <g>
          <Sky a="#F6C98B" b="#FBE8B8" />
          <circle cx="40" cy="14" r="7" fill="#FFF0B8" />
          <path
            d="M40 3v3M29 14h3M48 14h3M32 6l2 2M48 6l-2 2"
            stroke="#E9B24F"
            strokeWidth=".8"
            strokeLinecap="round"
          />
          <path d="M0 32l12-14 8 9 10-16 12 20 8-8 10 11v6H0z" fill="#8FA6C0" />
          <path d="M30 11l-5 8 3-1 2 3 2-3 3 1z" fill={CREAM} />
          <path d="M0 34q15-6 30-1t30-2v9H0z" fill="#6AA476" />
          <path d="M0 32l12-14 8 9 10-16 12 20 8-8 10 11" {...L} strokeWidth=".5" opacity=".6" />
        </g>
      )
    case 'boat':
      return (
        <g>
          <Sky a="#8FC4D0" b="#E8F2EC" />
          <circle cx="12" cy="9" r="3" fill="#FFF0B8" />
          <rect y="24" width="60" height="16" fill="#3F7FA0" />
          <path
            d="M0 27q5-2 10 0t10 0 10 0 10 0 10 0 10 0M0 32q5-2 10 0t10 0 10 0 10 0 10 0 10 0"
            stroke="#B9E0EA"
            strokeWidth=".6"
            fill="none"
          />
          <path d="M29 6v18" stroke={WOOD} strokeWidth=".9" />
          <path d="M30 7q11 5 13 15H30z" fill="#F7F3E8" {...O} />
          <path d="M28 10Q22 15 20 22h8z" fill="#E7DCC0" {...O} />
          <path d="M16 24h28l-4 6H20z" fill="#CF6A58" {...O} />
        </g>
      )
    case 'tree':
      return (
        <g>
          <Sky a="#9CCFB4" b="#E1F0D8" />
          <path d="M0 28q20-6 60 0v12H0z" fill="#4C8F70" />
          {[
            [12, 7, 17],
            [22, 9, 26],
            [34, 11, 33],
            [46, 8, 22]
          ].map(([x, w, h]) => (
            <g key={`${x}`}>
              <path
                d={`M${x} ${34 - h}L${x + w} ${33 - h * 0.15}H${x - w}z M${x} ${34 - h * 0.62}L${x + w * 1.2} ${34}H${x - w * 1.2}z`}
                fill="#2F6A55"
                {...O}
              />
              <path
                d={`M${x} ${34 - h * 0.92}L${x - w * 0.5} ${32 - h * 0.3}`}
                stroke="#7FC3A0"
                strokeWidth=".5"
                fill="none"
              />
              <rect x={x - 0.8} y="33" width="1.600" height="4" fill={WOOD} />
            </g>
          ))}
        </g>
      )
    case 'castle':
      return (
        <g>
          <Sky a="#8EA7D0" b="#DDE5F2" />
          <path d="M0 30q18-10 34-4t26 0v14H0z" fill="#6AA476" />
          <path d="M16 36V17h5v-3h3v3h4v-3h3v3h4v-3h3v3h5v19z" fill="#D8D2C2" {...O} />
          <path d="M16 36V17h8v19z" fill="#B5AE9C" opacity=".6" />
          <path d="M28 36v-8a4 4 0 0 1 8 0v8z" fill="#3A3347" />
          <path d="M14 17l5-6 5 6zM38 17l5-6 5 6z" fill="#CF6A58" {...O} />
          <path d="M19 11V7l4 1-4 1.500" fill={GOLD} stroke="none" />
          <path d="M20 22h2M40 22h2M30 20h4" {...L} />
        </g>
      )
    case 'gem':
      return (
        <g>
          <rect width="60" height="40" fill="#2B3342" />
          <path d="M0 40V22l8 4 6-8 10 6 12-10 10 9 6-5 8 6v16z" fill="#3B4658" />
          <circle cx="30" cy="22" r="14" fill="#8FD7E8" opacity=".25" />
          <path d="M20 14h20l6 8-16 15L14 22z" fill="#8FD7E8" {...O} />
          <path
            d="M14 22h32M20 14l4 8 6 15M40 14l-4 8-6 15M24 22l6-8 6 8"
            {...L}
            strokeWidth=".5"
            stroke="#F7F3E8"
          />
          <path d="M22 16h6l-3 5z" fill="#fff" opacity=".6" />
          <path d="M8 8l1-2 1 2-2 0zM50 12l1-2 1 2z" fill="#FFF" />
        </g>
      )
    case 'star':
      return (
        <g>
          <rect width="60" height="40" fill="#272F55" />
          <rect y="22" width="60" height="18" fill="#3C3A68" opacity=".7" />
          <path d="M0 40V30l10-6 9 5 11-8 11 7 9-4 10 6v10z" fill="#1B2236" />
          {[
            [8, 8],
            [16, 17],
            [50, 6],
            [54, 18],
            [44, 12],
            [6, 20]
          ].map(([x, y]) => (
            <circle key={`${x}${y}`} cx={x} cy={y} r=".8" fill={CREAM} />
          ))}
          <path
            d="M30 4l3.200 7 7.600.8-5.700 5 1.700 7.500L30 20.600l-6.800 3.700 1.700-7.500-5.700-5 7.600-.8z"
            fill="#F6E27A"
            {...O}
          />
          <path d="M30 4l3.200 7M30 4l-3.200 7" {...L} strokeWidth=".4" />
        </g>
      )
    case 'crown':
      return (
        <g>
          <rect width="60" height="40" fill="#6B3550" />
          <path d="M0 40V28q30-8 60 0v12z" fill="#8F4A68" />
          <path d="M8 31q22-6 44 0l-4 7H12z" fill="#CF6A58" {...O} />
          <path d="M14 29l-2-14 7 6 5-9 5 9 7-6-2 14z" fill="#E2C16F" {...O} />
          <path d="M14 29h32v3H14z" fill="#B38C3E" {...O} />
          <circle cx="30" cy="12" r="1.600" fill="#CF6A58" stroke={INK} strokeWidth=".5" />
          <circle cx="19" cy="27" r="1.200" fill="#62B3AE" />
          <circle cx="30" cy="27" r="1.400" fill="#A798CC" />
          <circle cx="41" cy="27" r="1.200" fill="#62B3AE" />
          <path d="M16 20l2 6M44 20l-2 6" {...L} strokeWidth=".4" />
        </g>
      )
  }
}

/** One rank-card illustration as an svg (decorative); `className` sizes it to the card window. */
export function RankScene({
  name,
  className
}: {
  name: CardGlyph
  className?: string
}): React.JSX.Element {
  return (
    <svg
      className={className}
      viewBox="0 0 60 40"
      preserveAspectRatio="xMidYMid slice"
      aria-hidden="true"
      focusable="false"
    >
      <Scene name={name} />
    </svg>
  )
}
