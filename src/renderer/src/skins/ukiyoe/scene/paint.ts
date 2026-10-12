// Path builders for the Tokaido station print: ridges, pines, tiled roofs, plank decks, claw-edged waves and hulls.
// Pure and seeded (the same input gives the same path); every function returns SVG path data, no shapes are shared
// between pictures. Units are art units of the 700 x 374 box (scene/layout.ts).
import { hatch, inkRng, type Box } from '../../_kit/ink'

const f = (n: number): string => String(Math.round(n * 10) / 10)

export interface RidgeOptions {
  x0: number
  x1: number
  base: number
  amp: number
  bottom: number
  seed: number
  bumps?: readonly { x: number; h: number; w: number }[]
  step?: number
}

/** A mountain ridge as a smooth top line and the same line closed down to `bottom` (a fill). */
export function ridge(o: RidgeOptions): {
  top: string
  fill: string
  pts: readonly (readonly [number, number])[]
} {
  const { x0, x1, base, amp, bottom, seed, bumps = [], step = 26 } = o
  const rnd = inkRng(seed)
  const pts: [number, number][] = []
  for (let x = x0; x < x1 + step; x += step) {
    const xx = Math.min(x, x1)
    const lift = bumps.reduce((s, b) => s + b.h * Math.exp(-(((xx - b.x) / b.w) ** 2)), 0)
    const y = base - amp * (0.35 * rnd() + 0.65 * Math.abs(Math.sin(xx * 0.017 + seed))) - lift
    pts.push([xx, y])
    if (xx === x1) break
  }
  let d = `M${f(pts[0][0])} ${f(pts[0][1])}`
  for (let i = 1; i < pts.length - 1; i++) {
    const mx = (pts[i][0] + pts[i + 1][0]) / 2
    const my = (pts[i][1] + pts[i + 1][1]) / 2
    d += `Q${f(pts[i][0])} ${f(pts[i][1])} ${f(mx)} ${f(my)}`
  }
  const last = pts[pts.length - 1]
  d += `L${f(last[0])} ${f(last[1])}`
  return { top: d, fill: `${d}L${f(x1)} ${f(bottom)}L${f(x0)} ${f(bottom)}Z`, pts }
}

/**
 * Snow caps for chosen peaks of a ridge: each cap is a jagged lower edge hung from the highest sampled point within
 * `w` of `x`, closed over the top; the picture clips it to the ridge fill, so only the part inside the mountain shows.
 */
export function snowCaps(
  pts: readonly (readonly [number, number])[],
  caps: readonly { x: number; w: number; depth: number }[]
): string {
  return caps
    .map(({ x, w, depth }) => {
      const near = pts.filter((p) => Math.abs(p[0] - x) <= w)
      if (near.length === 0) return ''
      const top = near.reduce((a, b) => (b[1] < a[1] ? b : a))
      const y = top[1] + depth
      const x0 = top[0] - w * 0.9
      const x1 = top[0] + w * 0.8
      // A zig-zag lower edge, uneven on purpose (no two teeth alike).
      const teeth = [0.0, 0.18, 0.3, 0.46, 0.58, 0.75, 1.0]
      const edge = teeth
        .map((t, i) => {
          const ex = x0 + (x1 - x0) * t
          const ey = y + (i % 2 === 0 ? 0 : depth * 0.7) + ((i * 37) % 5) - 2
          return `L${f(ex)} ${f(ey)}`
        })
        .join('')
      return `M${f(x0)} ${f(top[1] - 40)}${edge}L${f(x1)} ${f(top[1] - 40)}Z`
    })
    .join('')
}

/** Slope hatching for a box (one path), strokes leaning with the ridge. */
export const slope = (box: Box, seed: number, angle = 68, gap = 5): string =>
  hatch(box, { angle, gap, breakup: 0.55, jitter: 0.5, seed })

/** Tiered pine: a trunk (centre line), flat-bottomed foliage pads and radiating needles. Origin at the trunk foot. */
export function pine(
  h: number,
  w: number,
  seed: number,
  lean = 0
): { trunk: string; pads: string[]; needles: string; bark: string } {
  const rnd = inkRng(seed)
  const trunk = `M-1.5 0C-3 ${f(-h * 0.3)} ${f(lean + 2)} ${f(-h * 0.6)} ${f(lean)} ${f(-h)}`
  const pads: string[] = []
  let needles = ''
  const tiers = 4
  for (let i = 0; i < tiers; i++) {
    const t = i / (tiers - 1)
    const cy = -h * (0.34 + 0.6 * t)
    const half = w * (1 - 0.55 * t) * (0.85 + 0.3 * rnd())
    const hh = 6 + 5 * (1 - t)
    const cx = lean * (0.3 + 0.7 * t) + (rnd() - 0.5) * 6 * (1 - t)
    pads.push(
      `M${f(cx - half)} ${f(cy)}C${f(cx - half * 0.85)} ${f(cy - hh)} ${f(cx - half * 0.35)} ${f(cy - hh * 1.5)} ${f(cx)} ${f(cy - hh * 1.1)}C${f(cx + half * 0.4)} ${f(cy - hh * 1.5)} ${f(cx + half * 0.85)} ${f(cy - hh)} ${f(cx + half)} ${f(cy)}C${f(cx + half * 0.5)} ${f(cy + hh * 0.5)} ${f(cx - half * 0.5)} ${f(cy + hh * 0.5)} ${f(cx - half)} ${f(cy)}Z`
    )
    const n = Math.round(5 + half / 3)
    for (let k = 0; k < n; k++) {
      const px = cx - half * 0.9 + (k / (n - 1)) * half * 1.8
      const py = cy - hh * (1 - Math.abs((px - cx) / half) ** 2) * 1.1
      const ang = -Math.PI / 2 + (px - cx) / half + (rnd() - 0.5) * 0.7
      const len = 3 + rnd() * 2.6
      needles += `M${f(px)} ${f(py)}l${f(Math.cos(ang) * len)} ${f(Math.sin(ang) * len)}`
    }
  }
  let bark = ''
  for (let k = 0; k < 7; k++) {
    const y = -h * (0.04 + k * 0.09)
    bark += `M${f(-1.4 + rnd())} ${f(y)}l${f(1.6)} ${f(-3.2)}`
  }
  return { trunk, pads, needles, bark }
}

/** Kawara roof: the swept outline (ridge at y0, eaves at y1, overhanging by `over`) and the tile course lines. */
export function tiledRoof(
  x0: number,
  x1: number,
  y0: number,
  y1: number,
  over: number,
  seed: number
): { shape: string; courses: string; ridgeLine: string; eave: string } {
  const rnd = inkRng(seed)
  const peak = (x0 + x1) / 2
  const shape = `M${f(peak - 18)} ${f(y0)}L${f(peak + 18)} ${f(y0)}C${f(peak + 60)} ${f(y0 + 2)} ${f(x1 - 20)} ${f(y1 - 14)} ${f(x1 + over)} ${f(y1)}Q${f(x1 + over - 4)} ${f(y1 + 4)} ${f(x1 + over - 12)} ${f(y1 + 4)}L${f(x0 - over + 12)} ${f(y1 + 4)}Q${f(x0 - over + 4)} ${f(y1 + 4)} ${f(x0 - over)} ${f(y1)}C${f(x0 + 20)} ${f(y1 - 14)} ${f(peak - 60)} ${f(y0 + 2)} ${f(peak - 18)} ${f(y0)}Z`
  let courses = ''
  const count = Math.round((x1 - x0 + over * 2) / 5.2)
  for (let i = 0; i <= count; i++) {
    const t = i / count
    const xe = x0 - over + t * (x1 - x0 + over * 2)
    const xt = peak - 18 + t * 36
    const ye = y1 - 1 - (rnd() - 0.5) * 0.8
    courses += `M${f(xt)} ${f(y0 + 1.5)}Q${f((xt + xe) / 2 + (t - 0.5) * 6)} ${f((y0 + ye) / 2 + 2)} ${f(xe)} ${f(ye)}`
  }
  const ridgeLine = `M${f(peak - 20)} ${f(y0 - 1.5)}L${f(peak + 20)} ${f(y0 - 1.5)}`
  const eave = `M${f(x0 - over + 6)} ${f(y1 + 2)}H${f(x1 + over - 6)}`
  return { shape, courses, ridgeLine, eave }
}

/** Deck planks seen from the front-right: board lines (left to right) and staggered butt joints. */
export function planks(
  x0: number,
  x1: number,
  y0: number,
  y1: number,
  rows: number,
  seed: number
): { boards: string; joints: string; grain: string } {
  const rnd = inkRng(seed)
  let boards = ''
  let joints = ''
  let grain = ''
  for (let r = 0; r <= rows; r++) {
    const y = y0 + (r / rows) * (y1 - y0)
    boards += `M${f(x0)} ${f(y)}H${f(x1)}`
    if (r === rows) break
    const yn = y0 + ((r + 1) / rows) * (y1 - y0)
    let x = x0 + rnd() * 24
    while (x < x1) {
      joints += `M${f(x)} ${f(y)}V${f(yn)}`
      x += 34 + rnd() * 38
    }
    for (let g = 0; g < 7; g++) {
      const gx = x0 + rnd() * (x1 - x0 - 30)
      const gy = y + (yn - y) * (0.25 + rnd() * 0.5)
      grain += `M${f(gx)} ${f(gy)}h${f(10 + rnd() * 20)}`
    }
  }
  return { boards, joints, grain }
}

/** Fine clapboard wall strokes (vertical, slightly uneven) in a box. */
export function boardsV(box: Box, gap: number, seed: number): string {
  const rnd = inkRng(seed)
  let d = ''
  for (let x = box.x + gap; x < box.x + box.w; x += gap) {
    const a = rnd() * 3
    d += `M${f(x)} ${f(box.y + a)}V${f(box.y + box.h - rnd() * 3)}`
  }
  return d
}

/**
 * A wave crest with claw fingers. Local origin at the base left of the curl; width about `s` * 40, height `s` * 22.
 * Returns the body curl and the claw hooks as two paths so they take different line weights.
 */
export function crest(s: number, seed: number): { body: string; claws: string; foam: string } {
  const rnd = inkRng(seed)
  const body = `M0 0C${f(8 * s)} ${f(-4 * s)} ${f(14 * s)} ${f(-20 * s)} ${f(28 * s)} ${f(-22 * s)}C${f(37 * s)} ${f(-23 * s)} ${f(42 * s)} ${f(-16 * s)} ${f(38 * s)} ${f(-9 * s)}C${f(35 * s)} ${f(-13 * s)} ${f(30 * s)} ${f(-14 * s)} ${f(26 * s)} ${f(-10 * s)}C${f(31 * s)} ${f(-9 * s)} ${f(32 * s)} ${f(-3 * s)} ${f(30 * s)} ${f(2 * s)}Z`
  let claws = ''
  for (let i = 0; i < 5; i++) {
    const t = i / 4
    const x = (22 + t * 15) * s
    const y = (-21 + t * 3) * s
    const l = (4 + rnd() * 3) * s
    claws += `M${f(x)} ${f(y)}q${f(l * 0.8)} ${f(-l * 0.3)} ${f(l * 0.7)} ${f(l * 0.9)}q${f(-l * 0.2)} ${f(-l * 0.5)} ${f(-l * 0.5)} ${f(-l * 0.4)}`
  }
  let foam = ''
  for (let i = 0; i < 9; i++) {
    const x = (6 + rnd() * 30) * s
    const y = (-4 - rnd() * 14) * s
    foam += `M${f(x)} ${f(y)}h${f(0.1)}`
  }
  return { body, claws, foam }
}

/** Water ripple dashes across a box: short horizontal strokes, denser and longer near the bottom. */
export function ripples(box: Box, seed: number, rows: number): string {
  const rnd = inkRng(seed)
  let d = ''
  for (let r = 0; r < rows; r++) {
    const t = (r + 0.5) / rows
    const y = box.y + t * box.h
    let x = box.x + rnd() * 20
    const len = 6 + t * 16
    while (x < box.x + box.w) {
      const l = len * (0.5 + rnd())
      d += `M${f(x)} ${f(y)}q${f(l / 2)} ${f(-1 - t * 1.4)} ${f(l)} 0`
      x += l + 8 + rnd() * (22 - t * 10)
    }
  }
  return d
}

/** Sail battens: horizontal lines across a quad sail (top-left, top-right, bottom-right, bottom-left). */
export function battens(
  tl: readonly [number, number],
  tr: readonly [number, number],
  br: readonly [number, number],
  bl: readonly [number, number],
  n: number
): string {
  let d = ''
  for (let i = 1; i < n; i++) {
    const t = i / n
    const lx = tl[0] + (bl[0] - tl[0]) * t
    const ly = tl[1] + (bl[1] - tl[1]) * t
    const rx = tr[0] + (br[0] - tr[0]) * t
    const ry = tr[1] + (br[1] - tr[1]) * t
    d += `M${f(lx)} ${f(ly)}L${f(rx)} ${f(ry)}`
  }
  return d
}
