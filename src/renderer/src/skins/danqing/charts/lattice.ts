// Lattice tile patterns shared by the mosaic canvas, its legend swatches and the branch chips.
// Each pattern is SVG path data in a 12 x 12 tile (the canvas draws the same data through Path2D).
import { biomeOf } from '@core/views/questLists'

export type Slot = number | 'baseline'

export interface PatternDef {
  /** Outline path data (stroked with the line colour). */
  stroke?: string
  /** Filled path data. */
  fill?: string
}

const circle = (cx: number, cy: number, r: number): string =>
  `M${cx - r} ${cy}A${r} ${r} 0 1 0 ${cx + r} ${cy}A${r} ${r} 0 1 0 ${cx - r} ${cy}Z`

/** Eight branch patterns (slot 0..7): meander, scales, lozenge, coin, lattice, tortoise-shell, pearls, checker. */
export const PATTERNS: readonly PatternDef[] = [
  { stroke: 'M1 11V1H11V11H3V3H9V8H5V5' },
  {
    stroke:
      'M0 12A6 6 0 0 1 12 12M2.5 12A3.5 3.5 0 0 1 9.5 12M-6 6A6 6 0 0 1 6 6M-3.5 6A3.5 3.5 0 0 1 3.5 6M6 6A6 6 0 0 1 18 6M8.5 6A3.5 3.5 0 0 1 15.5 6'
  },
  { stroke: 'M6 0L12 6L6 12L0 6ZM6 3L9 6L6 9L3 6Z' },
  { stroke: [circle(6, 6, 4.5), 'M4.5 4.5H7.5V7.5H4.5Z'].join('') },
  { stroke: 'M0 3H12M0 9H12M3 0V12M9 0V12' },
  { stroke: 'M3 1.5L9 1.5L12 6L9 10.5L3 10.5L0 6Z' },
  { fill: [circle(3, 3, 1.5), circle(9, 3, 1.5), circle(3, 9, 1.5), circle(9, 9, 1.5)].join('') },
  { fill: 'M0 0H6V6H0ZM6 6H12V12H6Z' }
]

/** Baseline hours: fine horizontal lines on the pale bronze. */
export const BASELINE_PATTERN: PatternDef = { stroke: 'M0 3H12M0 9H12' }
/** Hours not yet earned: faint dots on the unlit lacquer. */
export const FOG_PATTERN: PatternDef = { fill: [circle(3, 3, 0.9), circle(9, 9, 0.9)].join('') }

export const patternOf = (slot: Slot): PatternDef =>
  slot === 'baseline' ? BASELINE_PATTERN : (PATTERNS[((slot % 8) + 8) % 8] ?? BASELINE_PATTERN)

/** CSS variable holding the base colour of a slot. */
export const slotVar = (slot: Slot): string =>
  slot === 'baseline' ? '--ink-soft' : `--goal-${String((((slot % 8) + 8) % 8) + 1)}`

/** Dark bases (stone blue, wisteria, cinnabar, indigo) take paper-white pattern lines, the rest ink lines. */
const LIGHT_LINES = new Set<Slot>([1, 3, 4, 6])
export const lightLines = (slot: Slot): boolean => LIGHT_LINES.has(slot)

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
