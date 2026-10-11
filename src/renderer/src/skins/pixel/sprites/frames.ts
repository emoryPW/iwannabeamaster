// Item frames (DS 4.5, 5.9): 40 x 40, four shapes (round T1, hexagon T2, shield T3, star-burst T4),
// each earned (ramp letters h l b s, outline K, plate N) and locked (silhouette plus dither).
// Shapes are computed once from masks; the grids are plain letter rows for PixelSprite.
import type { Grid } from '../../_kit/sprite'

export const FRAME_SIZE = 40

export type FrameShape = 'round' | 'hexagon' | 'shield' | 'burst'
/** Tier index 0..3 (T1..T4) to shape. */
export const FRAME_SHAPES: readonly [FrameShape, FrameShape, FrameShape, FrameShape] = [
  'round',
  'hexagon',
  'shield',
  'burst'
]

export type Mask = readonly (readonly boolean[])[]

/** True when the cell centre (x, y) of a size x size box is inside the shape. */
function inside(shape: FrameShape, size: number, x: number, y: number): boolean {
  const half = size / 2
  const dx = x + 0.5 - half
  const dy = y + 0.5 - half
  switch (shape) {
    case 'round':
      return dx * dx + dy * dy <= half * half
    case 'hexagon': {
      const inset = (Math.abs(dy) / half) * (size / 4)
      return x + 0.5 >= inset && x + 0.5 <= size - inset
    }
    case 'shield': {
      const cut = Math.round(size / 5)
      const edge = Math.max(0, cut - y)
      const knee = Math.round(size * 0.53)
      if (y <= knee) return x >= edge && x < size - edge
      const t = (y - knee) / (size - knee)
      const w = Math.max(1.5, half * (1 - Math.pow(t, 1.8)))
      return Math.abs(dx) <= w
    }
    case 'burst': {
      const a = half * 0.7
      return (Math.abs(dx) <= a && Math.abs(dy) <= a) || Math.abs(dx) + Math.abs(dy) <= half
    }
  }
}

export function shapeMask(shape: FrameShape, size: number): Mask {
  return Array.from({ length: size }, (_, y) =>
    Array.from({ length: size }, (_, x) => inside(shape, size, x, y))
  )
}

/** Euclidean depth: 1 for a cell next to the outside, 2 for the next layer, 0 outside the shape. */
export function depthMap(mask: Mask): number[][] {
  const h = mask.length
  const w = mask[0].length
  const outside: [number, number][] = []
  for (let y = -1; y <= h; y++) {
    for (let x = -1; x <= w; x++) {
      if (y < 0 || x < 0 || y >= h || x >= w || !mask[y][x]) outside.push([x, y])
    }
  }
  return mask.map((row, y) =>
    row.map((on, x) => {
      if (!on) return 0
      let best = Infinity
      for (const [ox, oy] of outside) best = Math.min(best, (ox - x) ** 2 + (oy - y) ** 2)
      return Math.ceil(Math.sqrt(best) - 1e-9)
    })
  )
}

export interface LayerSpec {
  /** Draw a 1 art px red rim (`R`) outside the void outline (tier 4). */
  rim: boolean
  /** Stroke layers (ramp light with highlight and shade edges). */
  stroke: number
  /** Draw a void line on the inner side of the stroke. */
  inner: boolean
}

/** Turn a mask into letter rows: rim R, outline K, stroke l/h/s, base b, inner K, plate N. */
export function layerMask(mask: Mask, spec: LayerSpec): Grid {
  const depth = depthMap(mask)
  const d = (x: number, y: number): number => depth[y]?.[x] ?? 0
  const outline = spec.rim ? 2 : 1
  const strokeEnd = outline + spec.stroke
  return depth.map((row, y) =>
    row
      .map((v, x) => {
        if (v === 0) return '.'
        if (spec.rim && v === 1) return 'R'
        if (v === outline) return 'K'
        if (v <= strokeEnd) {
          if (v === strokeEnd && spec.stroke > 1) return 'b'
          if (v === outline + 1) {
            const lit = d(x, y - 1) < v || d(x - 1, y) < v
            const dark = d(x, y + 1) < v || d(x + 1, y) < v
            if (lit && !dark) return 'h'
            if (dark && !lit) return 's'
          }
          return 'l'
        }
        if (spec.inner && v === strokeEnd + 1) return 'K'
        return 'N'
      })
      .join('')
  )
}

/** Locked version: same lit cells, every ramp cell becomes a slate and ink dither. */
export function lockGrid(grid: Grid): Grid {
  return grid.map((row, y) =>
    [...row]
      .map((c, x) => (c === '.' || c === 'K' || c === 'N' ? c : (x + y) % 2 ? 'I' : 'Z'))
      .join('')
  )
}

const SPEC: Record<FrameShape, LayerSpec> = {
  round: { rim: false, stroke: 3, inner: true },
  hexagon: { rim: false, stroke: 3, inner: true },
  shield: { rim: false, stroke: 3, inner: true },
  burst: { rim: true, stroke: 3, inner: true }
}

type Four = readonly [Grid, Grid, Grid, Grid]

/** The four earned frames, index = tier 0..3; draw with ramp `t1`..`t4`. */
export const FRAMES_EARNED: Four = [
  layerMask(shapeMask('round', FRAME_SIZE), SPEC.round),
  layerMask(shapeMask('hexagon', FRAME_SIZE), SPEC.hexagon),
  layerMask(shapeMask('shield', FRAME_SIZE), SPEC.shield),
  layerMask(shapeMask('burst', FRAME_SIZE), SPEC.burst)
]

/** The four locked frames: no ramp needed. */
export const FRAMES_LOCKED: Four = [
  lockGrid(FRAMES_EARNED[0]),
  lockGrid(FRAMES_EARNED[1]),
  lockGrid(FRAMES_EARNED[2]),
  lockGrid(FRAMES_EARNED[3])
]

export type FrameTier = 0 | 1 | 2 | 3

export function frameFor(tier: FrameTier, locked = false): Grid {
  return (locked ? FRAMES_LOCKED : FRAMES_EARNED)[tier]
}
