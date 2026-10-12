// Brush helpers for the danqing paintings: seeded, deterministic path data (no filters, no animation). The shapes are
// drawn by the scene files; these only turn control points into silhouettes, texture strokes and needle fans.
import { inkRng } from '@renderer/skins/_kit/ink'

export type Pt = readonly [number, number]

const f = (n: number): string => String(Math.round(n * 10) / 10)

/** An open smooth curve through the points (Catmull-Rom; a lower tension keeps peaks crisp). */
export function smooth(pts: readonly Pt[], tension = 0.32): string {
  if (pts.length < 2) return ''
  let d = `M${f(pts[0][0])} ${f(pts[0][1])}`
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[Math.max(0, i - 1)]
    const p1 = pts[i]
    const p2 = pts[i + 1]
    const p3 = pts[Math.min(pts.length - 1, i + 2)]
    const c1x = p1[0] + (p2[0] - p0[0]) * tension
    const c1y = p1[1] + (p2[1] - p0[1]) * tension
    const c2x = p2[0] - (p3[0] - p1[0]) * tension
    const c2y = p2[1] - (p3[1] - p1[1]) * tension
    d += `C${f(c1x)} ${f(c1y)} ${f(c2x)} ${f(c2y)} ${f(p2[0])} ${f(p2[1])}`
  }
  return d
}

/** A ridge closed down to a base line: the fill of one mountain layer. */
export function ridgeFill(pts: readonly Pt[], base: number, tension = 0.32): string {
  const last = pts[pts.length - 1]
  return `${smooth(pts, tension)}L${f(last[0])} ${f(base)}L${f(pts[0][0])} ${f(base)}Z`
}

/** y of the polyline through the points at x (linear; used to start texture strokes on the ridge). */
export function ridgeY(pts: readonly Pt[], x: number): number {
  for (let i = 0; i < pts.length - 1; i++) {
    const a = pts[i]
    const b = pts[i + 1]
    if (x >= a[0] && x <= b[0]) {
      const t = b[0] === a[0] ? 0 : (x - a[0]) / (b[0] - a[0])
      return a[1] + (b[1] - a[1]) * t
    }
  }
  return pts[pts.length - 1][1]
}

export interface CunOptions {
  count: number
  /** Stroke length range. */
  len: readonly [number, number]
  /** Strokes stop at this y at the latest. */
  floor: number
  seed: number
  /** Horizontal lean per unit of length (a slope's drift). */
  lean?: number
}

/** Long, slightly swaying strokes that hang from the ridge (披麻皴): one path. */
export function cun(ridge: readonly Pt[], o: CunOptions): string {
  const rnd = inkRng(o.seed)
  const x0 = ridge[0][0]
  const x1 = ridge[ridge.length - 1][0]
  const lean = o.lean ?? 0.12
  const parts: string[] = []
  for (let i = 0; i < o.count; i++) {
    const x = x0 + rnd() * (x1 - x0)
    const y = ridgeY(ridge, x) + 2 + rnd() * 6
    const len = o.len[0] + rnd() * (o.len[1] - o.len[0])
    const end = Math.min(o.floor, y + len)
    const h = end - y
    if (h < 4) continue
    const sway = (rnd() - 0.5) * 5
    parts.push(
      `M${f(x)} ${f(y)}q${f(sway)} ${f(h * 0.45)} ${f(h * lean + sway * 0.3)} ${f(h * 0.5)}t${f(-sway * 0.6)} ${f(h * 0.5)}`
    )
  }
  return parts.join('')
}

/** Moss dots (点苔) along a ridge, as zero-length strokes (draw with a round cap): one path. */
export function moss(ridge: readonly Pt[], count: number, seed: number, depth = 10): string {
  const rnd = inkRng(seed)
  const x0 = ridge[0][0]
  const x1 = ridge[ridge.length - 1][0]
  const parts: string[] = []
  for (let i = 0; i < count; i++) {
    const x = x0 + rnd() * (x1 - x0)
    const y = ridgeY(ridge, x) + 1 + rnd() * depth
    parts.push(`M${f(x)} ${f(y)}h0.1`)
  }
  return parts.join('')
}

/** A fan of pine needles (松针) radiating upward from a centre: one path. */
export function needles(
  cx: number,
  cy: number,
  r: number,
  n: number,
  seed: number,
  spread = 200
): string {
  const rnd = inkRng(seed)
  const parts: string[] = []
  const start = -90 - spread / 2
  for (let i = 0; i < n; i++) {
    const a = ((start + (spread * (i + rnd() * 0.6)) / n) * Math.PI) / 180
    const len = r * (0.6 + rnd() * 0.45)
    parts.push(
      `M${f(cx + Math.cos(a) * r * 0.12)} ${f(cy + Math.sin(a) * r * 0.1)}L${f(cx + Math.cos(a) * len)} ${f(cy + Math.sin(a) * len * 0.62)}`
    )
  }
  return parts.join('')
}

/** Short wave marks (water ripples) across a box: one path of low arcs. */
export function ripples(
  x: number,
  y: number,
  w: number,
  h: number,
  n: number,
  seed: number
): string {
  const rnd = inkRng(seed)
  const parts: string[] = []
  for (let i = 0; i < n; i++) {
    const px = x + rnd() * w
    const py = y + rnd() * h
    const len = 6 + rnd() * 16
    parts.push(`M${f(px)} ${f(py)}q${f(len / 2)} ${f(-1.6 - rnd())} ${f(len)} 0`)
  }
  return parts.join('')
}

/** Irregular flagstone joints across a box, seeded: one path (rows of short verticals between wavering rows). */
export function flagstones(
  x: number,
  y: number,
  w: number,
  h: number,
  rows: number,
  seed: number
): string {
  const rnd = inkRng(seed)
  const parts: string[] = []
  const rh = h / rows
  for (let r = 0; r <= rows; r++) {
    const yy = y + r * rh
    parts.push(`M${f(x)} ${f(yy)}q${f(w / 4)} ${f((rnd() - 0.5) * 2)} ${f(w / 2)} 0t${f(w / 2)} 0`)
    if (r === rows) break
    let xx = x + rnd() * 18
    while (xx < x + w) {
      parts.push(`M${f(xx)} ${f(yy)}l${f((rnd() - 0.5) * 3)} ${f(rh)}`)
      xx += 22 + rnd() * 26
    }
  }
  return parts.join('')
}
