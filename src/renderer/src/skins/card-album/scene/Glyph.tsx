// The twelve rank-card glyphs, a padlock and a gem, on a 40 x 40 grid in currentColor (ported from the approved mockup).
import type { CardGlyph } from '../model'

export function GlyphPaths({ name }: { name: CardGlyph | 'lock' | 'gem' }): React.JSX.Element {
  switch (name) {
    case 'tent':
      return (
        <g fill="currentColor">
          <path d="M4 34 L20 7 L36 34 Z" />
          <path d="M20 14 L28 34 H12 Z" fill="#fff" opacity=".35" />
          <path d="M2 34h36" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
        </g>
      )
    case 'sign':
      return (
        <g fill="currentColor">
          <rect x="18" y="10" width="4" height="26" />
          <path d="M6 8h22l6 5-6 5H6z" />
          <path d="M10 24h18l-4 4 4 4H10z" opacity=".6" />
        </g>
      )
    case 'paw':
      return (
        <g fill="currentColor">
          <ellipse cx="20" cy="26" rx="10" ry="8" />
          <circle cx="8" cy="16" r="4" />
          <circle cx="15" cy="9" r="4" />
          <circle cx="25" cy="9" r="4" />
          <circle cx="32" cy="16" r="4" />
        </g>
      )
    case 'anvil':
      return (
        <path d="M3 10h30c0 6-4 9-10 9v6h6v8H11v-8h6v-6C10 19 6 17 3 10z" fill="currentColor" />
      )
    case 'hero':
      return (
        <g fill="currentColor">
          <path d="M7 38c0-10 6-14 13-14s13 4 13 14z" />
          <circle cx="20" cy="14" r="8" />
          <path d="M11 13a9 9 0 0 1 18 0z" fill="#fff" opacity=".45" />
        </g>
      )
    case 'sun':
      return (
        <g fill="currentColor">
          <circle cx="26" cy="13" r="7" />
          <path d="M2 36 L16 16 L26 28 L31 22 L38 36z" />
        </g>
      )
    case 'boat':
      return (
        <g fill="currentColor">
          <path d="M19 4v24H6z" />
          <path d="M22 10v18h12z" opacity=".6" />
          <path d="M3 31h34l-6 7H9z" />
        </g>
      )
    case 'tree':
      return (
        <g fill="currentColor">
          <path d="M20 3l10 14h-5l8 11H7l8-11h-5z" />
          <rect x="18" y="28" width="4" height="9" />
        </g>
      )
    case 'castle':
      return (
        <path
          d="M4 36V10h6v4h4v-4h4v4h4v-4h4v4h4v-4h6v26H24v-9a4 4 0 0 0-8 0v9z"
          fill="currentColor"
        />
      )
    case 'gem':
      return (
        <g>
          <path d="M8 6h24l6 10-18 22L2 16z" fill="currentColor" />
          <path
            d="M2 16h36M14 6l-4 10 10 22M26 6l4 10-10 22"
            stroke="#fff"
            strokeOpacity=".5"
            strokeWidth="1.5"
            fill="none"
          />
        </g>
      )
    case 'star':
      return <path d="M20 3l5 11 12 1-9 8 3 12-11-7-11 7 3-12-9-8 12-1z" fill="currentColor" />
    case 'crown':
      return (
        <g fill="currentColor">
          <path d="M4 30L6 10l8 9 6-12 6 12 8-9 2 20z" />
          <rect x="4" y="31" width="32" height="5" />
        </g>
      )
    case 'lock':
      return (
        <g>
          <rect x="8" y="17" width="24" height="18" rx="3" fill="currentColor" />
          <path d="M13 17v-5a7 7 0 0 1 14 0v5" stroke="currentColor" strokeWidth="4" fill="none" />
        </g>
      )
  }
}

/** A glyph as a stand-alone svg (decorative). */
export function Glyph({
  name,
  className
}: {
  name: CardGlyph | 'lock' | 'gem'
  className?: string
}): React.JSX.Element {
  return (
    <svg className={className} viewBox="0 0 40 40" aria-hidden="true" focusable="false">
      <GlyphPaths name={name} />
    </svg>
  )
}
