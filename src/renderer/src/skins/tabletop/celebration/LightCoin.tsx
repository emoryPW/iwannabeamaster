// The small coin of a light beat: a brass coin (tier 1) or a gilt coin with a milled rim (tier 2), 24 px in a toast,
// 36 px in a banner. Holds an icon, the level number, a day ring or a signpost. Static: no animation at all.
import type { IconName } from '@shared/iconNames'
import type { Tier } from '@shared/achievementData'
import { Icon } from '../../parts'

export type LightGlyph = IconName | 'signpost' | 'dayRing' | null

function DayRing(): React.JSX.Element {
  return (
    <svg viewBox="0 0 24 24" width="100%" height="100%" aria-hidden="true" focusable="false">
      <circle cx="12" cy="13" r="7.5" fill="none" stroke="currentColor" strokeWidth="2" />
      <path
        d="M12 8.5V13l3 2M9.5 3.5h5M12 3.5V5.5"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
      />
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
        strokeWidth="2"
        strokeLinejoin="round"
      />
    </svg>
  )
}

export function LightCoin({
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
      <DayRing />
    ) : glyph === 'signpost' ? (
      <Signpost />
    ) : glyph ? (
      <Icon name={glyph} size={size === 24 ? 24 : 16} />
    ) : (
      <span className="tt-light-num">{level ?? 0}</span>
    )
  return (
    <span
      className="tt-light"
      data-testid="celebration-seal"
      data-size={size}
      data-tier={tier}
      data-shape={tier >= 2 ? 'gilt' : 'round'}
    >
      {inner}
    </span>
  )
}
