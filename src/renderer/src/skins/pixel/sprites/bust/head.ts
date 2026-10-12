// Bust human head in 32-space: the skull, hairline, forehead, temples, cheekbones and tapered jaw
// of the 32 x 32 portrait and the 24 x 24 token. It is the head under any cap or helm and the same
// with or without headwear. Original shape: a flat-topped skull with cut corners, straight
// temples, the widest line at the cheekbones, then a jaw that narrows a pixel a row to a flat chin.
// Rows are half widths about the axis x 16 (cells 16 - w to 15 + w); 0 means no head on that row.

/** Half width of the head interior per 32-space row (hair and skin), rows 0 to 31. */
export const HEAD_HW: readonly number[] = [
  0, 0, 5, 7, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 7, 7, 6, 5, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0
]
/** Hair covers the skull above this row; the hairline is straight and the forehead starts here. */
export const HAIRLINE = 7
/** Rows beside the face (sideburns) and their width. */
const BURN = 12

/**
 * Rows of the cap, helm or crown base above the forehead and half widths (one wider than the
 * skull). Tier 3 starts lower, so the halo has room above it. Cap rows end at the brim row.
 */
export const CAP_HW: readonly number[] = [0, 6, 7, 8, 9, 9, 9, 9]
export const CAP_TOP_T3 = 4
export const BRIM_ROW = 7

/** Role of a 32-space point inside the head: hair, skin or nothing. */
export function headRole(x: number, y: number): 'hair' | 'skin' | null {
  const row = Math.floor(y)
  const w = HEAD_HW[row] ?? 0
  const dx = Math.abs(x - 16)
  if (w === 0 || dx >= w) return null
  if (row < HAIRLINE) return 'hair'
  if (row <= BURN && dx >= w - 2) return 'hair'
  if (row <= BURN + 2 && dx >= w - 1) return 'hair'
  return 'skin'
}

/** True when a point is under the cap of a tier (the brim row included). */
export function underCap(x: number, y: number, t3: boolean): boolean {
  const row = Math.floor(y)
  if (row > BRIM_ROW || (t3 && row < CAP_TOP_T3)) return false
  const w = t3 && row === CAP_TOP_T3 ? 6 : (CAP_HW[row] ?? 0)
  return w > 0 && Math.abs(x - 16) < w
}
