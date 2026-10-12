// Hand-drawn SVG pieces of the tabletop celebration stage, ported from the approved mockup (d20, room glyphs, pawn).
// Every colour is a skin variable, so no redraw is needed on a skin switch. All pieces are decorative.

export const K = {
  paper: 'var(--paper-raised)',
  map: 'var(--paper-sunken)',
  mute: 'var(--paper-mute)',
  dk: 'var(--paper-dk)',
  ink: 'var(--ink)',
  ink2: 'var(--ink-2)',
  oxblood: 'var(--oxblood)',
  wax: 'var(--wax)',
  forest: 'var(--forest)',
  leather: 'var(--leather)',
  brass: 'var(--brass)',
  brassLt: 'var(--brass-lt)',
  amber: 'var(--amber)',
  plum: 'var(--plum)',
  cream: 'var(--parchment-lt)',
  walnut: 'var(--walnut)'
} as const

/** The tile colour of each of the 12 rooms (the dungeon route of RankTrack). */
export const ROOM_BG = [
  K.forest,
  K.leather,
  K.plum,
  K.oxblood,
  K.leather,
  K.forest,
  K.plum,
  K.oxblood,
  K.forest,
  K.leather,
  K.plum,
  K.oxblood
] as const

/** The room glyphs, 24 x 24 box: tent, torch, door, anvil, lantern, stairs, chest, skull, sword, crown, star, grail. */
const ROOM_PATHS = [
  'M3 20L12 4l9 16zM9 20l3-7 3 7',
  'M12 21V12M9 12h6l-1-4M10 8c-1-2 1-4 2-6 1 2 3 4 2 6',
  'M6 21V9q0-6 6-6t6 6v12zM14.5 14h.01',
  'M3 8h15q3 0 3 3h-7l-1 3v3h4v3H7v-3h4v-3l-1-3H3z',
  'M9 4h6M12 4v2M8 8h8l1 10H7zM9 21h6M12 10v5',
  'M3 20h6v-5h5v-5h5V5h2',
  'M4 10h16v10H4zM4 14h16M4 10q0-6 8-6t8 6M11 14v3h2v-3',
  'M6 13q-1-9 6-9t6 9v2h-3v4H9v-4H6zM9.5 11.5h.01M14.5 11.5h.01',
  'M5 19L17 7M14 4l6 6M3 21l3-3M8 16l2 2',
  'M4 18L3 7l5 5 4-7 4 7 5-5-1 11z',
  'M12 2l3 7 7 .5-5 5 1.5 7L12 18l-6.5 3.5L7 14.5 2 9.5 9 9z',
  'M7 4h10v6q0 5-5 5t-5-5zM12 15v4M8 21h8M7 6H4q0 5 3 5M17 6h3q0 5-3 5'
] as const

/** A dungeon room tile, drawn at 44 units. Place and scale it with a parent transform. */
export function RoomTile({ index }: { index: number }): React.JSX.Element {
  const i = Math.max(0, Math.min(11, Math.floor(index)))
  return (
    <g data-testid="celebration-tile">
      <rect
        x="2"
        y="2"
        width="40"
        height="40"
        rx="3"
        fill={ROOM_BG[i]}
        stroke={K.ink}
        strokeWidth="2.4"
      />
      <rect
        x="5"
        y="5"
        width="34"
        height="34"
        rx="1.5"
        fill="none"
        stroke={K.brass}
        strokeWidth="1"
        opacity=".8"
      />
      <g transform="translate(7.5 7.5) scale(1.25)">
        <path
          d={ROOM_PATHS[i]}
          fill="none"
          stroke={K.cream}
          strokeWidth="1.7"
          strokeLinejoin="round"
          strokeLinecap="round"
        />
      </g>
    </g>
  )
}

/** The hero token: a lacquered pawn with a brass collar, feet at y = 0, about 46 units tall. */
export function Hero({ pose = 'stand' }: { pose?: 'stand' | 'cheer' }): React.JSX.Element {
  return (
    <g data-testid="celebration-hero">
      <ellipse cx="0" cy="-1" rx="15" ry="5" fill={K.ink} opacity=".3" />
      <path
        d="M-14 -3Q-14 -8 -9 -9H9Q14 -8 14 -3Z"
        fill={K.oxblood}
        stroke={K.ink}
        strokeWidth="2"
        strokeLinejoin="round"
      />
      <path
        d="M-6 -9Q-5 -22 -3 -28H3Q5 -22 6 -9Z"
        fill={K.wax}
        stroke={K.ink}
        strokeWidth="2"
        strokeLinejoin="round"
      />
      <path d="M-9 -27H9" stroke={K.brass} strokeWidth="4" strokeLinecap="round" />
      <path d="M-9 -27H9" stroke={K.ink} strokeWidth="1" strokeLinecap="round" />
      <circle cx="0" cy="-36" r="9" fill={K.wax} stroke={K.ink} strokeWidth="2" />
      <path d="M-5 -39Q-3 -43 1 -42" fill="none" stroke={K.cream} strokeWidth="1.6" opacity=".6" />
      {pose === 'cheer' && (
        <path
          d="M10 -30L20 -46M20 -46l-5 1M20 -46l-1 5"
          fill="none"
          stroke={K.ink}
          strokeWidth="2.2"
          strokeLinecap="round"
        />
      )}
    </g>
  )
}

/** A wax seal: oxblood disc, brass hairline ring, a number. Drawn around (0, 0), radius 22. */
export function WaxSeal({
  text,
  gold = false
}: {
  text: string
  gold?: boolean
}): React.JSX.Element {
  return (
    <g data-testid="celebration-seal">
      <circle r="22" fill={gold ? K.brassLt : K.oxblood} stroke={K.ink} strokeWidth="2.5" />
      <circle
        r="17.5"
        fill="none"
        stroke={gold ? K.ink : K.brass}
        strokeWidth="1.4"
        opacity=".85"
      />
      <text
        y="6"
        textAnchor="middle"
        fontSize="17"
        fontWeight="700"
        fill={gold ? K.ink : K.cream}
        style={{ fontFamily: 'var(--font-num, serif)' }}
      >
        {text}
      </text>
    </g>
  )
}

/** The natural-20 die, a brass-edged oxblood icosahedron seen face-on, centred on (0, 0), about 60 wide. */
export function D20(): React.JSX.Element {
  return (
    <g data-testid="celebration-d20">
      <path
        d="M0-30l26 15v30L0 30-26 15v-30z"
        fill={K.oxblood}
        stroke={K.brass}
        strokeWidth="3"
        strokeLinejoin="round"
      />
      <path
        d="M0-30L-12 6h24zM-26-15L-12 6M26-15L12 6M-26 15L-12 6M26 15L12 6M-12 6L0 30M12 6L0 30"
        fill="none"
        stroke={K.brass}
        strokeWidth="1.5"
        strokeLinejoin="round"
      />
      <text
        x="0"
        y="2.5"
        textAnchor="middle"
        fontSize="11"
        fontWeight="700"
        fill="#f3d98a"
        style={{ fontFamily: 'var(--font-num, serif)' }}
      >
        20
      </text>
    </g>
  )
}

/** The brass stamp seen from the side: knob, neck and a broad foot. Foot bottom on y = 0, centred on x = 0. */
export function Stamp(): React.JSX.Element {
  return (
    <g data-testid="celebration-stamp">
      <path d="M-5 -58h10v22h-10z" fill={K.leather} stroke={K.ink} strokeWidth="2" />
      <ellipse cx="0" cy="-60" rx="13" ry="7" fill={K.leather} stroke={K.ink} strokeWidth="2" />
      <path d="M-8 -36h16l6 20h-28z" fill={K.brass} stroke={K.ink} strokeWidth="2" />
      <path d="M-22 -16h44v16h-44z" fill={K.brassLt} stroke={K.ink} strokeWidth="2" />
      <path d="M-18 -9h36" stroke={K.ink} strokeWidth="1.2" opacity=".5" />
    </g>
  )
}

/** A crown with jewels, base on y = 0, about 56 wide, centred on x = 0. */
export function Crown(): React.JSX.Element {
  return (
    <g data-testid="celebration-crown">
      <path
        d="M-28 0L-32 -34-15 -18 0 -42 15 -18 32 -34 28 0z"
        fill={K.brass}
        stroke={K.ink}
        strokeWidth="2.5"
        strokeLinejoin="round"
      />
      <path d="M-28 -8H28" stroke={K.ink} strokeWidth="1.5" opacity=".6" />
      <circle cx="0" cy="-26" r="4" fill={K.oxblood} stroke={K.ink} strokeWidth="1.5" />
      <circle cx="-17" cy="-12" r="3" fill={K.forest} stroke={K.ink} strokeWidth="1.2" />
      <circle cx="17" cy="-12" r="3" fill={K.forest} stroke={K.ink} strokeWidth="1.2" />
      <circle cx="0" cy="-45" r="3.4" fill={K.brassLt} stroke={K.ink} strokeWidth="1.4" />
      <circle cx="-32" cy="-36" r="3" fill={K.brassLt} stroke={K.ink} strokeWidth="1.4" />
      <circle cx="32" cy="-36" r="3" fill={K.brassLt} stroke={K.ink} strokeWidth="1.4" />
    </g>
  )
}

/** A torch on a bracket: flame above a haft, base on y = 0, about 56 tall. */
export function Torch({ lit, gold }: { lit: boolean; gold: boolean }): React.JSX.Element {
  return (
    <g data-testid="celebration-torch" data-lit={lit || undefined}>
      <path d="M-4 -26h8l2 26h-12z" fill={K.leather} stroke={K.ink} strokeWidth="2" />
      <path d="M-9 -28h18l-2 6h-14z" fill={K.brass} stroke={K.ink} strokeWidth="2" />
      {lit && (
        <g className="tt-flame">
          <path
            d="M0 -58C-8 -48-10 -40-6 -33-3 -29 3 -29 6 -33 10 -40 6 -48 0 -58z"
            fill={gold ? K.brassLt : K.amber}
            stroke={K.ink}
            strokeWidth="2"
            strokeLinejoin="round"
          />
          <path d="M0 -44C-3 -39-3 -35 0 -33 3 -35 3 -39 0 -44z" fill={K.cream} opacity=".85" />
        </g>
      )}
    </g>
  )
}

/** The camp tent: base on y = 0, centred on x = 0. */
export function Tent(): React.JSX.Element {
  return (
    <g>
      <path
        d="M-40 0L0 -62 40 0z"
        fill={K.leather}
        stroke={K.ink}
        strokeWidth="2.5"
        strokeLinejoin="round"
      />
      <path
        d="M-12 0L0 -26 12 0z"
        fill={K.walnut}
        stroke={K.ink}
        strokeWidth="2"
        strokeLinejoin="round"
      />
      <path d="M0 -62V-72 M0 -72l12 4-12 4" fill="none" stroke={K.ink} strokeWidth="2" />
      <path d="M0 -72l12 4-12 4z" fill={K.wax} stroke={K.ink} strokeWidth="1.4" />
    </g>
  )
}

/** A fir tree: three boughs on a trunk. Base on y = 0. */
export function Tree(): React.JSX.Element {
  return (
    <g>
      <path d="M0 0v-12" stroke={K.ink} strokeWidth="4" />
      <path
        d="M0 -50-14 -28h8L-18 -12h36L6 -28h8z"
        fill={K.forest}
        stroke={K.ink}
        strokeWidth="2"
        strokeLinejoin="round"
      />
    </g>
  )
}

/** The signpost of the camp. Base on y = 0. */
export function Signpost(): React.JSX.Element {
  return (
    <g>
      <path d="M0 0V-44" stroke={K.ink} strokeWidth="4" />
      <path
        d="M-24 -52h44l6 7-6 7h-44z"
        fill={K.mute}
        stroke={K.ink}
        strokeWidth="2"
        strokeLinejoin="round"
      />
      <path d="M-16 -45h28" stroke={K.ink} strokeWidth="2" />
    </g>
  )
}

/** The parchment map every stage is drawn on: faded contours, a dashed border and a compass in the corner. */
export function MapBackdrop(): React.JSX.Element {
  return (
    <g>
      <defs>
        <linearGradient id="ttc-map" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="var(--paper-raised)" />
          <stop offset="1" stopColor="var(--paper-mute)" />
        </linearGradient>
      </defs>
      <rect width="360" height="200" fill="url(#ttc-map)" />
      <g fill="none" stroke={K.dk} strokeWidth="1.4" opacity=".7">
        <path d="M-10 128Q60 96 130 120T260 108 370 130" />
        <path d="M-10 146Q70 118 140 138T270 128 370 148" />
        <path d="M40 40Q90 20 130 44T200 40" />
      </g>
      <rect
        x="6"
        y="6"
        width="348"
        height="188"
        fill="none"
        stroke={K.leather}
        strokeWidth="1.2"
        strokeDasharray="4 4"
        opacity=".55"
      />
      <g transform="translate(36 164)" opacity=".8">
        <circle r="16" fill="none" stroke={K.leather} strokeWidth="1.2" />
        <path d="M0-15L3 0 0 15-3 0z" fill={K.oxblood} stroke={K.ink} strokeWidth="1" />
        <path d="M-15 0L0-3 15 0 0 3z" fill={K.forest} stroke={K.ink} strokeWidth="1" />
      </g>
    </g>
  )
}

/** The ground strip the camp scenes stand on (y 150 to 200). */
export function Ground(): React.JSX.Element {
  return (
    <g>
      <rect y="150" width="360" height="50" fill={K.forest} opacity=".28" />
      <path d="M0 168H360" stroke={K.ink} strokeWidth="2.5" />
      <path
        d="M20 184h26M84 188h30M156 184h22M232 188h34M310 184h28"
        stroke={K.ink2}
        strokeWidth="1.6"
        strokeLinecap="round"
        opacity=".5"
      />
    </g>
  )
}
