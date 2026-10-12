// Continuous relative heat of one practice day (Stats heatmap): pure, display only.
// It never trims or rounds the seconds; it only decides how bright a tile is drawn.

/** Smallest reference: 30 min, so a short week does not paint every day at full heat. */
export const HEAT_MIN_REF_SEC = 1800

/** Steepness of the log curve: h = ln(1 + K * sec / R) / ln(1 + K). */
export const HEAT_CURVE = 6

export interface HeatReading {
  /** 0 for no practice, otherwise log-scaled share of the reference, 0..1. */
  intensity: number
  /** True when the day is far beyond the usual range (longer than the reference), so the tile shows a notch. */
  clipped: boolean
  referenceSec: number
}

const positive = (sec: number): boolean => Number.isFinite(sec) && sec > 0

/**
 * Reference seconds R: the longest ordinary practice day. With x the sorted positive days,
 * q1 = x[floor(0.25 (n - 1))], q3 = x[floor(0.75 (n - 1))] and the log-scale Tukey fence
 * F = q3 * max(2, (q3 / q1) ** 1.5), R = max(1800, the largest x <= F). Only true outliers
 * lie above R; the quantiles never read the longest day, so it cannot move R.
 */
export function heatReference(secs: readonly number[]): number {
  const x = secs.filter(positive).sort((a, b) => a - b)
  const n = x.length
  if (n === 0) return HEAT_MIN_REF_SEC
  const q1 = x[Math.floor(0.25 * (n - 1))] ?? 0
  const q3 = x[Math.floor(0.75 * (n - 1))] ?? 0
  const fence = q3 * Math.max(2, (q3 / q1) ** 1.5)
  let top = 0
  for (const v of x) if (v <= fence) top = v
  return Math.max(HEAT_MIN_REF_SEC, top)
}

/** Heat of one day against a reference: h = clamp(ln(1 + K sec / R) / ln(1 + K), 0, 1), K = HEAT_CURVE. */
export function heatOf(sec: number, referenceSec: number): HeatReading {
  const ref = positive(referenceSec) ? referenceSec : HEAT_MIN_REF_SEC
  if (!positive(sec)) return { intensity: 0, clipped: false, referenceSec: ref }
  const h = Math.log(1 + (HEAT_CURVE * sec) / ref) / Math.log(1 + HEAT_CURVE)
  return { intensity: Math.max(0, Math.min(1, h)), clipped: sec > ref, referenceSec: ref }
}

/** Readings for a list of days, in the same order. */
export function heatReadings(secs: readonly number[]): HeatReading[] {
  const ref = heatReference(secs)
  return secs.map((s) => heatOf(s, ref))
}

interface MaybeHeat {
  sec: number
  intensity?: number
  clipped?: boolean
  referenceSec?: number
}

/** Cells with the three heat fields filled from the raw seconds when a caller left them out. */
export function withHeat<T extends MaybeHeat>(
  cells: readonly T[]
): (T & { intensity: number; clipped: boolean; referenceSec: number })[] {
  const ref = heatReference(cells.map((c) => c.sec))
  return cells.map((c) => {
    const own = c.intensity !== undefined && c.clipped !== undefined
    const r = heatOf(c.sec, c.referenceSec ?? ref)
    return {
      ...c,
      intensity: own && Number.isFinite(c.intensity) ? (c.intensity as number) : r.intensity,
      clipped: own ? (c.clipped as boolean) : r.clipped,
      referenceSec: c.referenceSec ?? ref
    }
  })
}

/** "42.5": relative heat as a percent with one decimal (display only; colour uses the float). */
export const heatPercent = (intensity: number): string =>
  (Math.max(0, Math.min(1, Number.isFinite(intensity) ? intensity : 0)) * 100).toFixed(1)

/** Blend share for CSS color-mix, two decimals of a percent, never a bucket. */
export const heatMixPercent = (intensity: number): string =>
  (Math.max(0, Math.min(1, Number.isFinite(intensity) ? intensity : 0)) * 100).toFixed(3)

/** Fill of a heat tile: the zero well, or a straight blend of the two heat endpoints. */
export const heatFill = (intensity: number): string =>
  intensity > 0
    ? `color-mix(in srgb, var(--pq-heat-high) ${heatMixPercent(intensity)}%, var(--pq-heat-low))`
    : 'var(--pq-heat-well)'
