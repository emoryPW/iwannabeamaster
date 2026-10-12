// Deterministic geometry for the card album's painted scenes: ridge lines, tiered pines, rock outlines and grass tufts.
// Pure path-data helpers on top of the shared seeded generator; the same arguments always give the same marks.
import { inkRng, type Point } from '../../_kit/ink'

const r1 = (n: number): string => String(Math.round(n * 10) / 10)

/** A jagged mountain skyline through the given peaks, closed down to `base` (fill) and as an open line (edge). */
export function ridge(
  peaks: readonly Point[],
  base: number,
  seed: number,
  jag = 3
): { fill: string; edge: string } {
  const rnd = inkRng(seed)
  const pts: Point[] = []
  for (let i = 0; i < peaks.length - 1; i++) {
    const a = peaks[i]
    const b = peaks[i + 1]
    pts.push(a)
    const n = 3
    for (let k = 1; k <= n; k++) {
      const t = k / (n + 1)
      const sag = (rnd() - 0.35) * jag
      pts.push({ x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t + sag })
    }
  }
  pts.push(peaks[peaks.length - 1])
  const edge = pts.map((p, i) => `${i === 0 ? 'M' : 'L'}${r1(p.x)} ${r1(p.y)}`).join('')
  const first = pts[0]
  const last = pts[pts.length - 1]
  return { edge, fill: `${edge}L${r1(last.x)} ${base}L${r1(first.x)} ${base}Z` }
}

/** A tiered pine: scalloped skirts that widen toward the ground, centred on `cx`, standing on `baseY`. */
export function pine(cx: number, baseY: number, h: number, w: number, tiers = 5): string {
  const trunk = h * 0.14
  const body = h - trunk
  const step = body / (tiers + 0.6)
  let d = ''
  for (let i = 0; i < tiers; i++) {
    const top = baseY - h + i * step * 0.82
    const bottom = top + step * 1.7
    const half = (w / 2) * (0.38 + (0.62 * (i + 1)) / tiers)
    d += `M${r1(cx)} ${r1(top)}L${r1(cx + half)} ${r1(bottom)}Q${r1(cx + half * 0.5)} ${r1(bottom - step * 0.28)} ${r1(cx)} ${r1(bottom - step * 0.1)}Q${r1(cx - half * 0.5)} ${r1(bottom - step * 0.28)} ${r1(cx - half)} ${r1(bottom)}Z`
  }
  d += `M${r1(cx - w * 0.04)} ${r1(baseY - trunk)}h${r1(w * 0.08)}v${r1(trunk)}h${r1(-w * 0.08)}Z`
  return d
}

/** Short needle ticks along the lit side of a pine, as a single path of strokes. */
export function needles(
  cx: number,
  baseY: number,
  h: number,
  w: number,
  tiers: number,
  seed: number
): string {
  const rnd = inkRng(seed)
  const trunk = h * 0.14
  const step = (h - trunk) / (tiers + 0.6)
  let d = ''
  for (let i = 0; i < tiers; i++) {
    const top = baseY - h + i * step * 0.82
    const bottom = top + step * 1.7
    const half = (w / 2) * (0.38 + (0.62 * (i + 1)) / tiers)
    for (let k = 0; k < 4; k++) {
      const t = 0.3 + rnd() * 0.65
      const x = cx - half * t * (0.35 + rnd() * 0.5)
      const y = top + (bottom - top) * t
      d += `M${r1(x)} ${r1(y)}l${r1(-1.2 - rnd() * 1.4)} ${r1(1.6 + rnd() * 1.4)}`
    }
  }
  return d
}

/** A boulder outline with a flat lit top: an irregular polygon with rounded corners, around (cx, cy). */
export function boulder(cx: number, cy: number, rx: number, ry: number, seed: number): string {
  const rnd = inkRng(seed)
  const n = 9
  const pts: Point[] = []
  for (let i = 0; i < n; i++) {
    const a = Math.PI + (Math.PI * i) / (n - 1)
    const k = 0.84 + rnd() * 0.28
    pts.push({ x: cx + Math.cos(a) * rx * k, y: cy + Math.sin(a) * ry * k })
  }
  let d = `M${r1(cx - rx)} ${r1(cy)}`
  for (const p of pts) d += `L${r1(p.x)} ${r1(p.y)}`
  d += `L${r1(cx + rx)} ${r1(cy)}Z`
  return d
}

/** Curved grass blades fanning out of a point; one path. */
export function tuft(x: number, y: number, size: number, seed: number): string {
  const rnd = inkRng(seed)
  let d = ''
  const n = 6
  for (let i = 0; i < n; i++) {
    const lean = (i - (n - 1) / 2) * 0.55 + (rnd() - 0.5) * 0.4
    const hgt = size * (0.65 + rnd() * 0.5)
    d += `M${r1(x + i * 0.9 - 2)} ${r1(y)}Q${r1(x + lean * hgt * 0.4)} ${r1(y - hgt * 0.6)} ${r1(x + lean * hgt)} ${r1(y - hgt)}`
  }
  return d
}

/** A pointed leaf blade (fern or reed) from (x, y) leaning by `lean`, length `len`; closed path. */
export function blade(x: number, y: number, len: number, lean: number, width = 2.4): string {
  const tx = x + lean
  const ty = y - len
  return `M${r1(x - width)} ${r1(y)}Q${r1(x + lean * 0.3 - width)} ${r1(y - len * 0.6)} ${r1(tx)} ${r1(ty)}Q${r1(x + lean * 0.5 + width)} ${r1(y - len * 0.5)} ${r1(x + width)} ${r1(y)}Z`
}
