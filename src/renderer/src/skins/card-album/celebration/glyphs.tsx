// Hand-drawn 40 x 40 glyphs of the card-album celebration art, ported from the approved mockup (art.js): the 12 rank
// glyphs, a lock and a flame. Every shape is `currentColor`, so the card decides the colour. All are decorative.

/** The candy colours of the rank cards, by rank index modulo five (the mockup's order). */
export const CANDY = ['coral', 'lemon', 'mint', 'lav', 'orange'] as const

export const candyOf = (index: number): (typeof CANDY)[number] => CANDY[Math.abs(index) % 5]

const W = '#ffffff'

/** The glyph bodies by rank: tent, signpost, paw, anvil, hero, landscape, boat, tree, castle, gem, star, crown. */
const RANK_BODIES: readonly React.JSX.Element[] = [
  <g key="tent">
    <path d="M4 34 L20 7 L36 34 Z" fill="currentColor" />
    <path d="M20 14 L28 34 H12 Z" fill={W} opacity=".35" />
    <path d="M2 34h36" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
  </g>,
  <g key="sign">
    <rect x="18" y="10" width="4" height="26" fill="currentColor" />
    <path d="M6 8h22l6 5-6 5H6z" fill="currentColor" />
    <path d="M10 24h18l-4 4 4 4H10z" fill="currentColor" opacity=".6" />
  </g>,
  <g key="paw">
    <ellipse cx="20" cy="26" rx="10" ry="8" fill="currentColor" />
    <circle cx="8" cy="16" r="4" fill="currentColor" />
    <circle cx="15" cy="9" r="4" fill="currentColor" />
    <circle cx="25" cy="9" r="4" fill="currentColor" />
    <circle cx="32" cy="16" r="4" fill="currentColor" />
  </g>,
  <path
    key="anvil"
    d="M3 10h30c0 6-4 9-10 9v6h6v8H11v-8h6v-6C10 19 6 17 3 10z"
    fill="currentColor"
  />,
  <g key="hero">
    <path d="M7 38c0-10 6-14 13-14s13 4 13 14z" fill="currentColor" />
    <circle cx="20" cy="14" r="8" fill="currentColor" />
    <path d="M11 13a9 9 0 0 1 18 0z" fill={W} opacity=".45" />
  </g>,
  <g key="sun">
    <circle cx="26" cy="13" r="7" fill="currentColor" />
    <path d="M2 36 L16 16 L26 28 L31 22 L38 36z" fill="currentColor" />
  </g>,
  <g key="boat">
    <path d="M19 4v24H6z" fill="currentColor" />
    <path d="M22 10v18h12z" fill="currentColor" opacity=".6" />
    <path d="M3 31h34l-6 7H9z" fill="currentColor" />
  </g>,
  <g key="tree">
    <path d="M20 3l10 14h-5l8 11H7l8-11h-5z" fill="currentColor" />
    <rect x="18" y="28" width="4" height="9" fill="currentColor" />
  </g>,
  <path
    key="castle"
    d="M4 36V10h6v4h4v-4h4v4h4v-4h4v4h4v-4h6v26H24v-9a4 4 0 0 0-8 0v9z"
    fill="currentColor"
  />,
  <g key="gem">
    <path d="M8 6h24l6 10-18 22L2 16z" fill="currentColor" />
    <path
      d="M2 16h36M14 6l-4 10 10 22M26 6l4 10-10 22"
      stroke={W}
      strokeOpacity=".5"
      strokeWidth="1.5"
      fill="none"
    />
  </g>,
  <path key="star" d="M20 3l5 11 12 1-9 8 3 12-11-7-11 7 3-12-9-8 12-1z" fill="currentColor" />,
  <g key="crown">
    <path d="M4 30L6 10l8 9 6-12 6 12 8-9 2 20z" fill="currentColor" />
    <rect x="4" y="31" width="32" height="5" fill="currentColor" />
  </g>
]

export function Glyph({ children }: { children: React.ReactNode }): React.JSX.Element {
  return (
    <svg viewBox="0 0 40 40" aria-hidden="true" focusable="false" className="ca-glyph">
      {children}
    </svg>
  )
}

/** The glyph of rank `index` (0..11, clamped). */
export function RankGlyph({ index }: { index: number }): React.JSX.Element {
  const i = Math.max(0, Math.min(11, Math.floor(index)))
  return <Glyph>{RANK_BODIES[i]}</Glyph>
}

export function LockGlyph(): React.JSX.Element {
  return (
    <Glyph>
      <rect x="8" y="17" width="24" height="18" rx="3" fill="currentColor" />
      <path d="M13 17v-5a7 7 0 0 1 14 0v5" stroke="currentColor" strokeWidth="4" fill="none" />
    </Glyph>
  )
}

export function FlameGlyph(): React.JSX.Element {
  return (
    <Glyph>
      <path
        d="M20 3c2 7 11 11 11 22a11 11 0 0 1-22 0c0-5 3-8 5-11 1 3 3 4 4 4-1-5-1-10 2-15z"
        fill="currentColor"
      />
      <path d="M20 21c1 4 5 5 5 10a5 5 0 0 1-10 0c0-3 3-5 5-10z" fill={W} opacity=".55" />
    </Glyph>
  )
}

/** An album sticker slot step of the planted card: tent, sign, tree, landscape, paw, hero (the camp being set up). */
export const CAMP_GLYPHS = [0, 1, 7, 5, 2, 4] as const
