// Card Album item art: the illustrated seals on the collectible cards of the achievement wall and the line glyphs used
// by the badge plates. Grade shapes: a round medal, a shield, a cut gem and a faceted gem, coloured bronze, silver, gold
// and red-gold (a frame colour, nothing more). An earned or next item shows its own subject (wall/subjects.tsx, one per
// stable id) in the window; a locked item is a card back with the same drawing ghosted, a hidden one a padlock.
// Pure SVG, decorative: the item names itself in text.
import { useId } from 'react'
import type { IconName } from '@shared/iconNames'
import { Icon } from '../../parts'
import { Subject, subjectOf } from './subjects'

/** Line glyphs on a 24 grid, stroke only. */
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

export const GRADE: Record<SealTier, 'bronze' | 'silver' | 'gold' | 'redgold'> = {
  0: 'bronze',
  1: 'bronze',
  2: 'silver',
  3: 'gold',
  4: 'redgold'
}

const SHAPES = {
  bronze: 'M32 6a26 26 0 1 1 0 52a26 26 0 1 1 0-52z',
  silver: 'M32 4l24 14v28L32 60 8 46V18z',
  gold: 'M20 4h24l14 18-26 38L6 22z',
  redgold: 'M16 6h32l14 18-30 36L2 24z'
} as const

/** The card back: a rounded card with a diamond lattice (a felt-green back with a gold edge). */
const BACK = 'M14 4h36a6 6 0 0 1 6 6v44a6 6 0 0 1-6 6H14a6 6 0 0 1-6-6V10a6 6 0 0 1 6-6z'

export interface SealProps {
  tier: SealTier
  state: 'earned' | 'next' | 'locked' | 'hidden'
  glyph: IconName
  size: number
  /** The stable achievement id: picks the illustration. */
  subject?: string
}

export interface CardWindowProps {
  state: 'earned' | 'next' | 'locked' | 'hidden'
  /** The stable achievement id: picks the illustration. */
  subject: string
}

/**
 * The illustration window of a collector card (slot and detail): the item's own subject drawn straight into a 4:3
 * window with no seal around it. Locked and next show the same drawing ghosted on a card back (CSS, data-face), a
 * hidden card only a padlock, so neither the subject nor the item leaks.
 */
export function CardWindow({ state, subject }: CardWindowProps): React.JSX.Element {
  const uid = useId().replace(/[^a-zA-Z0-9]/g, '')
  const front = state === 'earned'
  const hidden = state === 'hidden'
  return (
    <svg
      className="ca-card-win"
      data-face={front ? 'front' : 'back'}
      data-state={state}
      viewBox="-7 0 54 40"
      aria-hidden="true"
      focusable="false"
    >
      {front ? null : (
        <>
          <defs>
            <pattern
              id={`ca-win-lattice-${uid}`}
              width="8"
              height="8"
              patternUnits="userSpaceOnUse"
            >
              <path className="ca-back-line" d="M0 4L4 0L8 4L4 8Z" />
            </pattern>
          </defs>
          <rect x="-7" y="0" width="54" height="40" fill={`url(#ca-win-lattice-${uid})`} />
        </>
      )}
      {hidden ? (
        <g
          className="ca-medal-glyph"
          transform="translate(5.6 5.6) scale(1.2)"
          fill="none"
          strokeWidth="1.8"
          strokeLinecap="round"
          strokeLinejoin="round"
          dangerouslySetInnerHTML={{ __html: GLYPHS['item.padlock'] ?? '' }}
        />
      ) : (
        <Subject id={subjectOf(subject)} />
      )}
    </svg>
  )
}

export function Seal({ tier, state, glyph, size, subject }: SealProps): React.JSX.Element {
  const uid = useId().replace(/[^a-zA-Z0-9]/g, '')
  const grade = GRADE[tier]
  const earned = state === 'earned'
  const d = SHAPES[grade]
  const glyphY = earned ? { bronze: 20, silver: 20, gold: 17, redgold: 18 }[grade] : 20
  const glyphPaths = GLYPHS[state === 'hidden' ? 'item.padlock' : glyph] ?? ''
  return (
    <svg
      className="ca-medal"
      data-grade={grade}
      data-face={earned ? 'front' : 'back'}
      data-state={state}
      viewBox="0 0 64 64"
      width={size}
      height={size}
      aria-hidden="true"
      focusable="false"
    >
      <defs>
        <linearGradient id={`ca-sheen-${uid}`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#fff" stopOpacity=".7" />
          <stop offset=".45" stopColor="#fff" stopOpacity="0" />
          <stop offset="1" stopColor="#000" stopOpacity=".18" />
        </linearGradient>
        <pattern id={`ca-lattice-${uid}`} width="8" height="8" patternUnits="userSpaceOnUse">
          <path className="ca-back-line" d="M0 4L4 0L8 4L4 8Z" />
        </pattern>
      </defs>
      {earned ? (
        <>
          <path className="ca-medal-body" d={d} strokeLinejoin="round" />
          <path d={d} fill={`url(#ca-sheen-${uid})`} />
          {grade === 'bronze' && <circle className="ca-medal-line" cx="32" cy="32" r="19" />}
          {grade === 'silver' && (
            <path className="ca-medal-line" d="M32 11l17 10v20L32 52 15 41V21z" />
          )}
          {grade === 'gold' && <circle className="ca-medal-line" cx="32" cy="29" r="15" />}
          {grade === 'redgold' && (
            <path className="ca-medal-line" d="M2 24h60M24 6l-6 18 14 36M40 6l6 18-14 36" />
          )}
        </>
      ) : (
        <>
          <path className="ca-back-body" d={BACK} />
          <path d={BACK} fill={`url(#ca-lattice-${uid})`} />
          <path
            className="ca-back-edge"
            d="M17 8h30a3 3 0 0 1 3 3v42a3 3 0 0 1-3 3H17a3 3 0 0 1-3-3V11a3 3 0 0 1 3-3z"
          />
        </>
      )}
      {earned && subject ? <circle className="ca-seal-window" cx="32" cy="31" r="21" /> : null}
      {subject && state !== 'hidden' ? (
        <g className="ca-seal-subject" transform="translate(13 12) scale(.95)">
          <Subject id={subjectOf(subject)} />
        </g>
      ) : (
        <g
          className="ca-medal-glyph"
          transform={`translate(20 ${glyphY})`}
          fill="none"
          strokeWidth="1.8"
          strokeLinecap="round"
          strokeLinejoin="round"
          dangerouslySetInnerHTML={{ __html: glyphPaths }}
        />
      )}
    </svg>
  )
}
