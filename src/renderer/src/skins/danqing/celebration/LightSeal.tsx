// The small coin or seal of a light beat: a round coin (tier 1) or a square seal (tier 2 and up), 28 px in a toast and
// 40 px in a banner. Holds an icon, the level number, a day ring or a signpost. Static: no animation at all.
import type { IconName } from '@shared/iconNames'
import type { Tier } from '@shared/achievementData'
import { Icon } from '../../parts'

export type LightGlyph = IconName | 'signpost' | 'dayRing' | null

function Ring(): React.JSX.Element {
  return (
    <svg viewBox="0 0 24 24" width="100%" height="100%" aria-hidden="true" focusable="false">
      <path
        d="M12 4.5a7.5 7.5 0 1 0 6.6 4"
        fill="none"
        stroke="currentColor"
        strokeWidth="2.4"
        strokeLinecap="round"
      />
      <circle cx="12" cy="12" r="2" fill="currentColor" />
    </svg>
  )
}

function Signpost(): React.JSX.Element {
  return (
    <svg viewBox="0 0 24 24" width="100%" height="100%" aria-hidden="true" focusable="false">
      <path
        d="M12 3v18M5 5h12l2 3-2 3H5zM7 13h12v5H7z"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinejoin="round"
      />
    </svg>
  )
}

export function LightSeal({
  size,
  tier,
  glyph,
  level
}: {
  size: 16 | 24
  tier: Tier
  glyph: LightGlyph
  level?: number
}): React.JSX.Element {
  const inner =
    glyph === 'dayRing' ? (
      <Ring />
    ) : glyph === 'signpost' ? (
      <Signpost />
    ) : glyph ? (
      <Icon name={glyph} size={size === 24 ? 24 : 16} />
    ) : (
      <span className="dq-light-num">{level ?? 0}</span>
    )
  return (
    <span
      className="dq-light"
      data-testid="celebration-seal"
      data-size={size}
      data-tier={tier}
      data-shape={tier >= 2 ? 'square' : 'round'}
    >
      {inner}
    </span>
  )
}
