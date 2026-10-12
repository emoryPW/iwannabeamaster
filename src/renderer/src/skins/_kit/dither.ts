// Dither utilities: Bayer 4x4 ordered dithering and a 1 art px checker pattern.

/**
 * Bayer 4x4 threshold matrix (values 0 to 15).
 * Used for ordered dithering at 25%, 50% and 75% density.
 */
export const BAYER_4X4: readonly (readonly number[])[] = [
  [0, 8, 2, 10],
  [12, 4, 14, 6],
  [3, 11, 1, 9],
  [15, 7, 13, 5]
] as const

/**
 * Whether the cell at (x, y) is lit at the given dither level (0 to 1).
 * A level of 0.25 lights 4 of 16 cells, 0.5 lights 8, 0.75 lights 12.
 */
export function ditherAt(level: number, x: number, y: number): boolean {
  const threshold = BAYER_4X4[y & 3][x & 3]
  return threshold < level * 16
}

/**
 * Count lit cells in the 4x4 matrix at a given level.
 * Useful for testing exact density.
 */
export function litCount(level: number): number {
  let count = 0
  for (let y = 0; y < 4; y++) {
    for (let x = 0; x < 4; x++) {
      if (ditherAt(level, x, y)) count++
    }
  }
  return count
}

/**
 * A 1 art px checkerboard as an SVG data URI.
 * The pattern tiles at 2x2 art px with --pq-void fill on the dark cells.
 */
export const CHECKER_URI = (() => {
  const svg = [
    '<svg xmlns="http://www.w3.org/2000/svg" width="2" height="2">',
    '<rect width="1" height="1" fill="#1A1C2C"/>',
    '<rect x="1" y="1" width="1" height="1" fill="#1A1C2C"/>',
    '</svg>'
  ].join('')
  return `data:image/svg+xml,${encodeURIComponent(svg)}`
})()
