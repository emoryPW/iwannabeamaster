// Geometry helpers for pixel layouts: dots on a circle, block meters, grid snapping.

export interface Point {
  readonly x: number
  readonly y: number
}

/**
 * Place `n` dots evenly on a circle of radius `r`, snapped to integer art px.
 * Returns an array of {x, y} offsets from the centre, starting at 12 o'clock
 * (top) and going clockwise.
 */
export function dotsOnCircle(r: number, n: number): readonly Point[] {
  const points: Point[] = []
  for (let i = 0; i < n; i++) {
    // Start at top (-PI/2), go clockwise (+)
    const angle = -Math.PI / 2 + (2 * Math.PI * i) / n
    points.push({
      x: Math.round(r * Math.cos(angle)),
      y: Math.round(r * Math.sin(angle))
    })
  }
  return points
}

export interface BlockResult {
  /** Number of fully filled blocks. */
  readonly whole: number
  /** Fraction of the next partially filled block (0 to 1, exclusive). */
  readonly partial: number
}

/**
 * Divide a fraction (0 to 1) into `n` blocks.
 * Returns the number of whole blocks and the fractional part of the next one.
 */
export function blocks(fraction: number, n: number): BlockResult {
  const filled = Math.min(1, Math.max(0, fraction)) * n
  const whole = Math.floor(filled)
  const partial = filled - whole
  // Round partial to avoid floating-point noise
  return {
    whole,
    partial: Math.round(partial * 1e6) / 1e6
  }
}

/**
 * Snap a value to the nearest multiple of `step`.
 */
export function snap(value: number, step: number): number {
  return Math.round(value / step) * step
}
