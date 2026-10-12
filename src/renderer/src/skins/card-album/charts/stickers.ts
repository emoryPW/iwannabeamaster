// Sticker shapes shared by the mosaic canvas, its legend swatches and the branch chips.
// Each slot has its own outline (so goals differ without colour) on a unit square from -1 to 1.
import { biomeOf } from '@core/views/questLists'

export type Slot = number | 'baseline'
export type Pt = readonly [number, number]
export type Shape = { circle: true } | { pts: readonly Pt[] }

const ring = (n: number, r: number, turn: number): Pt[] =>
  Array.from({ length: n }, (_, i): Pt => {
    const a = turn + (i * 2 * Math.PI) / n
    return [+(r * Math.cos(a)).toFixed(3), +(r * Math.sin(a)).toFixed(3)]
  })

/** Eight goal shapes (slot 0..7): circle, square, diamond, triangle, hexagon, plus, inverted triangle, star. */
export const SHAPES: readonly Shape[] = [
  { circle: true },
  {
    pts: [
      [-0.85, -0.85],
      [0.85, -0.85],
      [0.85, 0.85],
      [-0.85, 0.85]
    ]
  },
  { pts: ring(4, 1.1, 0) },
  {
    pts: [
      [0, -1],
      [1, 0.8],
      [-1, 0.8]
    ]
  },
  { pts: ring(6, 1, 0) },
  {
    pts: [
      [-0.35, -1],
      [0.35, -1],
      [0.35, -0.35],
      [1, -0.35],
      [1, 0.35],
      [0.35, 0.35],
      [0.35, 1],
      [-0.35, 1],
      [-0.35, 0.35],
      [-1, 0.35],
      [-1, -0.35],
      [-0.35, -0.35]
    ]
  },
  {
    pts: [
      [0, 1],
      [1, -0.8],
      [-1, -0.8]
    ]
  },
  {
    pts: Array.from({ length: 8 }, (_, i): Pt => {
      const a = -Math.PI / 2 + (i * Math.PI) / 4
      const r = i % 2 === 0 ? 1.15 : 0.5
      return [+(r * Math.cos(a)).toFixed(3), +(r * Math.sin(a)).toFixed(3)]
    })
  }
]

/** Baseline hours: a flat bar. */
export const BASELINE_SHAPE: Shape = {
  pts: [
    [-1, -0.4],
    [1, -0.4],
    [1, 0.4],
    [-1, 0.4]
  ]
}

export const shapeOf = (slot: Slot): Shape =>
  slot === 'baseline' ? BASELINE_SHAPE : (SHAPES[((slot % 8) + 8) % 8] ?? BASELINE_SHAPE)

/** SVG path data of a shape centred at (cx, cy) with half-size s. */
export function shapePath(shape: Shape, cx: number, cy: number, s: number): string {
  if ('circle' in shape) {
    return `M${cx - s} ${cy}A${s} ${s} 0 1 0 ${cx + s} ${cy}A${s} ${s} 0 1 0 ${cx - s} ${cy}Z`
  }
  return (
    shape.pts
      .map(
        ([x, y], i) =>
          `${i === 0 ? 'M' : 'L'}${+(cx + x * s).toFixed(3)} ${+(cy + y * s).toFixed(3)}`
      )
      .join('') + 'Z'
  )
}

/** CSS variable holding the colour of a slot. */
export const slotVar = (slot: Slot): string =>
  slot === 'baseline' ? '--line-strong' : `--goal-${String((((slot % 8) + 8) % 8) + 1)}`

/** Pattern slot of a branch view: the palette slot of its colour, else its index modulo 8. */
export const branchSlot = (b: { index: number; color: string | null }): number =>
  biomeOf(b.index, b.color)

/** Slot of a mosaic cell: baseline, its branch's slot, or the branch number modulo 8 when dangling. */
export function cellSlot(
  cell: { branch: number },
  branches: readonly { index: number; color: string | null }[]
): Slot {
  if (cell.branch < 0) return 'baseline'
  const b = branches[cell.branch]
  return b ? branchSlot(b) : cell.branch % 8
}
