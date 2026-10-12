// The mini card of a light beat: a cream card with an ink rim and a candy window, filling the host's item frame
// (16 art px in a toast, 24 in a banner). Tier 1 is a mint window, tier 2 a lemon one in a gold rim (a frame colour
// only). Holds an icon, the level number, a day ring or a signpost. Static: no animation at all.
import type { IconName } from '@shared/iconNames'
import type { Tier } from '@shared/achievementData'
import { Icon } from '../../parts'

export type LightGlyph = IconName | 'signpost' | 'dayRing' | null

function DayRing(): React.JSX.Element {
  return (
    <svg viewBox="0 0 24 24" width="100%" height="100%" aria-hidden="true" focusable="false">
      <circle
        cx="12"
        cy="12"
        r="8"
        fill="none"
        stroke="currentColor"
        strokeWidth="3"
        opacity=".3"
      />
      <path
        d="M12 4a8 8 0 1 1-7.4 5"
        fill="none"
        stroke="currentColor"
        strokeWidth="3"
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

export function LightCard({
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
      <span className="ca-light-num">{level ?? 0}</span>
    )
  return (
    <span
      className="ca-light"
      data-testid="celebration-seal"
      data-size={size}
      data-tier={tier}
      data-grade={tier >= 2 ? 'gold' : 'plain'}
    >
      <span className="ca-light-win">{inner}</span>
    </span>
  )
}
