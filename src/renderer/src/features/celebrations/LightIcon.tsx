// The picture of a light beat (scr/celebrations 3): a 16 art px item frame in a toast, a 24 art px frame in a banner,
// with the glyph of the beat's kind inside. Pixel skin only; the classic skin keeps text only.
import type { Beat } from '@core/celebration'
import type { IconName } from '@shared/iconNames'
import type { Tier } from '@shared/achievementData'
import { CelebrationArt } from '@renderer/skins'
import { definitionOf } from './beatText'

type LightGlyph = IconName | 'signpost' | 'dayRing'

const KIND_ICON: Partial<Record<Beat['kind'], LightGlyph>> = {
  dailyTarget: 'dayRing',
  benchmark: 'signpost',
  node: 'glyph.flag',
  restToken: 'item.tent',
  digest: 'item.chest'
}

/** The glyph and tier ramp of a light beat. */
export function lightIconOf(beat: Beat): { name: LightGlyph | null; tier: Tier } {
  if (beat.kind === 'achievement') {
    const def = definitionOf(beat.keys[0])
    return { name: def ? (`glyph.${def.glyph}` as IconName) : 'glyph.star', tier: def?.tier ?? 1 }
  }
  const tier = (beat.tier >= 2 ? 2 : 1) as Tier
  // The level emblem carries the level number instead of a glyph.
  if (beat.kind === 'levelUp') return { name: null, tier }
  return { name: KIND_ICON[beat.kind] ?? 'glyph.star', tier }
}

export function LightIcon({ beat, size }: { beat: Beat; size: 16 | 24 }): React.JSX.Element {
  const { name, tier } = lightIconOf(beat)
  return (
    <span
      className="pq-cel-icon"
      aria-hidden="true"
      data-testid="celebration-icon"
      data-size={size}
      data-tier={tier}
      data-icon={name ?? 'level'}
    >
      <CelebrationArt
        kind="light"
        tier={tier}
        label=""
        lightSize={size}
        lightGlyph={name}
        level={beat.level ?? undefined}
        reduceMotion
        quiet={false}
      />
    </span>
  )
}
