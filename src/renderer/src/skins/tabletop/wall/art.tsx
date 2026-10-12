// Tabletop item art (task S4): the coins and the wax seal of the achievement wall and the line glyphs inside them,
// ported from the approved mockup (docs/design/skins-v3/tabletop/app.js: coinSVG, sealSVG). Grades: copper coin,
// silver coin, gold coin and a red wax seal in a brass ring. A locked or hidden item is a blank parchment circle.
// Pure SVG, decorative: the item names itself in text.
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

export const SEAL_SHAPE: Record<SealTier, 'blank' | 'copper' | 'silver' | 'gold' | 'wax'> = {
  0: 'blank',
  1: 'copper',
  2: 'silver',
  3: 'gold',
  4: 'wax'
}

/** Rim and face colours of the three coins (the mockup's bronze, silver and brass). */
const COIN = {
  copper: { rim: ['#e0a06a', '#8d4f26', '#c98550'], face: '#b8703a' },
  silver: { rim: ['#f2f2ee', '#a9adad', '#e4e4df'], face: '#c9cccb' },
  gold: { rim: ['#fbe9a8', '#d9a93f', '#9c6d1c'], face: '#e3bf68' }
} as const

/** Laurel leaves of a coin's wreath: two arcs of small leaves along r 30 from the bottom up to the sides. */
const LAUREL = [-1, 1].flatMap((side) =>
  Array.from({ length: 8 }, (_, i) => {
    const a = (Math.PI / 2) * (0.35 + i * 0.2) + Math.PI / 2
    const r = 30.6
    const x = 50 + side * Math.cos(a - Math.PI / 2) * r * (side === 1 ? 1 : 1)
    const y = 50 + Math.sin(a - Math.PI / 2) * r
    const rot = (a * 180) / Math.PI + (side === 1 ? 0 : 180)
    return `translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${rot.toFixed(0)})`
  })
)

export interface SealProps {
  tier: SealTier
  state: 'earned' | 'next' | 'locked' | 'hidden'
  glyph: IconName
  size: number
}

export function Seal({ tier, state, glyph, size }: SealProps): React.JSX.Element {
  const uid = useId().replace(/[^a-zA-Z0-9]/g, '')
  const rimId = `tt-rim-${uid}`
  const brassId = `tt-brass-${uid}`
  const earned = state === 'earned'
  const shape = state === 'hidden' ? 'blank' : SEAL_SHAPE[tier]
  const symbol = GLYPHS[state === 'hidden' ? 'item.padlock' : glyph] ?? ''
  const coin = shape === 'copper' || shape === 'silver' || shape === 'gold' ? COIN[shape] : null
  return (
    <svg
      className="tt-seal"
      data-shape={shape}
      data-state={state}
      viewBox="0 0 100 100"
      width={size}
      height={size}
      aria-hidden="true"
      focusable="false"
    >
      <defs>
        {coin && (
          <linearGradient id={rimId} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor={coin.rim[0]} />
            <stop offset=".5" stopColor={coin.rim[1]} />
            <stop offset="1" stopColor={coin.rim[2]} />
          </linearGradient>
        )}
        <linearGradient id={brassId} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#f3d98a" />
          <stop offset=".45" stopColor="#c79a3a" />
          <stop offset=".7" stopColor="#8a5f16" />
          <stop offset="1" stopColor="#e3bf68" />
        </linearGradient>
      </defs>
      {earned && coin && (
        <>
          <circle
            className="tt-seal-body"
            cx="50"
            cy="50"
            r="46"
            fill={`url(#${rimId})`}
            strokeLinejoin="round"
          />
          <circle
            cx="50"
            cy="50"
            r="43.2"
            fill="none"
            stroke="#000"
            strokeOpacity=".3"
            strokeWidth="1.5"
            strokeDasharray="0.1 2.9"
            strokeLinecap="round"
          />
          <circle className="tt-seal-face" cx="50" cy="50" r="35" fill={coin.face} />
          <circle className="tt-seal-line" cx="50" cy="50" r="40" />
          <g fill="#000" fillOpacity=".16" stroke="#000" strokeOpacity=".3" strokeWidth=".5">
            {LAUREL.map((t, i) => (
              <ellipse key={i} rx="3.6" ry="1.5" transform={t} />
            ))}
          </g>
          <path
            d="M20 38A31 31 0 0 1 40 19"
            fill="none"
            stroke="#fff"
            strokeOpacity=".55"
            strokeWidth="2.2"
            strokeLinecap="round"
          />
          <path
            d="M84 62A36 36 0 0 1 62 83"
            fill="none"
            stroke="#000"
            strokeOpacity=".18"
            strokeWidth="2"
            strokeLinecap="round"
          />
        </>
      )}
      {earned && shape === 'wax' && (
        <>
          <circle className="tt-seal-body" cx="50" cy="50" r="46" fill={`url(#${brassId})`} />
          <circle className="tt-seal-line" cx="50" cy="50" r="40" strokeDasharray="2 3" />
          <path
            className="tt-seal-wax"
            d="M50 17c7 0 9 4 15 5s11 6 12 13c1 6 4 9 3 15-1 7-4 9-6 14-3 6-9 9-15 10-6 1-9 4-15 2-7-2-12-6-14-13-2-6-5-9-4-16 1-6 5-10 8-15 4-6 9-7 16-12 1-1 3-3 0-3z"
          />
          <circle className="tt-seal-dent" cx="50" cy="50" r="26" />
          <circle
            cx="50"
            cy="50"
            r="30"
            fill="none"
            stroke="#000"
            strokeOpacity=".25"
            strokeWidth="1.2"
            strokeDasharray="1.2 2.2"
          />
          <path
            d="M44 20q-3 4-1 6M62 24q4 2 3 6M24 54q-4 1-5 5M78 40q4 2 4 6"
            fill="none"
            stroke="#fff"
            strokeOpacity=".4"
            strokeWidth="1.4"
            strokeLinecap="round"
          />
          <path d="M62 80q4 6 1 12q-3-5-5-9z" fill="#7e1f1f" stroke="#2b1e16" strokeWidth=".8" />
        </>
      )}
      {!earned && (
        <>
          <circle className="tt-seal-lit" cx="48.6" cy="48.6" r="40" />
          <circle className="tt-seal-shade" cx="51.4" cy="51.4" r="40" />
          <circle className="tt-seal-blind" cx="50" cy="50" r="40" />
          <circle className="tt-seal-blind-in" cx="50" cy="50" r="32" />
        </>
      )}
      {earned && shape === 'wax' && (
        <g
          className="tt-seal-glyph tt-seal-glyph-shadow"
          transform="translate(27.5 28.5) scale(2)"
          fill="none"
          strokeWidth="1.8"
          strokeLinecap="round"
          strokeLinejoin="round"
          dangerouslySetInnerHTML={{ __html: symbol }}
        />
      )}
      <g
        className="tt-seal-glyph"
        transform="translate(26 26) scale(2)"
        fill="none"
        strokeWidth="1.7"
        strokeLinecap="round"
        strokeLinejoin="round"
        dangerouslySetInnerHTML={{ __html: symbol }}
      />
    </svg>
  )
}
