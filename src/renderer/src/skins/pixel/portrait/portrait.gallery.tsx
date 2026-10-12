// Gallery: every size x tier, null and archived (dev and capture only).
import type { HeroView } from '@shared/questViews'
import { part } from '../parts/MasteryPortrait'

const P = part.component
const hero = (tier: 0 | 1 | 2 | 3, archived = false): HeroView =>
  ({
    masteryId: 'm',
    title: 'Mastery',
    color: null,
    archived,
    outfit: { tier, nextTier: tier === 3 ? null : ((tier + 1) as 1 | 2 | 3), nextAtHours: 250 }
  }) as unknown as HeroView
const slots = ['Head: Cap', 'Body: Tunic', 'Hand: Staff'] as const
const row: React.CSSProperties = {
  display: 'flex',
  gap: 16,
  alignItems: 'flex-end',
  flexWrap: 'wrap'
}

export function PortraitGallery(): React.JSX.Element {
  const tiers = [0, 1, 2, 3] as const
  return (
    <div style={{ background: 'var(--pq-navy)', padding: 16, display: 'grid', gap: 16 }}>
      {(['hud', 'token', 'hero'] as const).map((size) => (
        <div key={size} style={row}>
          {tiers.map((t) => (
            <P key={t} hero={hero(t)} size={size} />
          ))}
          <P hero={hero(2, true)} size={size} />
          <P hero={null} size={size} />
        </div>
      ))}
      <div style={row}>
        {tiers.map((t) => (
          <P key={t} hero={hero(t)} size="sheet" showNextOutfit labels={{ slots }} />
        ))}
        <P hero={hero(1, true)} size="sheet" showNextOutfit labels={{ slots }} />
        <P hero={null} size="sheet" labels={{ slots }} />
      </div>
    </div>
  )
}
