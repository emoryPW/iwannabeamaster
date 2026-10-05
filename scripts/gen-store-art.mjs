// npm run store-art: capsule candidates in steam/art/store/ at the Steam sizes (research-1 section 6).
// Draft art: human review required before upload. The bonsai is shown at 100, 1,000 and 10,000 h.
import { mkdirSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { Resvg } from '@resvg/resvg-js'
import { root } from './lib/aliases.mjs'
import { loadTs } from './lib/load-ts.mjs'

const {
  buildBonsai,
  layoutBonsai,
  PAPER_PALETTE: P
} = await loadTs('src/renderer/src/visuals/build.ts')

const FONT = "'Songti SC','Noto Serif CJK SC',Georgia,'Times New Roman',serif"
const BRANCHES = [1, 0.8, 0.6, 0.9, 0.5, 0.7, 0.4, 0.3]
const inner = (svg) => svg.replace(/^<svg[^>]*>/, '').replace(/<\/svg>$/, '')
const bonsai = (hours, x, y, size) => {
  const l = layoutBonsai({
    seed: 'store',
    hours,
    branches: BRANCHES,
    blossoms: hours >= 10000 ? 8 : hours >= 1000 ? 5 : 2
  })
  return `<g transform="translate(${x} ${y}) scale(${size / 200})">${inner(buildBonsai(l, P, 1))}</g>`
}
const label = (text, x, y, size, anchor = 'middle', fill = P.ink) =>
  `<text x="${x}" y="${y}" text-anchor="${anchor}" font-family="${FONT}" font-size="${size}" font-weight="700" fill="${fill}">${text}</text>`
const svgDoc = (w, h, body, bg = true) =>
  `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">${
    bg ? `<rect width="${w}" height="${h}" fill="${P.paper}"/>` : ''
  }${body}</svg>`
const frame = (w, h) =>
  `<rect x="${h * 0.03}" y="${h * 0.03}" width="${w - h * 0.06}" height="${h - h * 0.06}" fill="none" stroke="${P.vermilion}" stroke-width="${Math.max(2, h / 150)}"/>`

// Wide capsules: title left, three growth stages right.
function wide(w, h) {
  const k = Math.min(h, w * 0.467)
  const gap = (w * 0.56) / 3
  const s = Math.min(gap * 1.05, h * 0.72)
  const x0 = w * 0.42
  const y0 = h * 0.2
  const stages = [100, 1000, 10000].map((hrs, i) => bonsai(hrs, x0 + i * gap, y0, s)).join('')
  return svgDoc(
    w,
    h,
    frame(w, h) +
      label('I Wanna Be', k * 0.12, h * 0.36, k * 0.14, 'start') +
      label('A Master', k * 0.12, h * 0.56, k * 0.18, 'start', P.vermilion) +
      label('10,000-Hour Mastery Tracker', k * 0.12, h * 0.74, k * 0.06, 'start') +
      stages
  )
}

function vertical(w, h, title) {
  const s = w * 0.5
  const m = w * 0.27
  return svgDoc(
    w,
    h,
    frame(w, h) +
      label('I Wanna Be', w / 2, h * 0.12, w * 0.1) +
      label('A Master', w / 2, h * 0.2, w * 0.13, 'middle', P.vermilion) +
      bonsai(10000, (w - s) / 2, h * 0.23, s) +
      bonsai(100, w * 0.06, h * 0.64, m) +
      bonsai(1000, (w - m) / 2, h * 0.64, m) +
      bonsai(10000, w * 0.94 - m, h * 0.64, m) +
      label(title, w / 2, h * 0.93, w * 0.045)
  )
}

// Library hero: no text; the safe area (860x380) stays centered and quiet.
function hero(w, h) {
  // Three stages left to right, centred on 25%, 50% and 75% of the width: the 10,000 h tree sits in the middle
  // (inside the 860x380 safe area), the others flank it. Every tree stays inside the canvas with a margin.
  const stages = [
    [100, 0.25, 0.5],
    [10000, 0.5, 0.82],
    [1000, 0.75, 0.62]
  ]
  const margin = h * 0.04
  const trees = stages.map(([hours, cx, k]) => {
    const size = h * k
    const x = w * cx - size / 2
    const y = h - margin - size
    if (x < margin || x + size > w - margin || y < margin)
      throw new Error(`hero tree ${hours} off canvas`)
    return { hours, x, y, size }
  })
  trees.forEach((t, i) => {
    const n = trees[i + 1]
    if (n && t.x + t.size > n.x) throw new Error(`hero trees ${t.hours} and ${n.hours} overlap`)
  })
  return svgDoc(
    w,
    h,
    `<rect width="${w}" height="${h}" fill="${P.paperSunken}"/>` +
      trees.map((t) => bonsai(t.hours, t.x, t.y, t.size)).join('')
  )
}

function logo(w, h) {
  return svgDoc(
    w,
    h,
    label('I Wanna Be', w / 2, h * 0.4, h * 0.34) +
      label('A Master', w / 2, h * 0.88, h * 0.5, 'middle', P.vermilion),
    false
  )
}

const targets = [
  ['header', 920, 430, () => wide(920, 430)],
  ['small', 462, 174, () => wide(462, 174)],
  ['main', 1232, 706, () => wide(1232, 706)],
  ['vertical', 748, 896, () => vertical(748, 896, '10,000-Hour Mastery Tracker')],
  ['library-capsule', 600, 900, () => vertical(600, 900, '10,000-Hour Mastery Tracker')],
  ['library-hero', 3840, 1240, () => hero(3840, 1240)],
  ['logo', 1280, 400, () => logo(1280, 400)]
]

const dir = join(root, 'steam', 'art', 'store')
mkdirSync(dir, { recursive: true })
for (const [name, w, h, make] of targets) {
  const out = new Resvg(make(), { fitTo: { mode: 'width', value: w } }).render()
  if (out.width !== w || out.height !== h) throw new Error(`${name}: ${out.width}x${out.height}`)
  writeFileSync(join(dir, `${name}.png`), out.asPng())
}
console.log(`wrote ${targets.length} capsule candidates to steam/art/store/`)
