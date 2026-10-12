// npm run assets (alias: npm run store-art): every raster the store and the packager need, drawn from the Pixel Quest skin's own
// art (hero, camp, frames, glyphs, palette) at integer scale. Deterministic: no fonts, no antialiasing, no system state.
//   node scripts/gen-pixel-store-art.mjs            write the files
//   node scripts/gen-pixel-store-art.mjs --check    regenerate in memory and compare pixels with the files (exit 1 on a diff)
//   node scripts/gen-pixel-store-art.mjs --gallery  write contact sheets to .shots/<IWBAM_TASK or x>/art/ for a human look
// Writes: build/icon.png (1024), build/icon.ico (16..256), steam/art/store/{header,small,main,vertical,library-capsule,
// library-hero,logo}.png, steam/art/community-icon.png (+ .jpg through `sips` on macOS), steam/art/achievements/<API>.png and
// <API>_locked.png for the Steam (onSteam) achievements only. Draft art: a human looks at it before upload.
import { execFileSync } from 'node:child_process'
import { existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { root } from './lib/aliases.mjs'
import { loadTs } from './lib/load-ts.mjs'
import {
  Canvas,
  TITLE_LINES,
  decodeIco,
  decodePng,
  drawText,
  encodeIco,
  encodePng,
  rgb,
  textWidth
} from './lib/pixel-art.mjs'

const SK = 'src/renderer/src/skins/'
const [palette, frames, pips, hero, world, camp, glyphMod, ach, cosm, dither, sprite] =
  await Promise.all(
    [
      `${SK}_kit/palette.ts`,
      `${SK}pixel/sprites/frames.ts`,
      `${SK}pixel/sprites/pips.ts`,
      `${SK}pixel/sprites/hero/index.ts`,
      `${SK}pixel/sprites/world/index.ts`,
      `${SK}pixel/camp/drawCamp.ts`,
      `${SK}pixel/icons.generated/glyphs.ts`,
      'src/shared/achievements.ts',
      'src/shared/cosmetics.ts',
      `${SK}_kit/dither.ts`,
      `${SK}_kit/sprite.ts`
    ].map((p) => loadTs(p))
  )

const { SPRITE_PALETTE, COSMETIC_PALETTE, TIER_RAMPS } = palette
const VOID = rgb(SPRITE_PALETTE.K)

// ---- colours -----------------------------------------------------------------------------------

/** letter -> [r,g,b] for a sprite drawn with tier ramp `tier` (0..3), or none. */
const colorFor = (tier) => {
  const ramp = tier === undefined ? null : TIER_RAMPS[tier]
  const map = new Map()
  return (ch) => {
    let c = map.get(ch)
    if (c === undefined) {
      const hex =
        SPRITE_PALETTE[ch] ??
        COSMETIC_PALETTE[ch] ??
        (ramp && { h: ramp.h, l: ramp.l, b: ramp.b, s: ramp.s }[ch])
      c = hex ? rgb(hex) : null
      map.set(ch, c)
    }
    return c ?? undefined
  }
}

// ---- parts -------------------------------------------------------------------------------------

const heroGrid = (rank) => hero.compose(3, 1, rank, cosm.DEFAULT_COSMETICS)
const HERO_H = 72
const HERO = heroGrid(10)

/** Cells of a glyph's path runs: { letter, x, y, w } per run, letter in outline|shade|base|hi. */
function glyphRuns(name) {
  const runs = glyphMod.glyphs[`glyph.${name}@32`]
  if (!runs) throw new Error(`no glyph ${name}`)
  const out = []
  for (const key of ['outline', 'shade', 'base', 'hi'])
    for (const m of runs[key].matchAll(/M(\d+) (\d+)h(\d+)/g))
      out.push({ key, x: +m[1], y: +m[2], w: +m[3] })
  return out
}

function drawGlyph(cv, name, x, y, s, tier /* 0..3, or 'locked' */) {
  const col =
    tier === 'locked'
      ? { outline: VOID, shade: rgb('#333C57'), base: rgb('#333C57'), hi: rgb('#94B0C2') }
      : {
          outline: VOID,
          shade: rgb(TIER_RAMPS[tier].b),
          base: rgb(TIER_RAMPS[tier].l),
          hi: rgb(TIER_RAMPS[tier].h)
        }
  for (const r of glyphRuns(name)) cv.rect(x + r.x * s, y + r.y * s, r.w * s, s, col[r.key])
}

/** A 40 x 40 item frame with its pips and a glyph, as the in-game AchievementItem draws it. */
function drawItem(cv, glyph, tier, locked, x, y, s) {
  const frame = pips.withPips(frames.frameFor(tier, locked), tier, locked)
  cv.grid(frame, x, y, s, colorFor(locked ? undefined : tier))
  drawGlyph(cv, glyph, x + 4 * s, y + 4 * s, s, locked ? 'locked' : tier)
}

// ---- achievement icons ---------------------------------------------------------------------------

const defs = ach.getDefinitions()
const steamDefs = defs.filter((d) => d.onSteam)

function achievementIcon(d, locked) {
  const cv = new Canvas(256, 256, VOID)
  drawItem(cv, d.glyph, d.tier - 1, locked, 8, 8, 6)
  return cv
}

// ---- the camp scene ------------------------------------------------------------------------------

const FEET = camp.FEET_Y // 136
const FLAME_G = world.FLAME_BASE

/**
 * Draw the camp into a w x h px box at (ox, oy) with art pixel `s`. `feetY` is the art row of the ground line in the box;
 * `items` lists what stands in it (x is the art column of the centre). The sky, hills and pines are the game's backdrop.
 */
function drawCampScene(cv, ox, oy, w, h, s, feetY, items, seed = 7) {
  const W = Math.ceil(w / s)
  const H = Math.ceil(h / s)
  const y0 = Math.max(0, FEET - feetY)
  const back = sprite.overlay([world.composeBackdrop(seed, W, Math.max(162, y0 + H))])
  const win = back.slice(y0, y0 + H)
  const clip = new Canvas(w, h)
  const col = colorFor(2)
  clip.grid(win, 0, 0, s, col)
  const put = (grid, ax, ay, tier, flip = false) =>
    clip.grid(grid, ax * s, ay * s, s, colorFor(tier), flip)
  const shift = feetY - FEET // art rows from backdrop space to the box
  for (const it of items) {
    if (it.kind === 'fire') {
      const base = feetY - 4
      // the ground glow: dithered ellipse of yellow and orange around the pit
      const rx = 24
      const ry = 8
      for (let y = base - ry; y <= base + ry; y++)
        for (let x = it.x - rx; x <= it.x + rx; x++) {
          const d = ((x - it.x) / rx) ** 2 + ((y - base) / ry) ** 2
          if (d > 1 || y < camp.GROUND_Y + shift) continue
          if (dither.ditherAt(d < 0.4 ? 0.5 : 0.25, x, y))
            clip.rect(x * s, y * s, s, s, rgb(SPRITE_PALETTE[d < 0.4 ? 'Y' : 'O']))
        }
      for (const l of world.tipiLogs(7)) {
        put(world.logGrid(0, true), it.x - 19 + l.x, base - 20 + l.y, undefined)
      }
      put(FLAME_G, it.x - 11, base - 4 - world.FLAME_H, undefined)
    } else if (it.kind === 'tent') put(camp.TENT, it.x - 16, feetY - 32, 2)
    else if (it.kind === 'hero') put(HERO, it.x - 24, feetY - HERO_H, 3, it.flip)
    else if (it.kind === 'pine') put(it.grid, it.x - 6, feetY - 16, undefined)
  }
  cv.blit(clip, ox, oy, 1)
}

// ---- store art -----------------------------------------------------------------------------------

const GOLD = TIER_RAMPS[2]

/** The two title lines, centred on cx with the top of line one at y; u1, u2 are the units of the lines. */
function drawTitle(cv, cx, y, u1, u2, gap, align = 'center', left = 0) {
  const w1 = textWidth(TITLE_LINES[0]) * u1
  const w2 = textWidth(TITLE_LINES[1]) * u2
  const x1 = align === 'center' ? Math.round(cx - w1 / 2) : left
  const x2 = align === 'center' ? Math.round(cx - w2 / 2) : left
  drawText(cv, TITLE_LINES[0], x1, y, u1, TIER_RAMPS[1])
  drawText(cv, TITLE_LINES[1], x2, y + 7 * u1 + gap, u2, GOLD)
  return { bottom: y + 7 * u1 + gap + 7 * u2, w1, w2 }
}

/** Row of four tier frames with glyphs: the road from bronze to red-gold. */
function drawRoad(cv, x, y, s, gap) {
  const gl = ['flame', 'star', 'tree', 'key']
  for (let t = 0; t < 4; t++) drawItem(cv, gl[t], t, false, x + t * (40 * s + gap), y, s)
}

function wide(w, h, s, opts) {
  const cv = new Canvas(w, h)
  const feetY = Math.round(h / s) - opts.bottom
  const ax = (f) => Math.round((w / s) * f)
  drawCampScene(cv, 0, 0, w, h, s, feetY, [
    { kind: 'fire', x: ax(opts.fire) },
    { kind: 'tent', x: ax(opts.tent) },
    { kind: 'hero', x: ax(opts.hero) }
  ])
  drawTitle(cv, 0, opts.titleY, opts.u1, opts.u2, opts.gap, 'left', opts.titleX)
  return cv
}

function vertical(w, h, s, u1, u2, roadS) {
  const cv = new Canvas(w, h, rgb('#1A1C2C'))
  const strip = 40 * roadS + 6 * roadS
  const sceneH = h - strip
  const W = Math.round(w / s)
  drawCampScene(cv, 0, 0, w, sceneH, s, Math.round(sceneH / s) - 10, [
    { kind: 'fire', x: Math.round(W * 0.2) },
    { kind: 'tent', x: Math.round(W * 0.84) },
    { kind: 'hero', x: Math.round(W * 0.52) }
  ])
  drawTitle(cv, w / 2, Math.round(h * 0.05), u1, u2, u1 * 3)
  cv.rect(0, sceneH, w, roadS, rgb(GOLD.b))
  cv.rect(0, sceneH + roadS, w, roadS, rgb(GOLD.s))
  const rw = (4 * 40 + 3 * 4) * roadS
  drawRoad(cv, Math.round((w - rw) / 2), sceneH + 3 * roadS, roadS, 4 * roadS)
  return cv
}

function libraryHero(w, h, s) {
  const cv = new Canvas(w, h)
  const feetY = Math.round(h / s) - 12
  const W = Math.round(w / s)
  drawCampScene(cv, 0, 0, w, h, s, feetY, [
    { kind: 'fire', x: Math.round(W * 0.34) },
    { kind: 'tent', x: Math.round(W * 0.66) },
    { kind: 'hero', x: Math.round(W * 0.5) }
  ])
  return cv
}

function logo(w, h) {
  const cv = new Canvas(w, h)
  const u1 = 14
  const u2 = 24
  const gap = 20
  const total = 7 * u1 + gap + 7 * u2
  drawTitle(cv, w / 2, Math.round((h - total) / 2), u1, u2, gap)
  return cv
}

function communityIcon() {
  const cv = new Canvas(184, 184, VOID)
  const s = 4 // 40 art px frame -> 160 px
  drawItem(cv, 'flame', 3, false, 12, 12, s)
  return cv
}

// ---- app icon ------------------------------------------------------------------------------------

/** The 1024 app icon: a 52 x 52 art px plate (stepped corners, gold bevel) on a 64 px grid of 16 px, 6 px of margin, holding the camp flame. */
function iconCanvas() {
  const u = 16
  const cv = new Canvas(1024, 1024)
  const N = 52
  const px = (x, y, w, h, c) => cv.rect((6 + x) * u, (6 + y) * u, w * u, h * u, c)
  const inset = (d) => (d < 1 ? 5 : d < 2 ? 3 : d < 3 ? 2 : d < 4 ? 1 : 0)
  const insetOf = (y) => inset(Math.min(y, N - 1 - y))
  const ring = (d, hex) => {
    for (let y = d; y < N - d; y++) {
      const i = Math.max(insetOf(y), 0)
      const x0 = i + d
      const w = N - 2 * i - 2 * d
      if (w > 0) px(x0, y, w, 1, rgb(hex))
    }
  }
  ring(0, '#1A1C2C')
  ring(1, GOLD.h)
  ring(2, GOLD.l)
  ring(3, GOLD.b)
  ring(4, GOLD.s)
  ring(5, '#1A1C2C')
  // night camp inside: sky bands dithered, hill, ground
  const inner = (y) => {
    const i = insetOf(y)
    return [i + 5, N - i - 5]
  }
  for (let y = 5; y < N - 5; y++) {
    const [x0, x1] = inner(y)
    for (let x = x0; x < x1; x++) {
      const t = (y - 5) / (N - 10)
      let hex
      if (t < 0.55) {
        const bands = ['#1A1C2C', '#29366F', '#3B5DC9']
        const k = t < 0.22 ? 0 : t < 0.44 ? 1 : 2
        const edge = k < 2 && (k === 0 ? t > 0.19 : t > 0.41)
        hex = bands[k + (edge && (x + y) % 2 === 0 ? 1 : 0)]
      } else if (t < 0.68) hex = (x + y) % 5 === 0 ? '#257179' : '#333C57'
      else hex = t < 0.84 ? ((x + (y >> 1)) % 4 === 0 ? '#257179' : '#38B764') : '#257179'
      px(x, y, 1, 1, rgb(hex))
    }
  }
  // stars
  for (const [x, y, c] of [
    [12, 9, 'W'],
    [38, 8, 'Y'],
    [24, 12, 'S'],
    [41, 17, 'W'],
    [10, 18, 'S'],
    [31, 7, 'S']
  ])
    px(x, y, 1, 1, rgb(SPRITE_PALETTE[c]))
  // the flame (22 x 30) at 1x over three logs, centred
  const col = colorFor(2)
  const put = (grid, x, y) => cv.grid(grid, (6 + x) * u, (6 + y) * u, u, col)
  put(FLAME_G, 15, 6)
  put(world.logGrid(0, true), 14, 37)
  put(world.logGrid(0, true), 26, 37)
  put(world.logGrid(0, true), 20, 41)
  return cv
}

const ICO_SIZES = [16, 32, 48, 64, 128, 256]

// ---- targets ---------------------------------------------------------------------------------------

const WIDE = {
  header: [
    920,
    430,
    4,
    { bottom: 12, fire: 0.2, tent: 0.88, hero: 0.7, titleX: 36, titleY: 28, u1: 8, u2: 12, gap: 12 }
  ],
  small: [
    462,
    174,
    2,
    { bottom: 6, fire: 0.5, tent: 0.93, hero: 0.77, titleX: 14, titleY: 14, u1: 4, u2: 6, gap: 6 }
  ],
  main: [
    1232,
    706,
    6,
    { bottom: 8, fire: 0.2, tent: 0.88, hero: 0.7, titleX: 56, titleY: 44, u1: 12, u2: 18, gap: 18 }
  ]
}

/** name -> () => Canvas, every file the generator owns, keyed by repo-relative path. */
function allCanvases() {
  const out = new Map()
  const icon = iconCanvas()
  out.set('build/icon.png', icon)
  for (const [name, [w, h, s, o]] of Object.entries(WIDE))
    out.set(`steam/art/store/${name}.png`, wide(w, h, s, o))
  out.set('steam/art/store/vertical.png', vertical(748, 896, 5, 8, 12, 3))
  out.set('steam/art/store/library-capsule.png', vertical(600, 900, 4, 6, 10, 3))
  out.set('steam/art/store/library-hero.png', libraryHero(3840, 1240, 8))
  out.set('steam/art/store/logo.png', logo(1280, 400))
  out.set('steam/art/community-icon.png', communityIcon())
  for (const d of steamDefs) {
    out.set(`steam/art/achievements/${d.key}.png`, achievementIcon(d, false))
    out.set(`steam/art/achievements/${d.key}_locked.png`, achievementIcon(d, true))
  }
  return { out, icon }
}

const sameFile = (path, bytes) => {
  if (!existsSync(path)) return false
  const a = decodePng(readFileSync(path))
  const b = decodePng(bytes)
  return a.w === b.w && a.h === b.h && Buffer.compare(Buffer.from(a.px), Buffer.from(b.px)) === 0
}

/** True when the ICO holds the same sizes and RGBA pixels as the expected canvases (deflate bytes differ between CPUs). */
function sameIco(path, canvases) {
  if (!existsSync(path)) return false
  let got
  try {
    got = decodeIco(readFileSync(path))
  } catch {
    return false
  }
  return (
    got.length === canvases.length &&
    got.every(
      (g, i) =>
        g.w === canvases[i].w &&
        g.h === canvases[i].h &&
        Buffer.compare(Buffer.from(g.px), Buffer.from(canvases[i].px)) === 0
    )
  )
}

const { out, icon } = allCanvases()
const png = new Map([...out].map(([p, cv]) => [p, encodePng(cv)]))
const icoCanvases = ICO_SIZES.map((n) => icon.box(n))
const ico = encodeIco(icoCanvases)
const achDir = join(root, 'steam/art/achievements')
const staleAch = existsSync(achDir)
  ? readdirSync(achDir).filter((f) => f.endsWith('.png') && !png.has(`steam/art/achievements/${f}`))
  : []

if (process.argv.includes('--check')) {
  const bad = []
  for (const [p, bytes] of png) if (!sameFile(join(root, p), bytes)) bad.push(p)
  const icoPath = join(root, 'build/icon.ico')
  if (!sameIco(icoPath, icoCanvases)) bad.push('build/icon.ico')
  for (const f of staleAch) bad.push(`steam/art/achievements/${f} (not a Steam achievement)`)
  if (bad.length) {
    console.error(
      `store art is stale (${bad.length}): ${bad.slice(0, 8).join(', ')}${bad.length > 8 ? ', ...' : ''}`
    )
    console.error('Run: npm run assets')
    process.exit(1)
  }
  console.log(`store art is up to date (${png.size} PNG, 1 ICO).`)
} else if (process.argv.includes('--gallery')) {
  const dir = join(root, '.shots', process.env.IWBAM_TASK || 'x', 'art')
  mkdirSync(dir, { recursive: true })
  for (const [p, bytes] of png)
    if (!p.includes('achievements/')) writeFileSync(join(dir, p.split('/').pop()), bytes)
  const sheet = new Canvas(8 * 128 + 9 * 8, 12 * 128 + 13 * 8, rgb('#29366F'))
  steamDefs.forEach((d, i) => {
    const x = 8 + (i % 8) * 136
    const y = 8 + Math.floor(i / 8) * 136
    sheet.blit(out.get(`steam/art/achievements/${d.key}.png`).box(128), x, y)
  })
  writeFileSync(join(dir, 'achievements-sheet.png'), encodePng(sheet))
  const locked = new Canvas(8 * 128 + 9 * 8, 12 * 128 + 13 * 8, rgb('#29366F'))
  steamDefs.forEach((d, i) => {
    locked.blit(
      out.get(`steam/art/achievements/${d.key}_locked.png`).box(128),
      8 + (i % 8) * 136,
      8 + Math.floor(i / 8) * 136
    )
  })
  writeFileSync(join(dir, 'achievements-locked-sheet.png'), encodePng(locked))
  const small = new Canvas(16 + 64 + 32 + 16 + 16 + 256 + 40, 300, rgb('#EDEDED'))
  let x = 8
  for (const n of [16, 32, 64, 128, 256]) {
    small.blit(icon.box(n), x, 8)
    x += n + 8
  }
  writeFileSync(join(dir, 'icon-sizes.png'), encodePng(small))
  console.log(`wrote the gallery to ${dir}`)
} else {
  for (const [p, bytes] of png) {
    mkdirSync(dirname(join(root, p)), { recursive: true })
    writeFileSync(join(root, p), bytes)
  }
  writeFileSync(join(root, 'build/icon.ico'), ico)
  for (const f of staleAch) rmSync(join(achDir, f))
  const jpg = join(root, 'steam/art/community-icon.jpg')
  try {
    execFileSync(
      'sips',
      [
        '-s',
        'format',
        'jpeg',
        '-s',
        'formatOptions',
        '95',
        join(root, 'steam/art/community-icon.png'),
        '--out',
        jpg
      ],
      { stdio: 'pipe' }
    )
  } catch {
    if (!existsSync(jpg))
      console.warn('sips not available: convert steam/art/community-icon.png to JPG by hand')
  }
  console.log(
    `wrote ${png.size} PNG, build/icon.ico${staleAch.length ? `, removed ${staleAch.length} stale achievement files` : ''}`
  )
}
