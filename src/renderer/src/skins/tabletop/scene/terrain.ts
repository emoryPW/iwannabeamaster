// Deterministic terrain linework for the camp plate: ridges with engraved shade strokes, pines, broadleaf trees,
// a walled hamlet and grass. Pure functions over `inkRng`; the same seed always draws the same plate.
import { inkRng, type Point } from '../../_kit/ink'

const f = (n: number): string => String(Math.round(n * 10) / 10)

export interface Ridge {
  pts: readonly Point[]
  fill: string
  line: string
  shade: string
  caps: string
}

/** A jagged ridge line across 0..700: sum of two slow waves plus seeded spikes, base y and amplitude. */
export function ridgePoints(
  seed: number,
  base: number,
  amp: number,
  step = 14,
  width = 700
): Point[] {
  const rnd = inkRng(seed)
  const p1 = rnd() * 6
  const p2 = rnd() * 6
  const out: Point[] = []
  for (let x = -step; x <= width + step; x += step * (0.7 + rnd() * 0.6)) {
    const wave = Math.sin(x / 83 + p1) * 0.55 + Math.sin(x / 31 + p2) * 0.25
    const spike = rnd() < 0.22 ? rnd() * 0.5 : rnd() * 0.12
    out.push({ x, y: base - amp * (0.5 + wave * 0.5 + spike) })
  }
  return out
}

export function polyPath(pts: readonly Point[], close: number): string {
  const head = pts.map((p, i) => `${i === 0 ? 'M' : 'L'}${f(p.x)} ${f(p.y)}`).join('')
  const last = pts[pts.length - 1]
  const first = pts[0]
  return `${head}L${f(last.x)} ${f(close)}L${f(first.x)} ${f(close)}Z`
}

export function ridgeLine(pts: readonly Point[]): string {
  return pts.map((p, i) => `${i === 0 ? 'M' : 'L'}${f(p.x)} ${f(p.y)}`).join('')
}

/** Engraved shade strokes down the right-hand (shadow) side of every peak. */
export function ridgeShade(pts: readonly Point[], floor: number, seed: number, gap = 3.2): string {
  const rnd = inkRng(seed)
  let d = ''
  for (let i = 1; i < pts.length - 1; i++) {
    const a = pts[i - 1]
    const b = pts[i]
    const c = pts[i + 1]
    if (!(b.y < a.y && b.y <= c.y)) continue
    // The lee side runs from the peak b to the next valley.
    let j = i + 1
    while (j < pts.length - 1 && pts[j + 1].y > pts[j].y) j++
    const end = pts[j]
    const span = end.x - b.x
    if (span < 8) continue
    for (let x = b.x + 2; x < end.x; x += gap * (0.8 + rnd() * 0.5)) {
      const t = (x - b.x) / span
      const y = b.y + (end.y - b.y) * t
      const len = Math.min(floor - y - 2, 7 + rnd() * 20 * (1 - t * 0.4))
      d += `M${f(x)} ${f(y + 1.5)}l${f(-len * 0.28)} ${f(len)}`
    }
  }
  return d
}

/** Snow caps: a small notched shape under each tall peak. */
export function ridgeCaps(pts: readonly Point[], minHeight: number, floor: number): string {
  let d = ''
  for (let i = 1; i < pts.length - 1; i++) {
    const b = pts[i]
    if (!(b.y < pts[i - 1].y && b.y <= pts[i + 1].y) || floor - b.y < minHeight) continue
    const w = 3.5 + (floor - b.y) * 0.05
    d += `M${f(b.x)} ${f(b.y)}L${f(b.x + w)} ${f(b.y + w * 1.15)}L${f(b.x + w * 0.45)} ${f(b.y + w * 0.95)}L${f(b.x + w * 0.05)} ${f(b.y + w * 1.45)}L${f(b.x - w * 0.4)} ${f(b.y + w * 0.9)}L${f(b.x - w)} ${f(b.y + w * 1.1)}Z`
  }
  return d
}

export interface Tree {
  body: string
  rim: string
  trunk: string
}

/** A pine: three to five staggered tiers, a lit rim on the left, a trunk. */
export function pine(x: number, y: number, h: number, seed: number): Tree {
  const rnd = inkRng(seed)
  const tiers = h > 44 ? 5 : h > 26 ? 4 : 3
  const w = h * (0.3 + rnd() * 0.06)
  const lean = (rnd() - 0.5) * 2
  let body = ''
  let rim = ''
  for (let t = 0; t < tiers; t++) {
    const k = t / tiers
    const ty = y - h + h * 0.86 * k * 0.85
    const by = Math.min(y - h * 0.12, ty + ((h * 0.86) / tiers) * 1.9)
    const half = w * (0.4 + 0.6 * ((t + 1) / tiers))
    const cx = x + lean * (1 - k) * 2
    body += `M${f(cx)} ${f(ty)}L${f(cx + half)} ${f(by)}L${f(cx + half * 0.35)} ${f(by - h * 0.03)}L${f(cx - half * 0.35)} ${f(by - h * 0.03)}L${f(cx - half)} ${f(by)}Z`
    rim += `M${f(cx - 0.6)} ${f(ty + 1)}L${f(cx - half + 0.8)} ${f(by - 0.5)}`
  }
  return {
    body,
    rim,
    trunk: `M${f(x - h * 0.035)} ${f(y)}h${f(h * 0.07)}v${f(-h * 0.14)}h${f(-h * 0.07)}Z`
  }
}

/** A broadleaf tree: a bumpy crown of overlapping arcs and a trunk. */
export function broadleaf(x: number, y: number, h: number, seed: number): Tree {
  const rnd = inkRng(seed)
  const r = h * 0.34
  let body = ''
  let rim = ''
  const cy = y - h * 0.66
  const n = 6
  const pts: Point[] = []
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2 + rnd() * 0.4
    const rr = r * (0.82 + rnd() * 0.3)
    pts.push({ x: x + Math.cos(a) * rr * 1.1, y: cy + Math.sin(a) * rr * 0.9 })
  }
  body += `M${f(pts[0].x)} ${f(pts[0].y)}`
  for (let i = 0; i < n; i++) {
    const a = pts[i]
    const b = pts[(i + 1) % n]
    const mx = (a.x + b.x) / 2 + (a.x + b.x - 2 * x) * 0.16
    const my = (a.y + b.y) / 2 + (a.y + b.y - 2 * cy) * 0.16
    body += `Q${f(mx)} ${f(my)} ${f(b.x)} ${f(b.y)}`
  }
  body += 'Z'
  for (let i = 0; i < 4; i++)
    rim += `M${f(x - r * 0.9 + i * 1.6)} ${f(cy - r * 0.2 + i * 3.2)}q${f(r * 0.3)} ${f(-r * 0.4)} ${f(r * 0.7)} ${f(-r * 0.5)}`
  return {
    body,
    rim,
    trunk: `M${f(x - h * 0.04)} ${f(y)}q${f(h * 0.02)} ${f(-h * 0.18)} ${f(-h * 0.01)} ${f(-h * 0.34)}h${f(h * 0.1)}q${f(-h * 0.02)} ${f(h * 0.16)} ${f(h * 0.02)} ${f(h * 0.34)}Z`
  }
}

/** Grass tufts: three-blade strokes. */
export function tufts(
  box: { x: number; y: number; w: number; h: number },
  n: number,
  seed: number
): string {
  const rnd = inkRng(seed)
  let d = ''
  for (let i = 0; i < n; i++) {
    const x = box.x + rnd() * box.w
    const y = box.y + rnd() * box.h
    const s = 2.5 + rnd() * 3.5
    d += `M${f(x)} ${f(y)}l${f(-s * 0.5)} ${f(-s)}M${f(x)} ${f(y)}l${f(s * 0.1)} ${f(-s * 1.25)}M${f(x)} ${f(y)}l${f(s * 0.6)} ${f(-s * 0.9)}`
  }
  return d
}

/** A walled hamlet on a rise: wall run, two towers with cone roofs, houses with gabled roofs and a few lit windows. */
export function hamlet(
  x: number,
  y: number,
  k: number
): { walls: string; roofs: string; lit: string; lines: string } {
  const s = (n: number): number => n * k
  let walls = ''
  let roofs = ''
  let lit = ''
  let lines = ''
  const house = (hx: number, hw: number, hh: number, rh: number): void => {
    walls += `M${f(x + s(hx))} ${f(y)}v${f(-s(hh))}h${f(s(hw))}v${f(s(hh))}Z`
    roofs += `M${f(x + s(hx) - s(1.5))} ${f(y - s(hh))}L${f(x + s(hx + hw / 2))} ${f(y - s(hh + rh))}L${f(x + s(hx + hw) + s(1.5))} ${f(y - s(hh))}Z`
    lines += `M${f(x + s(hx + hw / 2))} ${f(y - s(hh + rh))}v${f(s(rh))}`
    lit += `M${f(x + s(hx + hw * 0.3))} ${f(y - s(hh * 0.6))}h${f(s(1.6))}v${f(s(2))}h${f(-s(1.6))}Z`
  }
  walls += `M${f(x - s(34))} ${f(y)}h${f(s(68))}v${f(-s(7))}h${f(-s(68))}Z`
  for (let i = 0; i < 9; i++)
    lines += `M${f(x - s(34) + s(i * 8 + 2))} ${f(y - s(7))}v${f(-s(2))}h${f(s(3))}v${f(s(2))}`
  house(-24, 9, 9, 6)
  house(-12, 11, 12, 8)
  house(2, 10, 10, 7)
  house(15, 9, 8, 6)
  // towers
  for (const [tx, th] of [
    [-34, 18],
    [30, 21]
  ] as const) {
    walls += `M${f(x + s(tx))} ${f(y)}v${f(-s(th))}h${f(s(6))}v${f(s(th))}Z`
    roofs += `M${f(x + s(tx) - s(1.5))} ${f(y - s(th))}L${f(x + s(tx + 3))} ${f(y - s(th + 9))}L${f(x + s(tx + 7.5))} ${f(y - s(th))}Z`
    lit += `M${f(x + s(tx + 2))} ${f(y - s(th * 0.65))}h${f(s(2))}v${f(s(3))}h${f(-s(2))}Z`
  }
  return { walls, roofs, lit, lines }
}
