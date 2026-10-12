// The item frame of a light beat (scr/celebrations 3): 16 art px in a toast, 24 in a banner. Same tier shapes as the
// achievement item frames (round T1, hexagon T2, shield T3, star-burst T4), drawn as a pixel sprite, with a glyph inset inside it,
// the signpost, the day ring or the level number inside.
import { PixelSprite } from '../../_kit/PixelSprite'
import type { Grid } from '../../_kit/sprite'
import { Icon } from '../../parts'
import { FRAME_SHAPES, layerMask, shapeMask } from '../sprites/frames'
import type { IconName } from '@shared/iconNames'
import type { Tier } from '@shared/achievementData'

export type LightFrameSize = 16 | 24

const cache = new Map<string, Grid>()

/** A thin tier frame: outline, one ramp stroke, navy plate (the burst keeps its red rim). */
export function lightFrameGrid(tier: Tier, size: LightFrameSize): Grid {
  const key = `${String(tier)}:${String(size)}`
  let grid = cache.get(key)
  if (!grid) {
    const shape = FRAME_SHAPES[tier - 1]
    grid = layerMask(shapeMask(shape, size), {
      rim: shape === 'burst',
      stroke: 1,
      inner: false
    })
    cache.set(key, grid)
  }
  return grid
}

/** Benchmark icon: a two-board signpost (12 x 12), small enough to sit inside the toast frame. */
export const SIGNPOST: Grid = [
  '............',
  '.KKKKKKKK...',
  'KYYYYYYYYK..',
  'KYYYYYYYYYYK',
  'KYYYYYYYYK..',
  '.KKKKOOKK...',
  '....KOOK....',
  '..KKKOOKKK..',
  '.KSSSOOSSSK.',
  '..KKKOOKKK..',
  '....KOOK....',
  '............'
]

function ringGrid(): Grid {
  const n = 12
  const rows = Array.from({ length: n }, () => Array.from({ length: n }, () => '.'))
  const dots = 12
  for (let i = 0; i < dots; i++) {
    const a = (i / dots) * Math.PI * 2 - Math.PI / 2
    const x = Math.round(5.5 + 4.5 * Math.cos(a))
    const y = Math.round(5.5 + 4.5 * Math.sin(a))
    rows[y][x] = i % 3 === 0 ? 'C' : 'Y'
  }
  for (const [x, y] of [
    [5, 5],
    [6, 5],
    [5, 6],
    [6, 6]
  ]) {
    rows[y][x] = 'O'
  }
  return rows.map((r) => r.join(''))
}

/** Daily goal icon: a ring of dots around a warm core (12 x 12). */
export const DAY_RING: Grid = ringGrid()

export function LightFrame({
  size,
  tier,
  glyph,
  level
}: {
  size: LightFrameSize
  tier: Tier
  glyph: IconName | 'signpost' | 'dayRing' | null
  level?: number
}): React.JSX.Element {
  // The glyph sits inside the frame: 12 art px in the 16 toast frame, 16 in the 24 banner frame.
  const box = size === 16 ? 12 : 16
  const off = (size - box) / 2
  return (
    <span className="pq-cel-frame" data-shape={FRAME_SHAPES[tier - 1]} data-size={size}>
      <PixelSprite grid={lightFrameGrid(tier, size)} ramp={`t${String(tier)}` as 't1'} />
      <span className="pq-cel-glyph" style={{ '--off': off, '--box': box } as React.CSSProperties}>
        {glyph === 'signpost' ? (
          <PixelSprite grid={SIGNPOST} />
        ) : glyph === 'dayRing' ? (
          <PixelSprite grid={DAY_RING} />
        ) : glyph ? (
          <Icon name={glyph} size={box} tier={tier} />
        ) : (
          <span className="pq-cel-icon-num">{level ?? 0}</span>
        )}
      </span>
    </span>
  )
}
