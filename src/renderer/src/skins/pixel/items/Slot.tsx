// AchievementItem size `slot` (scr/achievements 1.1, 3; DS 4.5, 5.9): 60 x 64 art px. A 40 art px
// tier frame (round T1, hexagon T2, shield T3, star-burst T4) holding a 32 art px glyph, a 16 high
// two-line name chip and a 10 high line for the date or progress. The art helpers below are shared
// by the detail and mini sizes.
import { PixelSprite } from '../../_kit/PixelSprite'
import type { Grid } from '../../_kit/sprite'
import { ProgressBar } from '@renderer/ui/ProgressBar'
import { Icon } from '../../parts'
import {
  progressParts,
  progressText,
  thresholdText,
  useInvLang,
  useInvT
} from '../../_fallback/AchievementItem'
import { FRAME_SHAPES, frameFor, layerMask, lockGrid, shapeMask } from '../sprites/frames'
import { PIP, PIP_LOCKED, PIP_SIZE, withPips } from '../sprites/pips'
import type { FrameShape, FrameTier } from '../sprites/frames'
import type { IconName } from '@shared/iconNames'
import type { AchievementItemView } from '@shared/questViews'
import type { AchievementItemProps } from '../../types'

export type ArtSize = 28 | 40 | 48

const SPEC: Record<FrameShape, Parameters<typeof layerMask>[1]> = {
  round: { rim: false, stroke: 3, inner: true },
  hexagon: { rim: false, stroke: 3, inner: true },
  shield: { rim: false, stroke: 3, inner: true },
  burst: { rim: true, stroke: 3, inner: true }
}

const cache = new Map<string, Grid>()

/** The frame sprite for a tier, size and look; `pips` 0 draws the neutral hidden frame. */
export function frameGrid(tier: FrameTier, size: ArtSize, locked: boolean, pips: boolean): Grid {
  const key = `${tier}:${size}:${locked}:${pips}`
  const hit = cache.get(key)
  if (hit) return hit
  let grid: Grid
  if (size === 40) {
    grid = pips ? withPips(frameFor(tier, locked), tier, locked) : frameFor(tier, locked)
  } else {
    const shape = FRAME_SHAPES[tier]
    const base = layerMask(shapeMask(shape, size), SPEC[shape])
    const rows = (locked ? lockGrid(base) : base).map((r) => [...r])
    if (pips) {
      const far = size - PIP_SIZE
      const spots = [
        [0, 0],
        [far, 0],
        [0, far],
        [far, far]
      ].slice(0, tier + 1)
      const pip = locked ? PIP_LOCKED : PIP
      for (const [px, py] of spots) {
        pip.forEach((pr, j) => {
          for (let i = 0; i < PIP_SIZE; i++) {
            if (pr[i] !== '.' && rows[py + j][px + i] === '.') rows[py + j][px + i] = pr[i]
          }
        })
      }
    }
    grid = rows.map((r) => r.join(''))
  }
  cache.set(key, grid)
  return grid
}

const GLYPH_SIZE: Record<ArtSize, number> = { 28: 16, 40: 32, 48: 32 }

/** The tier frame plus its glyph; decorative (the item names itself in text). */
export function ItemArt({
  item,
  size
}: {
  item: AchievementItemView
  size: ArtSize
}): React.JSX.Element {
  const hidden = item.state === 'hidden'
  const earned = item.state === 'earned'
  const tier = (hidden ? 0 : item.tier - 1) as FrameTier
  const glyph = GLYPH_SIZE[size]
  const name = (hidden ? 'item.padlock' : `glyph.${item.glyph}`) as IconName
  const tone = earned ? undefined : item.state === 'locked' ? 'locked' : 'track'
  const offset = (size - glyph) / 2
  return (
    <span
      className="pq-item-art"
      aria-hidden="true"
      data-in-game-only={item.inGameOnly ? '' : undefined}
      style={{ '--art': size } as React.CSSProperties}
    >
      <PixelSprite
        grid={frameGrid(tier, size, !earned, !hidden)}
        ramp={earned ? `t${item.tier}` : undefined}
      />
      <span
        className="pq-item-glyph"
        data-tone={tone}
        style={{ '--off': offset } as React.CSSProperties}
      >
        <Icon name={name} size={glyph} tier={earned ? item.tier : 'ui'} />
      </span>
    </span>
  )
}

export function ItemMeter({ item }: { item: AchievementItemView }): React.JSX.Element | null {
  const t = useInvT()
  const p = progressParts(item)
  if (!p) return null
  return (
    <span className="pq-item-meter">
      <ProgressBar
        value={p.value}
        max={p.target}
        variant="strip"
        label={t('achievements.progress.label', { name: item.name })}
      />
    </span>
  )
}

export function Slot({ item, selected, testId }: AchievementItemProps): React.JSX.Element {
  const t = useInvT()
  const lang = useInvLang()
  const hidden = item.state === 'hidden'
  const line = hidden
    ? '???'
    : item.state === 'next'
      ? progressText(item, t, lang)
      : item.state === 'locked'
        ? thresholdText(item, t, lang)
        : null
  const meter = item.state === 'next' && progressParts(item) !== null
  return (
    <article
      className="pq-item"
      data-size="slot"
      data-testid={testId}
      data-state={item.state}
      data-tier={hidden ? undefined : item.tier}
      data-sync={item.sync ?? undefined}
      data-edited={item.edited ? '' : undefined}
      data-in-game-only={item.inGameOnly ? '' : undefined}
      aria-current={selected ? 'true' : undefined}
    >
      <span className="pq-item-plate">
        <ItemArt item={item} size={40} />
        {meter ? <ItemMeter item={item} /> : null}
      </span>
      <h4 className="pq-item-name">{hidden ? '???' : item.name}</h4>
      <p className="pq-item-line pq-figs">
        {item.state === 'earned' && item.earnedOn ? (
          <span data-testid="earned-date">{item.earnedOn}</span>
        ) : (
          line
        )}
      </p>
    </article>
  )
}
