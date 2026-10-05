// npm run assets [-- --gallery]: build/icon.png (1024) and 256x256 steam/art/achievements/<API>.png + <API>_locked.png
// for every achievement definition; --gallery writes .shots/<IWBAM_TASK or x>/visuals/gallery.png instead.
import { mkdirSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { Resvg } from '@resvg/resvg-js'
import { root } from './lib/aliases.mjs'
import { loadTs } from './lib/load-ts.mjs'

const {
  buildMedal,
  buildSigil,
  buildBonsai,
  layoutBonsai,
  buildFlame,
  GLYPHS,
  PAPER_PALETTE: P
} = await loadTs('src/renderer/src/visuals/build.ts')
const { getDefinitions } = await loadTs('src/shared/achievements.ts')

const png = (svg, width) =>
  new Resvg(svg, { fitTo: { mode: 'width', value: width } }).render().asPng()
const inner = (svg) => svg.replace(/^<svg[^>]*>/, '').replace(/<\/svg>$/, '')
const place = (svg, x, y, s, vb) =>
  `<g transform="translate(${x} ${y}) scale(${s / vb})">${inner(svg)}</g>`
const labelOf = (d) =>
  d.n !== null && d.family !== 'PLAN' && d.family !== 'OTHER' ? String(d.n) : undefined

function iconSvg() {
  const bonsai = layoutBonsai({
    seed: 'icon',
    hours: 2500,
    branches: [1, 0.8, 0.6, 0.9, 0.5, 0.7],
    blossoms: 6
  })
  return `<svg xmlns="http://www.w3.org/2000/svg" width="1024" height="1024" viewBox="0 0 1024 1024">
<rect width="1024" height="1024" rx="200" fill="${P.paper}"/>
<circle cx="512" cy="512" r="430" fill="${P.paperSunken}" stroke="${P.ink}" stroke-width="16"/>
<circle cx="512" cy="512" r="398" fill="none" stroke="${P.vermilion}" stroke-width="10"/>
${place(buildBonsai(bonsai, P, 1), 192, 150, 640, 200)}
</svg>`
}

function gallerySvg() {
  const cell = 200
  const W = 5 * cell
  let body = `<rect width="${W}" height="1000" fill="${P.paper}"/>`
  ;[1, 10, 100, 1000, 10000].forEach((hours, i) => {
    const l = layoutBonsai({
      seed: 'gallery',
      hours,
      branches: [1, 0.8, 0.6, 0.4, 0.3, 0.2, 0.1, 0.05],
      blossoms: Math.min(8, i * 2)
    })
    body += place(buildBonsai(l, P, 1), i * cell, 0, cell, 200)
  })
  for (let r = 0; r < 12; r++)
    body += place(buildSigil(r, P, 1), (r % 6) * 166 + 2, 210 + Math.floor(r / 6) * 100, 96, 100)
  body +=
    place(buildFlame(1, P, 1), 0, 410, 90, 100) + place(buildFlame(7, P, 1), 100, 410, 90, 100)
  body +=
    place(buildFlame(100, P, 1), 200, 410, 90, 100) +
    place(buildFlame(1000, P, 1), 300, 410, 90, 100)
  GLYPHS.forEach((glyph, g) => {
    for (let tier = 1; tier <= 4; tier++) {
      const label = tier === 4 ? '10000' : tier === 3 ? '100' : tier === 2 ? '7' : undefined
      body += place(
        buildMedal({ tier, glyph, label, locked: false }, P, 1),
        g * 110 + 5,
        510 + (tier - 1) * 90,
        84,
        100
      )
    }
    body += place(
      buildMedal({ tier: 3, glyph, label: '365', locked: true }, P, 1),
      g * 110 + 5,
      510 + 4 * 90,
      84,
      100
    )
  })
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="1000" viewBox="0 0 ${W} 1000">${body}</svg>`
}

if (process.argv.includes('--gallery')) {
  const dir = join(root, '.shots', process.env.IWBAM_TASK || 'x', 'visuals')
  mkdirSync(dir, { recursive: true })
  writeFileSync(join(dir, 'gallery.png'), png(gallerySvg(), 1000))
  console.log(`wrote ${join('.shots', process.env.IWBAM_TASK || 'x', 'visuals', 'gallery.png')}`)
} else {
  mkdirSync(join(root, 'build'), { recursive: true })
  writeFileSync(join(root, 'build', 'icon.png'), png(iconSvg(), 1024))
  const dir = join(root, 'steam', 'art', 'achievements')
  mkdirSync(dir, { recursive: true })
  const defs = getDefinitions()
  for (const d of defs) {
    const spec = { tier: d.tier, glyph: d.glyph, label: labelOf(d) }
    writeFileSync(join(dir, `${d.key}.png`), png(buildMedal(spec, P, 256), 256))
    writeFileSync(
      join(dir, `${d.key}_locked.png`),
      png(buildMedal({ ...spec, locked: true }, P, 256), 256)
    )
  }
  console.log(`wrote build/icon.png and ${defs.length * 2} achievement PNGs`)
}
