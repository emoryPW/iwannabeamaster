// Hand-drawn SVG pieces of the ukiyo-e celebration stage, ported from the approved mockup (art.js).
// Every colour is a skin variable, so no redraw is needed on a skin switch. All pieces are decorative.

export const K = {
  washi: 'var(--washi)',
  window: 'var(--washi-window)',
  inset: 'var(--washi-inset)',
  ink: 'var(--sumi)',
  ink2: 'var(--sumi-soft)',
  shu: 'var(--shu)',
  shuDeep: 'var(--shu-deep)',
  ochre: 'var(--ochre)',
  matsu: 'var(--matsu)',
  sakura: 'var(--sakura)',
  prus: 'var(--prussian)',
  sand: 'var(--sand)'
} as const

/** The tile colour of each of the 12 stations (the Tokaido route of RankTrack). */
export const STATION_BG = [
  K.matsu,
  K.ochre,
  K.sakura,
  K.shu,
  K.ochre,
  K.matsu,
  K.prus,
  K.sakura,
  K.shu,
  K.ochre,
  K.matsu,
  K.shu
] as const

/** The station pictograms, 44 x 44 box: house, signpost, bridge, torii, inn, pine, boat, rice, castle, lantern, cloud, Fuji. */
const STATION_PATHS = [
  'M8 22 22 10l14 12z M12 22h20v12H12z M19 34v-8h6v8',
  'M22 8v28 M10 10h24v10H10z M14 15h16',
  'M6 30Q22 8 38 30 M6 30h32M12 30v6M32 30v6',
  'M8 12h28M11 18h22M14 12v24M30 12v24',
  'M6 18 22 8l16 10z M10 18h24v16H10z M14 18v8h6v-8 M24 24h6',
  'M22 6 12 18h6L9 28h8L8 36h28l-9-8h8L26 18h6z M22 36v4',
  'M22 6v24M22 8 34 26H22M20 12 11 26h9 M8 30h28l-4 6H12z',
  'M6 30a8 8 0 0 1 16 0M22 30a8 8 0 0 1 16 0M12 30a8 8 0 0 1 16 0 M6 36a8 8 0 0 1 16 0M22 36a8 8 0 0 1 16 0',
  'M8 36h28M11 36V24h22v12M8 24l14-8 14 8M14 16l8-6 8 6',
  'M13 19h18M13 25h18M22 6v4M22 34v4 M13 22a9 12 0 1 0 18 0a9 12 0 1 0 -18 0',
  'M8 28a6 6 0 0 1 4-10 8 8 0 0 1 15-3 7 7 0 0 1 9 11 5 5 0 0 1-3 5H11a4 4 0 0 1-3-3z',
  'M4 36 22 8l18 28z M14 22l4 4 4-4 4 4 4-4'
] as const

/** A woodblock station tile, drawn at 44 units. Place and scale it with a parent transform. */
export function StationTile({ index }: { index: number }): React.JSX.Element {
  const i = Math.max(0, Math.min(11, Math.floor(index)))
  return (
    <g data-testid="celebration-tile">
      <rect
        x="2"
        y="2"
        width="40"
        height="40"
        rx="3"
        fill={STATION_BG[i]}
        stroke={K.ink}
        strokeWidth="2.4"
      />
      <path
        d={STATION_PATHS[i]}
        fill={K.window}
        stroke={K.ink}
        strokeWidth="2"
        strokeLinejoin="round"
        strokeLinecap="round"
      />
      {i === 11 && <path d="M15 23l4 4 3-3 3 3 4-4 5 9H8z" fill="#ffffff" stroke="none" />}
    </g>
  )
}

/** The traveller in a sedge hat, feet at y = 17, about 85 units tall. */
export function Traveller({ pose = 'stand' }: { pose?: 'stand' | 'cheer' }): React.JSX.Element {
  return (
    <g data-testid="celebration-traveller">
      <path d="M-16 -50 L0 -68 L16 -50 Z" fill={K.ochre} stroke={K.ink} strokeWidth="2" />
      <path d="M-16 -50 H16" stroke={K.ink} strokeWidth="2" />
      <ellipse cx="0" cy="-42" rx="9" ry="10" fill="#f0cba0" stroke={K.ink} strokeWidth="2" />
      <path d="M-4 -44h2M3 -44h2" stroke={K.ink} strokeWidth="2" strokeLinecap="round" />
      <path
        d="M-14 -32 L-18 0 H18 L14 -32 Q0 -28 -14 -32Z"
        fill={K.shu}
        stroke={K.ink}
        strokeWidth="2"
      />
      <path d="M-15 -14 H15 V-8 H-15Z" fill={K.ochre} stroke={K.ink} strokeWidth="2" />
      <path d="M-10 0 V16 M10 0 V16" stroke={K.ink} strokeWidth="3" />
      <path d="M-14 17 H-5 M5 17 H14" stroke={K.ink} strokeWidth="3" strokeLinecap="round" />
      {pose === 'cheer' ? (
        <path d="M14 -28 L28 -52" stroke={K.ink2} strokeWidth="3" strokeLinecap="round" />
      ) : (
        <path d="M22 -50 V17" stroke={K.ink2} strokeWidth="3" />
      )}
    </g>
  )
}

/** A station seal: vermilion disc with a hairline ring and a number. Drawn around (0, 0), radius 22. */
export function StationSeal({
  text,
  gold = false
}: {
  text: string
  gold?: boolean
}): React.JSX.Element {
  return (
    <g data-testid="celebration-seal">
      <circle
        r="22"
        fill={gold ? 'var(--mat-gold-3, #ecc766)' : K.shuDeep}
        stroke={K.ink}
        strokeWidth="2.5"
      />
      <circle
        r="17.5"
        fill="none"
        stroke={gold ? K.ink : '#ffffff'}
        strokeWidth="1.2"
        opacity=".7"
      />
      <text
        y="6"
        textAnchor="middle"
        fontSize="17"
        fontWeight="800"
        fill={gold ? K.ink : '#ffffff'}
        style={{ fontFamily: 'var(--font-num, serif)' }}
      >
        {text}
      </text>
    </g>
  )
}

/** Fuji with its snow cap, base on y = 0, 190 wide, 110 tall, centred on x = 0. */
export function Fuji(): React.JSX.Element {
  return (
    <g>
      <path
        d="M-95 0 L-10 -88 Q0 -96 10 -88 L95 0Z"
        fill={K.shu}
        stroke={K.ink}
        strokeWidth="2.5"
        strokeLinejoin="round"
      />
      <path
        d="M-32 -68 L-10 -88 Q0 -96 10 -88 L26 -66 L14 -70 L6 -58 L-4 -66 L-12 -56 L-22 -66 L-30 -56Z"
        fill="#ffffff"
        stroke={K.ink}
        strokeWidth="2"
        strokeLinejoin="round"
      />
    </g>
  )
}

/** A paper lantern, 40 wide, hanging from y = -14 to y = 52, centred on x = 0. */
export function Lantern({ lit, gold }: { lit: boolean; gold: boolean }): React.JSX.Element {
  const body = lit ? (gold ? 'var(--mat-gold-3, #ecc766)' : K.shu) : K.inset
  return (
    <g data-testid="celebration-lantern" data-lit={lit || undefined}>
      <path d="M0 -14v8" stroke={K.ink} strokeWidth="2" />
      <path d="M-10 -6h20v5h-20z M-10 44h20v5h-20z" fill={K.ink} />
      <ellipse cx="0" cy="19" rx="19" ry="25" fill={body} stroke={K.ink} strokeWidth="2.4" />
      <path
        d="M-17 8h34M-19 19h38M-17 30h34"
        stroke={K.ink}
        strokeWidth="1.5"
        opacity=".75"
        fill="none"
      />
      <path d="M0 -6v50" stroke={K.ink} strokeWidth="1.2" opacity=".5" />
    </g>
  )
}

/** The teahouse of the camp: roof, wall, sign cloth and door. Base on y = 0, centred on x = 0. */
export function Teahouse(): React.JSX.Element {
  return (
    <g>
      <path d="M-34 -34 L0 -56 L34 -34z" fill={K.ochre} stroke={K.ink} strokeWidth="2" />
      <path d="M-28 -34h56v34h-56z" fill={K.washi} stroke={K.ink} strokeWidth="2" />
      <path
        d="M-8 0v-22h16v22 M-28 -20h12M16 -20h12"
        stroke={K.ink2}
        strokeWidth="1.4"
        fill="none"
      />
      <path d="M-20 -34h40v12h-40z" fill={K.shu} stroke={K.ink} strokeWidth="2" />
    </g>
  )
}

/** A pine: three stacked boughs on a trunk. Base on y = 0. */
export function Pine(): React.JSX.Element {
  return (
    <g>
      <path d="M0 0v-14" stroke={K.ink} strokeWidth="3" />
      <path
        d="M0 -48 -14 -28h8L-18 -12h36L6 -28h8z"
        fill={K.matsu}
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
      <path d="M-24 -52h44v14h-44z" fill={K.ochre} stroke={K.ink} strokeWidth="2" />
      <path d="M-16 -45h28" stroke={K.ink} strokeWidth="2" />
    </g>
  )
}

/** The shared washi sky and its soft kasumi band; ids are fixed so duplicated stages stay identical. */
export function SkyDefs(): React.JSX.Element {
  return (
    <defs>
      <linearGradient id="ukc-sky" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="var(--sakura)" />
        <stop offset=".5" stopColor="#f3d9be" />
        <stop offset="1" stopColor="var(--washi)" />
      </linearGradient>
      <linearGradient id="ukc-dawn" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#d4838b" />
        <stop offset=".55" stopColor="var(--sakura)" />
        <stop offset="1" stopColor="#f6dfa8" />
      </linearGradient>
    </defs>
  )
}

/** The road and ground strip every road scene stands on (y 160 to 200). */
export function Road(): React.JSX.Element {
  return (
    <g>
      <rect y="150" width="360" height="50" fill={K.matsu} opacity=".35" />
      <rect y="168" width="360" height="32" fill={K.sand} />
      <path d="M0 168H360" stroke={K.ink} strokeWidth="2.5" />
      <path
        d="M20 184h26M84 188h30M156 184h22M232 188h34M310 184h28"
        stroke={K.ink2}
        strokeWidth="1.6"
        strokeLinecap="round"
        opacity=".55"
      />
    </g>
  )
}
