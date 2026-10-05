// Bonsai (PLAN 8.3): a seeded L-system pine. Trunk = log10(1+h)/log10(10001); up to 8 branches of length
// 0.35 + 0.65*sqrt(progress); blossoms for reached benchmarks; gold at 10,000 h. Every random draw is keyed by
// (seed, element), so adding hours never reshuffles what is already grown.
import type { Palette } from './palette'
import { el, hash32, num, rng, svgRoot } from './svg'

export const BONSAI_MAX_BRANCHES = 8
export const BONSAI_MAX_SEGMENTS = 1200
export const BONSAI_MAX_BLOSSOMS = 30

export interface BonsaiInput {
  seed: string
  hours: number
  /** Progress 0..1 of each level-1 sub-goal (first 8 used). */
  branches?: readonly number[]
  /** Reached benchmarks. */
  blossoms?: number
}

export interface Segment {
  x1: number
  y1: number
  x2: number
  y2: number
  w: number
  kind: 'trunk' | 'branch' | 'needle'
}
export interface Pad {
  x: number
  y: number
  r: number
}
export interface BonsaiLayout {
  segments: Segment[]
  pads: Pad[]
  blossoms: Pad[]
  gold: boolean
  trunkFrac: number
  /** Top of the crown (smaller y is higher). */
  top: number
}

const BASE_X = 100
const BASE_Y = 166

export function trunkFraction(hours: number): number {
  const h = Math.max(0, hours)
  return Math.min(1, Math.log10(1 + h) / Math.log10(10001))
}

export function layoutBonsai(input: BonsaiInput): BonsaiLayout {
  const frac = trunkFraction(input.hours)
  const seed = hash32(input.seed)
  const R = (tag: string): (() => number) => rng(seed ^ hash32(tag))
  const segments: Segment[] = []
  const pads: Pad[] = []
  const push = (s: Segment): void => {
    if (segments.length < BONSAI_MAX_SEGMENTS) segments.push(s)
  }

  const height = 18 + 112 * frac
  const phase = R('phase')() * Math.PI * 2
  const amp = 4 + R('amp')() * 6
  const at = (t: number): { x: number; y: number } => ({
    x: BASE_X + amp * Math.sin(t * 2.4 + phase) * t,
    y: BASE_Y - height * t
  })

  const n = 2 + Math.floor(frac * 18)
  const baseW = 2.2 + 4.8 * frac
  for (let k = 0; k < n; k++) {
    const a = at(k / n)
    const b = at((k + 1) / n)
    push({
      x1: a.x,
      y1: a.y,
      x2: b.x,
      y2: b.y,
      w: Math.max(0.6, baseW * (1 - 0.7 * (k / n))),
      kind: 'trunk'
    })
  }
  const tip = at(1)
  pads.push({ x: tip.x, y: tip.y - 2, r: 5 + 5 * frac })

  const branches = (input.branches ?? []).slice(0, BONSAI_MAX_BRANCHES)
  const maxLen = 16 + 30 * frac
  branches.forEach((raw, i) => {
    const progress = Math.max(0, Math.min(1, raw))
    const r = R(`b${i}`)
    const t = 0.22 + (0.7 * (i + 0.5)) / Math.max(branches.length, 1)
    const root = at(t)
    const side = i % 2 === 0 ? 1 : -1
    const len = (0.35 + 0.65 * Math.sqrt(progress)) * maxLen * (1 - 0.45 * t)
    const angle = side * (Math.PI / 2 - 0.15 - r() * 0.35) // from vertical
    const depthMax = 1 + (progress > 0.2 ? 1 : 0) + (progress > 0.6 ? 1 : 0)
    const grow = (
      x: number,
      y: number,
      ang: number,
      l: number,
      w: number,
      depth: number,
      id: string
    ): void => {
      const rr = R(id)
      const droop = ang + (rr() - 0.5) * 0.3 - Math.sign(ang) * 0.12
      const x2 = x + Math.sin(droop) * l
      const y2 = y - Math.cos(droop) * l * 0.55 + l * 0.12
      push({ x1: x, y1: y, x2, y2, w, kind: 'branch' })
      if (depth >= depthMax) {
        pads.push({ x: x2, y: y2 - 1, r: 3.2 + 2.2 * Math.sqrt(progress) })
        for (let j = -1; j <= 1; j++) {
          const na = droop + j * 0.7
          push({
            x1: x2,
            y1: y2,
            x2: x2 + Math.sin(na) * 3.2,
            y2: y2 - Math.cos(na) * 3.2,
            w: 0.6,
            kind: 'needle'
          })
        }
        return
      }
      grow(x2, y2, droop - 0.5, l * 0.68, Math.max(0.6, w * 0.7), depth + 1, `${id}l`)
      grow(x2, y2, droop + 0.5, l * 0.68, Math.max(0.6, w * 0.7), depth + 1, `${id}r`)
    }
    grow(root.x, root.y, angle, len, Math.max(0.8, baseW * 0.45), 1, `b${i}`)
  })

  const blossoms: Pad[] = []
  const nb = Math.max(0, Math.min(BONSAI_MAX_BLOSSOMS, Math.floor(input.blossoms ?? 0)))
  const rb = R('blossom')
  for (let i = 0; i < nb; i++) {
    const pad = pads[Math.floor(rb() * pads.length)] ?? { x: tip.x, y: tip.y, r: 4 }
    const a = rb() * Math.PI * 2
    const d = rb() * pad.r
    blossoms.push({ x: pad.x + Math.cos(a) * d, y: pad.y + Math.sin(a) * d * 0.7, r: 1.6 })
  }

  let top = BASE_Y
  for (const s of segments) top = Math.min(top, s.y1, s.y2)
  for (const p of pads) top = Math.min(top, p.y - p.r)
  return { segments, pads, blossoms, gold: input.hours >= 10000, trunkFrac: frac, top }
}

function strokePaths(
  segs: readonly Segment[],
  color: string,
  extra: Record<string, string | number> = {}
): string {
  const buckets = new Map<number, string>()
  for (const s of segs) {
    const w = Math.round(s.w * 2) / 2
    buckets.set(w, (buckets.get(w) ?? '') + `M${num(s.x1)} ${num(s.y1)}L${num(s.x2)} ${num(s.y2)}`)
  }
  let out = ''
  for (const [w, d] of [...buckets].sort((a, b) => b[0] - a[0])) {
    out += el('path', {
      d,
      fill: 'none',
      stroke: color,
      'stroke-width': w,
      'stroke-linecap': 'round',
      ...extra
    })
  }
  return out
}

export function buildBonsai(layout: BonsaiLayout, p: Palette, size = 200, title?: string): string {
  const wood = layout.gold ? p.gold : p.ink
  const leaf = layout.gold ? p.gold : p.jade
  let body = el('path', {
    d: 'M70 168h60l-6 20H76z',
    fill: p.paperSunken,
    stroke: p.ink,
    'stroke-width': 2,
    'stroke-linejoin': 'round'
  })
  body += strokePaths(
    layout.segments.filter((s) => s.kind !== 'needle'),
    wood
  )
  for (const pad of layout.pads) {
    body += el('ellipse', {
      cx: pad.x,
      cy: pad.y,
      rx: pad.r * 1.5,
      ry: pad.r,
      fill: leaf,
      'fill-opacity': 0.85,
      stroke: p.ink,
      'stroke-width': 0.6
    })
  }
  body += strokePaths(
    layout.segments.filter((s) => s.kind === 'needle'),
    leaf
  )
  let petals = ''
  for (const b of layout.blossoms)
    petals += `M${num(b.x + b.r)} ${num(b.y)}a${b.r} ${b.r} 0 1 0 ${-b.r * 2} 0a${b.r} ${b.r} 0 1 0 ${b.r * 2} 0z`
  if (petals) body += el('path', { d: petals, fill: layout.gold ? p.paperRaised : p.vermilion })
  return svgRoot('0 0 200 200', size, body, title)
}
