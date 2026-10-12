// Woodblock tile patterns shared by the mosaic canvas, its legend swatches and the branch chips.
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

/** Eight dungeon floor patterns (slot 0..7): quarter slabs, running-bond brick, checker, lozenge, cobbles, hex tiles, chevron, studs. */
export const PATTERNS: readonly PatternDef[] = [
  { stroke: 'M0 6H12M6 0V12M0 0H12V12H0Z' },
  { stroke: 'M0 3H12M0 6H12M0 9H12M3 0V3M9 0V3M6 3V6M3 6V9M9 6V9M6 9V12' },
  { fill: 'M0 0H6V6H0ZM6 6H12V12H6Z' },
  { stroke: 'M6 0L12 6L6 12L0 6ZM6 3L9 6L6 9L3 6Z' },
  {
    stroke: [
      circle(0, 0, 6),
      circle(12, 0, 6),
      circle(0, 12, 6),
      circle(12, 12, 6),
      circle(6, 6, 6)
    ].join('')
  },
  { stroke: 'M3 1.5L9 1.5L12 6L9 10.5L3 10.5L0 6Z' },
  { stroke: 'M0 6L3 0L6 6L9 0L12 6M0 12L3 6L6 12L9 6L12 12' },
  { fill: [circle(3, 3, 1.3), circle(9, 9, 1.3)].join('') }
]

/** Baseline hours: fine horizontal lines on soft ink. */
export const BASELINE_PATTERN: PatternDef = { stroke: 'M0 3H12M0 9H12' }
/** Hours not yet earned: faint dots on the sunken parchment. */
export const FOG_PATTERN: PatternDef = { fill: [circle(3, 3, 0.9), circle(9, 9, 0.9)].join('') }

export const patternOf = (slot: Slot): PatternDef =>
  slot === 'baseline' ? BASELINE_PATTERN : (PATTERNS[((slot % 8) + 8) % 8] ?? BASELINE_PATTERN)

/** CSS variable holding the base colour of a slot. */
export const slotVar = (slot: Slot): string =>
  slot === 'baseline' ? '--ink-soft' : `--goal-${String((((slot % 8) + 8) % 8) + 1)}`

/** Dark bases (forest, wax red, plum, slate blue, leather, soft ink) take light pattern lines, the rest ink lines. */
const LIGHT_LINES = new Set<Slot>([1, 2, 4, 5, 7, 'baseline'])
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
