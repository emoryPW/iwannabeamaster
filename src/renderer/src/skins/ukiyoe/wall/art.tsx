// Ukiyo-e item art (task S4): the seals of the achievement wall and the line glyphs inside them, ported from the
// approved mockup (docs/design/skins-v3/ukiyoe/art.js). Grade shapes: round, square, gourd, gold (scalloped) seal.
// Earned seals are vermilion lacquer (the gold seal in gold leaf); a locked or hidden item is a blind-embossed
// (karazuri) paper outline. Pure SVG, decorative: the item names itself in text.
import { useId } from 'react'
import type { IconName } from '@shared/iconNames'
import { Icon } from '../../parts'

/** Line glyphs on a 24 grid, stroke only (the mockup's woodblock line set). */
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

export const SEAL_SHAPE: Record<SealTier, 'round' | 'square' | 'gourd' | 'gold'> = {
  0: 'round',
  1: 'round',
  2: 'square',
  3: 'gourd',
  4: 'gold'
}

const SHAPES = {
  round: 'M50 12a38 38 0 1 1 0 76a38 38 0 1 1 0-76z',
  square: 'M20 14h60a6 6 0 0 1 6 6v60a6 6 0 0 1-6 6H20a6 6 0 0 1-6-6V20a6 6 0 0 1 6-6z',
  gourd:
    'M50 8c9 0 14 6 14 14 0 6-3 9-6 12 12 4 22 14 22 28 0 16-13 26-30 26S20 78 20 62c0-14 10-24 22-28-3-3-6-6-6-12 0-8 5-14 14-14z',
  gold: 'M50 8l10 8 13-2 4 13 11 7-5 12 5 12-11 7-4 13-13-2-10 8-10-8-13 2-4-13-11-7 5-12-5-12 11-7 4-13 13 2z'
} as const

const ticks = (n: number, r0: number, r1: number): string =>
  Array.from({ length: n }, (_, i) => {
    const a = (i / n) * Math.PI * 2
    const c = Math.cos(a)
    const s = Math.sin(a)
    return `M${(50 + c * r0).toFixed(1)} ${(50 + s * r0).toFixed(1)}L${(50 + c * r1).toFixed(1)} ${(50 + s * r1).toFixed(1)}`
  }).join('')

/** Carved detail per shape: kiln glaze ticks and a highlight, plank grain, a cord and tassel, a scalloped inner rim. */
const DETAIL: Record<'round' | 'square' | 'gourd' | 'gold', { fine: string; gloss: string }> = {
  round: { fine: ticks(36, 36.5, 39), gloss: 'M24 38A28 28 0 0 1 44 22' },
  square: {
    fine: 'M22 24h8M22 28h5M70 76h8M73 72h5M22 74l6-6M78 26l-6 6M18 50h4M78 50h4M50 18v4M50 78v4',
    gloss: 'M20 30V22a2 2 0 0 1 2-2h10'
  },
  gourd: {
    fine: 'M44 14q6-5 12 0M30 56q20 10 40 0M26 70q24 12 48 0M50 34v5',
    gloss: 'M30 52Q26 62 32 72'
  },
  gold: {
    fine: `${ticks(16, 26, 30)}M50 20l3 5-3 2-3-2z`,
    gloss: 'M30 24L40 18'
  }
}

export interface SealProps {
  tier: SealTier
  state: 'earned' | 'next' | 'locked' | 'hidden'
  glyph: IconName
  size: number
}

export function Seal({ tier, state, glyph, size }: SealProps): React.JSX.Element {
  const gid = `uk-gold-${useId().replace(/[^a-zA-Z0-9]/g, '')}`
  const earned = state === 'earned'
  const shape = SEAL_SHAPE[tier]
  const d = SHAPES[shape]
  const gold = earned && tier === 4
  return (
    <svg
      className="uk-seal"
      data-shape={shape}
      data-state={state}
      viewBox="0 0 100 100"
      width={size}
      height={size}
      aria-hidden="true"
      focusable="false"
    >
      <defs>
        <linearGradient id={gid} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#8a5a14" />
          <stop offset=".25" stopColor="#f0cd6c" />
          <stop offset=".4" stopColor="#fff3b8" />
          <stop offset=".6" stopColor="#b48a4e" />
          <stop offset=".8" stopColor="#f0cd6c" />
          <stop offset="1" stopColor="#7a4e10" />
        </linearGradient>
      </defs>
      {earned ? (
        <>
          <path
            className="uk-seal-body"
            d={d}
            fill={gold ? `url(#${gid})` : undefined}
            strokeLinejoin="round"
          />
          {shape === 'round' && <circle className="uk-seal-line" cx="50" cy="50" r="32" />}
          {shape === 'square' && (
            <rect className="uk-seal-line" x="20" y="20" width="60" height="60" rx="3" />
          )}
          {shape === 'gourd' && <path className="uk-seal-line" d="M36 40q14 8 28 0" />}
          <path
            className="uk-seal-carve"
            d={DETAIL[shape].fine}
            fill="none"
            stroke={gold ? '#7a4e10' : '#fcf6ea'}
            strokeWidth="1.1"
            strokeLinecap="round"
            opacity={gold ? 0.55 : 0.5}
          />
          <path
            className="uk-seal-gloss"
            d={DETAIL[shape].gloss}
            fill="none"
            stroke="#fff"
            strokeWidth="2.4"
            strokeLinecap="round"
            opacity=".55"
          />
          {/* flashy only (CSS): a gold-leaf rim over the key line */}
          <path className="uk-seal-leaf" d={d} stroke={`url(#${gid})`} strokeLinejoin="round" />
        </>
      ) : (
        <>
          <path className="uk-seal-lit" d={d} transform="translate(-1.6 -1.6)" />
          <path className="uk-seal-shade" d={d} transform="translate(1.6 1.6)" />
          <path className="uk-seal-blind" d={d} strokeLinejoin="round" />
        </>
      )}
      <g
        className="uk-seal-glyph"
        transform="translate(26 26) scale(2)"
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
