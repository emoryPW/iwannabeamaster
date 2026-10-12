// A rank shield (54 x 54): twelve different heraldic subjects, each on a field shaped by its position (heater, round
// buckler or pointed lozenge). Reached ranks are forest green with a pale charge, the current rank is brass in an
// oxblood dashed rim, ranks ahead are engraved in ink on pale paper. The subject changes with the rank, not only the colour.
import type { ReactNode } from 'react'
import { ROOM_GLYPHS, type RoomGlyph, type RoomState } from '../model'
import { BRASS_LT, FOREST, INK, INK2, OXBLOOD, PAPER_DK, PARCH_LT } from './palette'

interface Ink {
  fill: string
  line: string
  hi: string
}

const SHAPE = [
  'M8 6h38v20q0 17-19 24Q8 43 8 26z',
  'M27 4a22 22 0 1 1 0 44a22 22 0 1 1 0-44z',
  'M27 3l20 14v18L27 51 7 35V17z'
] as const

function Charge({ glyph, c }: { glyph: RoomGlyph; c: Ink }): ReactNode {
  const s = { fill: c.fill, stroke: INK, strokeWidth: 1.3, strokeLinejoin: 'round' } as const
  const l = { fill: 'none', stroke: c.line, strokeWidth: 0.9, strokeLinecap: 'round' } as const
  switch (glyph) {
    case 'camp':
      return (
        <g>
          <path d="M-13 12L0-12l13 24z" {...s} />
          <path d="M0-12L4 12H-4z" fill={INK} />
          <path d="M-5 12l5-11 5 11" fill="none" stroke={c.hi} strokeWidth="1" />
          <path d="M0-12v-6l6 2-6 3" fill={c.hi} stroke={INK} strokeWidth="1" />
          <path d="M-16 12h32" stroke={INK} strokeWidth="1.4" strokeLinecap="round" />
          <path d="M-10-2L-4 8M-7-6L-2 4" {...l} />
        </g>
      )
    case 'torch':
      return (
        <g>
          <path d="M-2.4 -2h4.8l.8 17h-6.4z" {...s} />
          <path d="M-2 4h4M-2 9h4" {...l} />
          <path d="M-4 -2h8l-1.4-4h-5.2z" fill={c.hi} stroke={INK} strokeWidth="1.1" />
          <path d="M0-7c-6-4-5-9-1-14 0 4 3 5 4 4 2-3 1-6 0-8 7 4 8 12 3 17-1 2-3 3-6 1z" {...s} />
          <path d="M0-8c-3-2-2-5 0-8 1 2 3 3 3 5 0 2-1 3-3 3z" fill={c.hi} stroke="none" />
        </g>
      )
    case 'door':
      return (
        <g>
          <path d="M-11 14V-3q0-12 11-12T11-3V14z" {...s} />
          <path d="M0-14V14M-5.5-11V14M5.5-11V14" {...l} />
          <path d="M-11 4h22M-11-4h22" {...l} />
          <circle cx="5" cy="3" r="1.6" fill={c.hi} stroke={INK} strokeWidth="0.8" />
          <path d="M-14 14h28" stroke={INK} strokeWidth="1.4" strokeLinecap="round" />
        </g>
      )
    case 'anvil':
      return (
        <g>
          <path d="M-15-6h22q6 0 8 4l-8 3h-8l2 6v5h6v4h-20v-4h6v-5l2-6h-10q-4-1-0-7z" {...s} />
          <path d="M-12-4h18M-6 8h12" {...l} />
          <path
            d="M8-12l2-4M13-10l4-3M4-13l-1-4"
            stroke={c.hi}
            strokeWidth="1.1"
            strokeLinecap="round"
          />
        </g>
      )
    case 'lantern':
      return (
        <g>
          <path d="M-5-14q5-5 10 0" fill="none" stroke={INK} strokeWidth="1.3" />
          <path d="M-7-10h14l-2-4h-10z" {...s} />
          <path d="M-8-10h16l2 21h-20z" {...s} />
          <path d="M-5-8l-1 17M5-8l1 17M0-8v17" {...l} />
          <path d="M0 8c-3-3-1-6 0-9 2 3 3 6 0 9z" fill={c.hi} stroke={INK} strokeWidth="0.8" />
          <path d="M-10 11h20v3h-20z" fill={c.hi} stroke={INK} strokeWidth="1" />
        </g>
      )
    case 'stairs':
      return (
        <g>
          <path d="M-14 14v-6h7v-6h7v-6h7v-6h7V14z" {...s} />
          <path d="M-14 8h28M-7 2h21M0-4h14" {...l} />
          <path d="M13-14v-7l7 2.4-7 2.4" fill={c.hi} stroke={INK} strokeWidth="1" />
        </g>
      )
    case 'chest':
      return (
        <g>
          <path d="M-14 14V-1h28V14z" {...s} />
          <path d="M-14-1q0-13 14-13t14 13z" {...s} />
          <path d="M-14 4h28M-8-13V14M8-13V14" {...l} />
          <path d="M-3 0h6v6h-6z" fill={c.hi} stroke={INK} strokeWidth="1" />
          <circle cx="-11" cy="9" r="0.9" fill={INK} />
          <circle cx="11" cy="9" r="0.9" fill={INK} />
        </g>
      )
    case 'mask':
      return (
        <g>
          <path d="M-12-11q12-6 24 0v10q0 12-12 17-12-5-12-17z" {...s} />
          <path d="M-8-5q3-3 6 0q-3 2-6 0zM2-5q3-3 6 0q-3 2-6 0z" fill={INK} />
          <path
            d="M-6 4q6 7 12 0"
            fill="none"
            stroke={INK}
            strokeWidth="1.3"
            strokeLinecap="round"
          />
          <path d="M-11-8q-4 5-2 12M11-8q4 5 2 12" {...l} />
          <path d="M-10-12l-4-5M10-12l4-5" stroke={c.hi} strokeWidth="1.6" strokeLinecap="round" />
        </g>
      )
    case 'pickaxe':
      return (
        <g>
          <path d="M-16-3Q0-18 16-3l-3.4 1.2Q0-9 -12.6-1.8z" {...s} />
          <path d="M-1.8-8.6h3.6V15h-3.6z" {...s} />
          <path d="M0-6V13" {...l} />
          <path d="M-13-2l-3 3M13-2l3 3" stroke={INK} strokeWidth="1" />
        </g>
      )
    case 'crown':
      return (
        <g>
          <path d="M-14 11L-16-8l8 7 8-12 8 12 8-7-2 19z" {...s} />
          <path d="M-14 11h28v4h-28z" fill={c.hi} stroke={INK} strokeWidth="1.1" />
          <circle cx="-16" cy="-9" r="1.8" fill={c.hi} stroke={INK} strokeWidth="0.8" />
          <circle cx="0" cy="-13" r="1.8" fill={c.hi} stroke={INK} strokeWidth="0.8" />
          <circle cx="16" cy="-9" r="1.8" fill={c.hi} stroke={INK} strokeWidth="0.8" />
          <path d="M-8 5l8-6 8 6M0 11V0" {...l} />
        </g>
      )
    case 'star':
      return (
        <g>
          <path
            d="M0-16l4 9 10-4-5 9 10 4-10 4 5 9-10-4-4 9-4-9-10 4 5-9-10-4 10-4-5-9 10 4z"
            transform="scale(.9)"
            {...s}
          />
          <path d="M0-14V14M-14 0H14M-10-10L10 10M10-10L-10 10" {...l} />
          <circle r="3.4" fill={c.hi} stroke={INK} strokeWidth="1" />
        </g>
      )
    default:
      return (
        <g>
          <path d="M-9-14h18v9q0 10-9 12-9-2-9-12z" {...s} />
          <path
            d="M-9-11H-15q0 9 6 10M9-11H15q0 9-6 10"
            fill="none"
            stroke={INK}
            strokeWidth="1.4"
          />
          <path d="M0 8V13M-6 14h12v3h-12z" {...s} />
          <path d="M-5-10q-1 7 2 12" {...l} />
          <path d="M-3-5l3-3 3 3-3 3z" fill={c.hi} stroke={INK} strokeWidth="0.7" />
        </g>
      )
  }
}

export function RoomTile({ index, state }: { index: number; state: RoomState }): React.JSX.Element {
  const locked = state === 'next' || state === 'ahead'
  const current = state === 'current'
  const glyph = ROOM_GLYPHS[index % ROOM_GLYPHS.length]
  const field = current ? BRASS_LT : locked ? PAPER_DK : FOREST
  const c: Ink = current
    ? { fill: PARCH_LT, line: INK2, hi: OXBLOOD }
    : locked
      ? { fill: '#EFE3C8', line: INK2, hi: '#B08D4C' }
      : { fill: PARCH_LT, line: INK2, hi: BRASS_LT }
  const shape = SHAPE[index % 3]
  return (
    <svg className="tt-room-tile" viewBox="0 0 54 54" aria-hidden="true" focusable="false">
      <path d={shape} fill={field} stroke={INK} strokeWidth="2" strokeLinejoin="round" />
      <path
        d={shape}
        fill="none"
        stroke={current ? OXBLOOD : locked ? INK2 : BRASS_LT}
        strokeWidth="0.9"
        strokeDasharray={current ? '3 2.4' : undefined}
        transform="translate(27 27) scale(.86) translate(-27 -27)"
      />
      {locked ? null : (
        <path
          d="M10 10q17-6 34 0"
          fill="none"
          stroke="#fff"
          strokeOpacity=".35"
          strokeWidth="1.2"
          strokeLinecap="round"
        />
      )}
      <g transform="translate(27 26.5) scale(.82)">
        <Charge glyph={glyph} c={c} />
      </g>
    </svg>
  )
}
