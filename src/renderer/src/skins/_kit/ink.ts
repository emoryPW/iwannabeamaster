// SVG ink toolkit (skins-v4): deterministic, seeded helpers that return SVG path data (`d` strings).
// Pure: no react, no dom, no clock, no Math.random. The same seed always gives the same marks, so art is
// stable across renders and testable. Everything is static geometry: no filters, no animation.
// Skins may use these or draw their own curves; the helpers carry no shapes of their own.

/** mulberry32: a small seeded generator returning floats in [0, 1). */
export function inkRng(seed: number): () => number {
  let a = seed >>> 0
  return () => {
    a = (a + 0x6d2b79f5) >>> 0
    let t = a
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

const r1 = (n: number): string => String(Math.round(n * 10) / 10)

// Bounds that keep a hostile or careless option from producing a huge string or a long stall. Valid art stays far
// inside them (gaps of 2 units and up, a few hundred strokes).
const MIN_GAP = 0.5
const MIN_STEP = 1
const MAX_STROKES = 4000
const MAX_POINTS = 20000
const MAX_COORD = 1e6

const fin = (n: unknown): n is number => typeof n === 'number' && Number.isFinite(n)
/** A finite number, else the fallback. */
const num = (n: unknown, d: number): number => (fin(n) ? n : d)
const clamp = (n: number, lo: number, hi: number): number => Math.min(hi, Math.max(lo, n))
const boxOk = (b: Box): boolean =>
  fin(b?.x) &&
  fin(b.y) &&
  fin(b.w) &&
  fin(b.h) &&
  b.w > 0 &&
  b.h > 0 &&
  Math.abs(b.x) <= MAX_COORD &&
  Math.abs(b.y) <= MAX_COORD &&
  b.w <= MAX_COORD &&
  b.h <= MAX_COORD
/** Clamp v into [lo, hi] using bounds rounded inward to the 0.1 output grid, so the printed value stays in range. */
function clampOut(v: number, lo: number, hi: number): number {
  const a = Math.ceil(lo * 10) / 10
  const b = Math.floor(hi * 10) / 10
  return a > b ? (lo + hi) / 2 : clamp(v, a, b)
}

export interface Box {
  x: number
  y: number
  w: number
  h: number
}

export interface HatchOptions {
  /** Hatch angle in degrees (0 = horizontal strokes). */
  angle?: number
  /** Distance between strokes. */
  gap?: number
  /** 0..1 random shortening of each stroke. */
  breakup?: number
  /** Perpendicular wobble of each stroke end, in units. */
  jitter?: number
  seed?: number
}

/** Short parallel strokes across a box, as one path. Strokes are clipped to the box, never longer than it. */
export function hatch(box: Box, o: HatchOptions = {}): string {
  const {
    angle: angle0 = 45,
    gap: gap0 = 4,
    breakup: breakup0 = 0.3,
    jitter: jitter0 = 0.6,
    seed = 1
  } = o
  if (!boxOk(box) || !fin(gap0) || gap0 <= 0) return ''
  const angle = num(angle0, 45)
  const breakup = clamp(num(breakup0, 0.3), 0, 1)
  const jitter = clamp(Math.abs(num(jitter0, 0.6)), 0, MAX_COORD)
  const rnd = inkRng(num(seed, 1))
  const a = (angle * Math.PI) / 180
  const dx = Math.cos(a)
  const dy = Math.sin(a)
  const nx = -dy
  const ny = dx
  const cx = box.x + box.w / 2
  const cy = box.y + box.h / 2
  const half = Math.hypot(box.w, box.h) / 2
  // Never fewer than MIN_GAP apart, never more than MAX_STROKES strokes.
  const gap = Math.max(gap0, MIN_GAP, (2 * half) / MAX_STROKES)
  const parts: string[] = []
  for (let off = -half; off <= half; off += gap) {
    const t0 = -half + rnd() * breakup * half
    const t1 = half - rnd() * breakup * half
    const clipped = clipLine(
      box,
      cx + nx * off + dx * t0,
      cy + ny * off + dy * t0,
      cx + nx * off + dx * t1,
      cy + ny * off + dy * t1
    )
    if (!clipped) continue
    const [x0, y0, x1, y1] = clipped
    const j = () => (rnd() - 0.5) * 2 * jitter
    const bx = (v: number): string => r1(clampOut(v, box.x, box.x + box.w))
    const by = (v: number): string => r1(clampOut(v, box.y, box.y + box.h))
    parts.push(`M${bx(x0 + j())} ${by(y0 + j())}L${bx(x1 + j())} ${by(y1 + j())}`)
  }
  return parts.join('')
}

/** Liang-Barsky: the part of a segment inside the box, or null. */
function clipLine(
  b: Box,
  x0: number,
  y0: number,
  x1: number,
  y1: number
): [number, number, number, number] | null {
  let t0 = 0
  let t1 = 1
  const dx = x1 - x0
  const dy = y1 - y0
  const p = [-dx, dx, -dy, dy]
  const q = [x0 - b.x, b.x + b.w - x0, y0 - b.y, b.y + b.h - y0]
  for (let i = 0; i < 4; i++) {
    const pi = p[i]
    const qi = q[i]
    if (pi === 0) {
      if (qi < 0) return null
    } else {
      const r = qi / pi
      if (pi < 0) {
        if (r > t1) return null
        if (r > t0) t0 = r
      } else {
        if (r < t0) return null
        if (r < t1) t1 = r
      }
    }
  }
  if (t1 - t0 < 1e-6) return null
  return [x0 + t0 * dx, y0 + t0 * dy, x0 + t1 * dx, y0 + t1 * dy]
}

export interface Point {
  x: number
  y: number
}

export interface ContourOptions {
  /** Perpendicular wobble amplitude in units. */
  wobble?: number
  /** Approximate spacing between wobble points. */
  step?: number
  seed?: number
}

/** A hand-drawn-looking open curve through the given points: a quadratic path with seeded wobble. */
export function contour(points: readonly Point[], o: ContourOptions = {}): string {
  const { wobble: wobble0 = 1, step: step0 = 12, seed = 1 } = o
  if (!points || points.length < 2 || points.length > MAX_POINTS) return ''
  for (const p of points)
    if (!fin(p?.x) || !fin(p.y) || Math.abs(p.x) > MAX_COORD || Math.abs(p.y) > MAX_COORD) return ''
  const wobble = clamp(num(wobble0, 1), -MAX_COORD, MAX_COORD)
  const step = Math.max(num(step0, 12), MIN_STEP)
  const rnd = inkRng(num(seed, 1))
  const pts: Point[] = []
  for (let i = 0; i < points.length - 1; i++) {
    const a = points[i]
    const b = points[i + 1]
    const len = Math.hypot(b.x - a.x, b.y - a.y)
    const n = Math.min(
      Math.max(1, Math.round(len / step)),
      Math.max(1, Math.floor(MAX_POINTS / points.length))
    )
    const nx = len === 0 ? 0 : -(b.y - a.y) / len
    const ny = len === 0 ? 0 : (b.x - a.x) / len
    for (let k = 0; k < n; k++) {
      const t = k / n
      const w = k === 0 ? 0 : (rnd() - 0.5) * 2 * wobble
      pts.push({ x: a.x + (b.x - a.x) * t + nx * w, y: a.y + (b.y - a.y) * t + ny * w })
    }
  }
  pts.push(points[points.length - 1])
  let d = `M${r1(pts[0].x)} ${r1(pts[0].y)}`
  for (let i = 1; i < pts.length - 1; i++) {
    const p = pts[i]
    const nx = pts[i + 1]
    d += `Q${r1(p.x)} ${r1(p.y)} ${r1((p.x + nx.x) / 2)} ${r1((p.y + nx.y) / 2)}`
  }
  const last = pts[pts.length - 1]
  d += `L${r1(last.x)} ${r1(last.y)}`
  return d
}

export interface StippleOptions {
  /** Number of dots. */
  count?: number
  /** Dot radius range. */
  r?: readonly [number, number]
  /** Density falloff toward the box edge: 0 uniform, 1 strongly centred. */
  falloff?: number
  seed?: number
}

/** Seeded dots inside a box as one path of tiny circles (arcs). */
export function stipple(box: Box, o: StippleOptions = {}): string {
  const { count = 40, r: r0 = [0.5, 1.2], falloff: falloff0 = 0, seed = 1 } = o
  if (!boxOk(box)) return ''
  const r: readonly [number, number] = [
    clamp(num(r0?.[0], 0.5), 0, MAX_COORD),
    clamp(num(r0?.[1], 1.2), 0, MAX_COORD)
  ]
  const falloff = clamp(num(falloff0, 0), 0, 1)
  const rnd = inkRng(num(seed, 1))
  const parts: string[] = []
  const n = Math.max(0, Math.min(Math.floor(num(count, 40)), 2000))
  for (let i = 0; i < n; i++) {
    // Pulling the unit coordinate toward 0.5 thickens the centre.
    const u = 0.5 + (rnd() - 0.5) * (1 - falloff * rnd())
    const v = 0.5 + (rnd() - 0.5) * (1 - falloff * rnd())
    const rad = r[0] + rnd() * (r[1] - r[0])
    const x = box.x + u * box.w
    const y = box.y + v * box.h
    parts.push(
      `M${r1(x - rad)} ${r1(y)}a${r1(rad)} ${r1(rad)} 0 1 0 ${r1(rad * 2)} 0a${r1(rad)} ${r1(rad)} 0 1 0 ${r1(-rad * 2)} 0`
    )
  }
  return parts.join('')
}
