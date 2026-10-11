/* global console, process */
// Build-time icon rasteriser prototype for Pixel Quest HD (the pipeline DESIGN-SYSTEM.md section 6 recommends).
// game-icons.net SVG (512 viewBox, one white path) -> resvg (supersampled) -> coverage grid -> area-preserving threshold
// -> speckle clean-up -> 3-tone bevel + 1 px outline -> palette-index grid -> SVG path runs (one path per tone).
// usage: node raster-icons.mjs <contact-sheet.html> [iconsDir]
//        (needs @resvg/resvg-js from the repo; run from the repo root)
import { readFileSync, writeFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { join } from 'node:path'

const require = createRequire(join(process.cwd(), 'package.json'))
const { Resvg } = require('@resvg/resvg-js')
const LIB = process.argv[3] ?? '/tmp/iwbam-assets/game-icons/icons/ffffff/transparent/1x1'

/** Rasterise one icon to an N x N grid of tone indices: 0 empty, 1 outline, 2 highlight, 3 base, 4 shade. */
export function rasterize(ref, N, opts = {}) {
  const K = 8 // supersample factor
  const inner = N - 2 // 1 px margin on every side holds the outline
  let svg = readFileSync(join(LIB, `${ref}.svg`), 'utf8')
  // bold: thicken thin-line icons by stroking the path (units are the 512 viewBox; 12 is about half an art pixel at 24 px)
  if (opts.bold)
    svg = svg.replace(
      '<path ',
      `<path stroke="#fff" stroke-width="${opts.bold}" stroke-linejoin="round" `
    )
  const size = inner * K
  const img = new Resvg(svg, { fitTo: { mode: 'width', value: size } }).render()
  const px = img.pixels // RGBA
  const cov = Array.from({ length: inner }, () => new Float32Array(inner))
  for (let y = 0; y < inner; y++) {
    for (let x = 0; x < inner; x++) {
      let a = 0
      for (let j = 0; j < K; j++)
        for (let i = 0; i < K; i++) a += px[((y * K + j) * size + (x * K + i)) * 4 + 3]
      cov[y][x] = a / (255 * K * K)
    }
  }
  // area-preserving threshold: choose t so the lit pixel count matches the source ink mass
  let mass = 0
  for (const r of cov) for (const v of r) mass += v
  let lo = 0.15,
    hi = 0.85,
    t = 0.5
  if (opts.threshold) t = opts.threshold
  else {
    for (let it = 0; it < 24; it++) {
      t = (lo + hi) / 2
      let n = 0
      for (const r of cov) for (const v of r) if (v >= t) n++
      if (n > mass) lo = t
      else hi = t
    }
  }
  const on = cov.map((r) => Array.from(r, (v) => v >= t))
  // clean-up: drop 1 px specks with no 4-neighbour, fill 1 px pinholes with 4 lit neighbours
  const at = (g, x, y) => (y >= 0 && y < inner && x >= 0 && x < inner ? g[y][x] : false)
  for (let y = 0; y < inner; y++) {
    for (let x = 0; x < inner; x++) {
      const nb = [at(on, x - 1, y), at(on, x + 1, y), at(on, x, y - 1), at(on, x, y + 1)].filter(
        Boolean
      ).length
      if (on[y][x] && nb === 0) on[y][x] = false
      else if (!on[y][x] && nb === 4) on[y][x] = true
    }
  }
  const g = Array.from({ length: N }, () => new Uint8Array(N))
  const lit = (x, y) => x >= 1 && y >= 1 && x <= N - 2 && y <= N - 2 && on[y - 1][x - 1]
  for (let y = 0; y < N; y++) {
    for (let x = 0; x < N; x++) {
      if (lit(x, y)) {
        const topLeft = !lit(x, y - 1) || !lit(x - 1, y)
        const botRight = !lit(x, y + 1) || !lit(x + 1, y)
        g[y][x] = topLeft && !botRight ? 2 : botRight && !topLeft ? 4 : 3
      }
    }
  }
  for (let y = 0; y < N; y++) {
    for (let x = 0; x < N; x++) {
      if (g[y][x]) continue
      let near = false
      for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) if (lit(x + i, y + j)) near = true
      if (near) g[y][x] = 1
    }
  }
  return g
}

/** One SVG path per tone: rect runs, merged horizontally. */
export function toPaths(g) {
  const out = {}
  for (let idx = 1; idx <= 4; idx++) {
    let d = ''
    g.forEach((row, y) => {
      let x = 0
      while (x < row.length) {
        if (row[x] === idx) {
          let x2 = x
          while (x2 < row.length && row[x2] === idx) x2++
          d += `M${x} ${y}h${x2 - x}v1h-${x2 - x}z`
          x = x2
        } else x++
      }
    })
    out[idx] = d
  }
  return out
}

export const RAMPS = {
  ui: ['#1A1C2C', '#FFFFFF', '#D3E1EA', '#94B0C2'],
  bronze: ['#1A1C2C', '#FFB38A', '#EF7D57', '#B13E53'],
  silver: ['#1A1C2C', '#FFFFFF', '#D3E1EA', '#94B0C2'],
  gold: ['#1A1C2C', '#FFEBB5', '#FFCD75', '#EF7D57'],
  green: ['#1A1C2C', '#D8FFB0', '#A7F070', '#38B764']
}
export function svgOf(g, ramp, cssPx) {
  const p = toPaths(g)
  const N = g.length
  const r = RAMPS[ramp]
  return (
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${N} ${N}" width="${N * cssPx}" height="${N * cssPx}" shape-rendering="crispEdges">` +
    [1, 2, 3, 4].map((i) => `<path fill="${r[i - 1]}" d="${p[i]}"/>`).join('') +
    '</svg>'
  )
}

/** The icon plan the generator would run: [ref, size N, bold]. bold thickens thin-line sources (512-unit stroke width). */
export const PLAN = {
  menu: [
    ['delapouite/house', 24, 0],
    ['HAND:calendar', 24, 0],
    ['delapouite/island', 24, 14],
    ['lorc/trophy', 24, 0],
    ['delapouite/chart', 24, 14],
    ['delapouite/flag-objective', 24, 14],
    ['lorc/scroll-unfurled', 24, 0],
    ['lorc/cog', 24, 0]
  ],
  skills: [
    ['delapouite/abacus', 20, 0],
    ['delapouite/cpu', 20, 0],
    ['lorc/brain', 20, 14],
    ['delapouite/stack', 20, 0],
    ['delapouite/database', 20, 0],
    ['lord-berandas/microscope', 20, 0]
  ],
  regions: [
    ['delapouite/camping-tent', 32, 0],
    ['lorc/wooden-sign', 32, 0],
    ['delapouite/huts-village', 32, 0],
    ['lorc/anvil', 32, 0],
    ['delapouite/village', 32, 0],
    ['delapouite/fuji', 32, 0],
    ['delapouite/sailboat', 32, 0],
    ['lorc/pine-tree', 32, 0],
    ['delapouite/castle', 32, 0],
    ['delapouite/tower-bridge', 32, 0],
    ['delapouite/observatory', 32, 0],
    ['delapouite/watchtower', 32, 0]
  ],
  items: [
    ['lorc/stopwatch', 32, 0],
    ['lorc/hourglass', 32, 0],
    ['carl-olsen/flame', 32, 0],
    ['lorc/sun-radiations', 32, 0],
    ['lorc/droplets', 32, 0],
    ['lorc/key', 32, 0],
    ['lorc/padlock', 32, 0],
    ['delapouite/spell-book', 32, 0],
    ['skoll/open-treasure-chest', 32, 0],
    ['lorc/campfire', 32, 0],
    ['delapouite/backpack', 32, 0],
    ['lorc/compass', 32, 0]
  ]
}

if (process.argv[2]) {
  const HAND_CALENDAR = [
    '........................',
    '........................',
    '..oooooooooooooooooooo..',
    '..oooooooooooooooooooo..',
    '..oo................oo..',
    '..oo..oo..oo..oo....oo..',
    '..oo..oo..oo..oo....oo..',
    '..oooooooooooooooooooo..',
    '..oooooooooooooooooooo..',
    '..oo................oo..',
    '..oo.oo.oo.oo.oo.oo.oo..',
    '..oo.oo.oo.oo.oo.oo.oo..',
    '..oo................oo..',
    '..oo.oo.oo.oo.oo.oo.oo..',
    '..oo.oo.oo.oo.oo.oo.oo..',
    '..oo................oo..',
    '..oo.oo.oo.oo.oo.oo.oo..',
    '..oo.oo.oo.oo.oo.oo.oo..',
    '..oo................oo..',
    '..oooooooooooooooooooo..',
    '........................',
    '........................',
    '........................',
    '........................'
  ]
  const hand = () =>
    Array.from({ length: 24 }, (_, y) =>
      Uint8Array.from(HAND_CALENDAR[y], (c) => (c === 'o' ? 3 : 0))
    )
  const cell = ([ref, N, bold], ramp, px) => {
    const g = ref.startsWith('HAND:') ? hand() : rasterize(ref, N, { bold })
    const name = ref.replace(/^.*[:/]/, '')
    return `<figure><div class="ic">${svgOf(g, ramp, px)}</div><figcaption>${name}<br>${N}${bold ? ' b' + bold : ''}${ref.startsWith('HAND:') ? ' hand' : ''}</figcaption></figure>`
  }
  const section = (title, note, rows, ramp, px) =>
    `<section><h2>${title}</h2><p>${note}</p><div class="row">${rows.map((r) => cell(r, ramp, px)).join('')}</div></section>`
  const tier = ['bronze', 'silver', 'gold', 'green']
    .map(
      (rp) =>
        `<figure><div class="ic">${svgOf(rasterize('lorc/stopwatch', 32), rp, 2)}</div><figcaption>${rp}</figcaption></figure>`
    )
    .join('')
  const cmp = [
    'delapouite/village',
    'delapouite/island',
    'delapouite/mesh-network',
    'lorc/brain',
    'delapouite/castle',
    'lorc/trophy'
  ]
    .map(
      (r) =>
        `<figure><div class="ic">${svgOf(rasterize(r, 12), 'ui', 4)}</div><figcaption>${r.split('/')[1]}<br>12 @ 4 px</figcaption></figure><figure><div class="ic">${svgOf(rasterize(r, 24, { bold: r.includes('island') || r.includes('brain') ? 14 : 0 }), 'ui', 2)}</div><figcaption>24 @ 2 px</figcaption></figure>`
    )
    .join('')
  const html = `<!doctype html><html><head><meta charset="utf-8"><title>Pixel Quest HD icon contact sheet</title><style>
  body{margin:0;width:1280px;background:#29366F;color:#F4F4F4;font:12px/1.35 monospace;padding:10px 14px}
  h1{font:13px monospace;color:#94B0C2;margin:0 0 6px;font-weight:400} h2{font:12px monospace;color:#FFCD75;margin:10px 0 2px;font-weight:400} p{margin:0 0 4px;color:#94B0C2}
  .row{display:flex;flex-wrap:wrap;gap:10px 14px;align-items:flex-end} figure{margin:0;text-align:center} .ic{background:#1A1C2C;padding:6px;display:inline-block;line-height:0}
  figcaption{font-size:10px;color:#94B0C2;line-height:1.2;margin-top:2px}</style></head><body>
  <h1>Icon plan contact sheet: the real game-icons.net SVGs run through tools/raster-icons.mjs with the sizes in PLAN (N = art pixels per side, b = bold). 1 art pixel = 2 CSS px.</h1>
  ${section('Menu icons, 24 x 24 art px = 48 CSS px (the sample drew 12 x 12 at 4 px, same on-screen size)', 'Plan (calendar) stays hand-drawn: no game-icons calendar survives 24 px without noise.', PLAN.menu, 'ui', 2)}
  ${section('Skill icons, 20 x 20 = 40 CSS px', 'Deep learning uses delapouite/stack: mesh-network never reads below 48 px.', PLAN.skills, 'ui', 2)}
  ${section('Region landmarks, 32 x 32 = 64 CSS px (sample: 12 x 12 at 4 px = 48 CSS px, four of them hand-drawn)', 'Lake Town swaps wooden-pier for sailboat and Sky Bridge swaps stone-bridge for tower-bridge; all twelve read without hand redraws.', PLAN.regions, 'ui', 2)}
  ${section('Item glyphs, 32 x 32 = 64 CSS px (gold ramp shown)', 'Hours = stopwatch, water = hourglass and droplets, streak = flame and campfire, practice days = sun, specials = key, hidden = padlock, plan = spell-book, set reward = chest.', PLAN.items, 'gold', 2)}
  <section><h2>One glyph, four ramps (tier is also carried by frame shape and 1 to 4 corner pips)</h2><div class="row">${tier}</div></section>
  <section><h2>Sample method (12 x 12 at 4 px) next to the new method (24 x 24 at 2 px), same on-screen size</h2><div class="row">${cmp}</div></section></body></html>`
  writeFileSync(process.argv[2], html)
  console.log('wrote', process.argv[2])
}
