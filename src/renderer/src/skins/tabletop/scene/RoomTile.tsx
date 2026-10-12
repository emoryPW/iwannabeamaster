// A dungeon room tile (54 x 54): a stone-block floor with the room's glyph inked on it. Reached rooms are forest green,
// the current one polished brass in an oxblood dashed frame, rooms ahead dark stone with a pale glyph.
import { ROOM_GLYPHS, type RoomGlyph, type RoomState } from '../model'
import { BRASS, FOREST, INK, OXBLOOD, PARCH } from './palette'

const GLYPH: Readonly<Record<RoomGlyph, string>> = {
  camp: 'M3 20L12 4l9 16zM9 20l3-7 3 7',
  torch: 'M12 21V12M9 12h6l-1-4M10 8c-1-2 1-4 2-6 1 2 3 4 2 6',
  door: 'M6 21V9q0-6 6-6t6 6v12zM14.5 14h.01',
  anvil: 'M3 8h15q3 0 3 3h-7l-1 3v3h4v3H7v-3h4v-3l-1-3H3z',
  lantern: 'M9 4h6M12 4v2M8 8h8l1 10H7zM9 21h6M12 10v5',
  stairs: 'M3 20h6v-5h5v-5h5V5h2',
  chest: 'M4 10h16v10H4zM4 14h16M4 10q0-6 8-6t8 6M11 14v3h2v-3',
  mask: 'M4 6q8-4 16 0v6q0 6-8 9-8-3-8-9zM7.5 10l3 1.4M16.5 10l-3 1.4M9 16q3 2 6 0',
  pickaxe: 'M3 11Q12 0 21 11l-2.4.8Q12 6 5.4 11.8zM12 6.5V21',
  crown: 'M4 18L3 7l5 5 4-7 4 7 5-5-1 11z',
  star: 'M12 2l3 7 7 .5-5 5 1.5 7L12 18l-6.5 3.5L7 14.5 2 9.5 9 9z',
  trophy: 'M7 4h10v6q0 5-5 5t-5-5zM12 15v4M8 21h8M7 6H4q0 5 3 5M17 6h3q0 5-3 5'
}

export function RoomTile({ index, state }: { index: number; state: RoomState }): React.JSX.Element {
  const locked = state === 'next' || state === 'ahead'
  const current = state === 'current'
  const fill = current ? BRASS : locked ? '#4A3A2E' : FOREST
  const glyph = ROOM_GLYPHS[index % ROOM_GLYPHS.length]
  const ink = current ? INK : PARCH
  const mortar = current ? 'rgba(43,30,22,.35)' : 'rgba(234,217,181,.22)'
  return (
    <svg className="tt-room-tile" viewBox="0 0 54 54" aria-hidden="true" focusable="false">
      <rect x="2" y="2" width="50" height="50" rx="4" fill={fill} stroke={INK} strokeWidth="2.5" />
      <g stroke={mortar} strokeWidth="1" fill="none">
        <path d="M3 14H51M3 27H51M3 40H51M16 3V14M38 3V14M27 14V27M9 14V27M45 14V27M16 27V40M38 27V40M27 40V51M9 40V51M45 40V51" />
      </g>
      {current ? (
        <rect
          x="2"
          y="2"
          width="50"
          height="50"
          rx="4"
          fill="none"
          stroke={OXBLOOD}
          strokeWidth="2"
          strokeDasharray="4 3"
        />
      ) : null}
      <g
        transform="translate(11 11) scale(1.33)"
        fill="none"
        stroke={ink}
        strokeWidth="1.7"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <path d={GLYPH[glyph]} />
      </g>
    </svg>
  )
}
