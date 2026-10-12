// Danqing item art (task S4): the grade pieces of the achievement wall and the line glyphs on their plates, from the
// approved mockup (docs/design/skins-v3/danqing/art.js). Grades: a bronze coin (tier 1), a silver token (2), a jade
// bi disc (3) and a gilt jade pendant (4). An earned piece is lit metal or jade with a gilt hairline; a locked or
// hidden item is an unlit lacquer silhouette with a dotted rim. Pure SVG, decorative: the item names itself in text.
import { useId } from 'react'
import type { IconName } from '@shared/iconNames'
import { stipple } from '../../_kit/ink'
import { Icon } from '../../parts'

/** Line glyphs on a 24 grid, stroke only (the mockup's line set). */
const GLYPHS: Record<string, string> = {
  'glyph.clock': '<circle cx="12" cy="12" r="8"/><path d="M12 7v5l3.5 2"/>',
  'glyph.hourglass':
    '<path d="M7 3h10M7 21h10M8 3c0 6 8 6 8 9s-8 3-8 9M16 3c0 6-8 6-8 9s8 3 8 9"/>',
  'glyph.flame':
    '<path d="M12 3c1 4 5 5 5 10a5 5 0 0 1-10 0c0-2 1-3 2-4 0 2 1 3 2 3 0-3-1-5 1-9z"/>',
  'glyph.sun':
    '<circle cx="12" cy="12" r="4"/><path d="M12 3v3M12 18v3M3 12h3M18 12h3M5.6 5.6l2 2M16.4 16.4l2 2M18.4 5.6l-2 2M7.6 16.4l-2 2"/>',
  'glyph.calendar': '<rect x="4" y="5" width="16" height="15"/><path d="M4 10h16M8 3v4M16 3v4"/>',
  'glyph.tree': '<path d="M12 3 6 12h4l-4 6h12l-4-6h4z"/><path d="M12 18v3"/>',
  'glyph.flag': '<path d="M6 21V4M6 5h12l-3 4 3 4H6"/>',
  'glyph.star':
    '<path d="M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1-4.4-4.3 6.1-.9z"/>',
  'glyph.key': '<circle cx="8" cy="12" r="4"/><path d="M12 12h9M18 12v3M21 12v2"/>',
  'item.padlock':
    '<rect x="6" y="11" width="12" height="9" rx="1"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>',
  'ui.check': '<path d="M5 12l5 5 9-10"/>',
  'nav.benchmarks': '<path d="M6 21V4M6 5h12l-3 4 3 4H6"/>',
  'nav.achievements':
    '<path d="M7 4h10v5a5 5 0 0 1-10 0zM7 6H4v2a3 3 0 0 0 3 3M17 6h3v2a3 3 0 0 1-3 3M12 14v4M8 20h8"/>'
}

/** A 24-grid line glyph in `currentColor`; names outside the set go through the skin's Icon part. */
export function Glyph({ name, size }: { name: IconName; size: number }): React.JSX.Element {
  const paths = GLYPHS[name]
  if (!paths) return <Icon name={name} size={size} />
  return (
    <svg
      viewBox="0 0 24 24"
      width={size}
      height={size}
      aria-hidden="true"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
      dangerouslySetInnerHTML={{ __html: paths }}
    />
  )
}

export type SealTier = 0 | 1 | 2 | 3 | 4

export type PieceShape = 'coin' | 'token' | 'bi' | 'pendant'

export const SEAL_SHAPE: Record<SealTier, PieceShape> = {
  0: 'coin',
  1: 'coin',
  2: 'token',
  3: 'bi',
  4: 'pendant'
}

interface Piece {
  /** Outline with its hole(s), filled even-odd. */
  d: string
  /** Optional transform that maps the outline onto the 100 grid. */
  place?: string
}

const PIECES: Record<PieceShape, Piece> = {
  coin: { d: 'M50 10a40 40 0 1 1 0 80a40 40 0 1 1 0-80zM40 40h20v20H40z' },
  token: {
    d: 'M26 92V34a24 24 0 0 1 48 0V92a4 4 0 0 1-4 4H30a4 4 0 0 1-4-4zM50 17a5.5 5.5 0 1 0 0 11a5.5 5.5 0 1 0 0-11z'
  },
  bi: { d: 'M50 10a40 40 0 1 1 0 80a40 40 0 1 1 0-80zM50 37a13 13 0 1 0 0 26a13 13 0 1 0 0-26z' },
  pendant: {
    d: 'M60 6C78 6 84 22 76 31C90 35 100 52 92 68C88 78 78 86 60 102C42 86 32 78 28 68C20 52 30 35 44 31C36 22 42 6 60 6ZM60 38a6 6 0 1 0 0 12a6 6 0 1 0 0-12z',
    place: 'translate(50 48) scale(.84) translate(-60 -54)'
  }
}

/** Grain pattern (谷纹) of the jade disc: two rings of dots between the rim and the hole. */
const GRAIN = [
  ...Array.from({ length: 16 }, (_, i) => {
    const a = (i / 16) * Math.PI * 2
    return [50 + 31 * Math.cos(a), 50 + 31 * Math.sin(a), 2.1] as const
  }),
  ...Array.from({ length: 10 }, (_, i) => {
    const a = ((i + 0.5) / 10) * Math.PI * 2
    return [50 + 21.5 * Math.cos(a), 50 + 21.5 * Math.sin(a), 1.7] as const
  })
]
const PATINA = stipple({ x: 22, y: 22, w: 56, h: 56 }, { count: 46, r: [0.35, 0.8], seed: 7 })
const TOKEN_GRAIN = stipple({ x: 34, y: 40, w: 32, h: 48 }, { count: 24, r: [0.3, 0.7], seed: 9 })

/** The inner decoration of an earned piece (over the core): carved marks, grain and edge lines. */
function Deco({ shape }: { shape: PieceShape }): React.JSX.Element | null {
  switch (shape) {
    case 'coin':
      return (
        <g className="dq-seal-mark">
          <circle className="dq-seal-inset" cx="50" cy="50" r="33" />
          <path className="dq-seal-inset" d="M38.5 38.5h23v23h-23z" />
          <path
            className="dq-seal-inset"
            d="M43 21h14M50 21v10M44.5 26h11M43 79h14M44 70l12 0M50 70v9M21 44h10M26 44v12M21 50h10M79 44h-10M74 44v12M79 56h-10"
          />
          <path d={PATINA} className="dq-seal-patina" />
        </g>
      )
    case 'token':
      return (
        <g className="dq-seal-mark">
          <path className="dq-seal-inset" d="M33 90V36a17 17 0 0 1 34 0V90" />
          <circle className="dq-seal-inset" cx="50" cy="22.5" r="8.5" />
          <path
            className="dq-seal-inset"
            d="M41 52c0-6 6-8 9-4c3-5 10-3 9 3c6 0 6 8 0 8H44c-6 0-6-6-3-7zM38 70h24M38 77h24M42 84h16"
          />
          <path d={TOKEN_GRAIN} className="dq-seal-patina" />
        </g>
      )
    case 'bi':
      return (
        <g className="dq-seal-mark">
          <circle className="dq-seal-inset" cx="50" cy="50" r="36.5" />
          <circle className="dq-seal-inset" cx="50" cy="50" r="16.5" />
          {GRAIN.map(([x, y, r]) => (
            <circle key={`${x}${y}`} cx={x.toFixed(1)} cy={y.toFixed(1)} r={r} />
          ))}
        </g>
      )
    case 'pendant':
      return (
        <g className="dq-seal-mark" transform="translate(50 48) scale(.84) translate(-60 -54)">
          <path className="dq-seal-inset" d="M60 62C54 66 52 74 60 82C68 74 66 66 60 62Z" />
          <path className="dq-seal-inset" d="M44 44C38 48 36 56 44 60M76 44C82 48 84 56 76 60" />
          <path
            className="dq-seal-inset"
            d="M52 18C58 12 66 14 68 22M46 34c-6 2-10 8-8 16M74 34c6 2 10 8 8 16"
          />
          <path className="dq-seal-inset" d="M50 88c4 4 6 6 10 10c4-4 6-6 10-10" />
          <path d="M60 102V112" className="dq-seal-tassel" />
        </g>
      )
  }
}

export interface SealProps {
  tier: SealTier
  state: 'earned' | 'next' | 'locked' | 'hidden'
  glyph: IconName
  size: number
}

export function Seal({ tier, state, glyph, size }: SealProps): React.JSX.Element {
  const uid = useId().replace(/[^a-zA-Z0-9]/g, '')
  const earned = state === 'earned'
  const shape = SEAL_SHAPE[tier]
  const piece = PIECES[shape]
  const rim = `dq-rim-${uid}`
  const core = `dq-core-${uid}`
  return (
    <svg
      className="dq-seal"
      data-shape={shape}
      data-state={state}
      viewBox="0 0 100 100"
      width={size}
      height={size}
      aria-hidden="true"
      focusable="false"
    >
      {earned && (
        <defs>
          <linearGradient id={rim} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" style={{ stopColor: 'var(--dq-rim-1)' }} />
            <stop offset=".5" style={{ stopColor: 'var(--dq-rim-2)' }} />
            <stop offset="1" style={{ stopColor: 'var(--dq-rim-1)' }} />
          </linearGradient>
          <linearGradient id={core} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" style={{ stopColor: 'var(--dq-core-1)' }} />
            <stop offset="1" style={{ stopColor: 'var(--dq-core-2)' }} />
          </linearGradient>
        </defs>
      )}
      <g transform={piece.place}>
        {earned ? (
          <>
            <path className="dq-seal-body" d={piece.d} fillRule="evenodd" fill={`url(#${rim})`} />
            <path
              className="dq-seal-core"
              d={piece.d}
              fillRule="evenodd"
              fill={`url(#${core})`}
              transform={
                shape === 'pendant'
                  ? 'translate(60 54) scale(.86) translate(-60 -54)'
                  : 'translate(50 50) scale(.86) translate(-50 -50)'
              }
            />
          </>
        ) : (
          <>
            <path
              className="dq-seal-lit"
              d={piece.d}
              fillRule="evenodd"
              transform="translate(-1.2 -1.2)"
            />
            <path className="dq-seal-blind" d={piece.d} fillRule="evenodd" />
          </>
        )}
      </g>
      {earned && <Deco shape={shape} />}
      {/* flashy only (CSS): a gilt-tracery rim over the edge */}
      <g transform={piece.place}>
        <path className="dq-seal-leaf" d={piece.d} fillRule="evenodd" />
      </g>
      <rect className="dq-seal-plate" x="58" y="58" width="36" height="36" rx="4" />
      <g
        className="dq-seal-glyph"
        transform="translate(61.6 61.6) scale(1.2)"
        fill="none"
        strokeWidth="1.7"
        strokeLinecap="round"
        strokeLinejoin="round"
        dangerouslySetInnerHTML={{
          __html: GLYPHS[state === 'hidden' ? 'item.padlock' : glyph] ?? ''
        }}
      />
    </svg>
  )
}
