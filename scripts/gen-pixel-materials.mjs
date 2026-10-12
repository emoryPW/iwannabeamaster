/* global document, window, getComputedStyle */
// Generator: bake the 11 material arts from the Progression preview prototype into PNG strips (MaterialBadge).
// usage: node scripts/gen-pixel-materials.mjs [--check]
// Opens docs/design/pixel-quest/progression-preview/index.html headlessly (Playwright Chromium), calls
// PQ.art.mat[id]() and reads every canvas pixel. Every pixel must be fully opaque or fully transparent and match
// a palette token exactly: the material's own --pq-m-<prefix>-* tokens, the 16 sprite colours or the ink (--deep).
// Writes per material base.png (64x64), loop.png and promo.png (n*64 x 64) plus index.generated.ts.
// PNGs are 8-bit indexed (index 0 transparent, then colours by ascending RGB), filter 0, zlib level 9: deterministic.
// --check re-bakes in memory and fails when any file differs, is missing or is not produced by the bake. PNGs are compared by
// decoded pixels (size + RGBA after palette expansion), not bytes: deflate output differs between CPUs. The manifest is compared as text.
import { readFileSync, writeFileSync, existsSync, mkdirSync, readdirSync } from 'node:fs'
import { join, dirname } from 'node:path'
import { execSync } from 'node:child_process'
import { deflateSync, crc32 } from 'node:zlib'
import { pathToFileURL } from 'node:url'
import { decodePng } from './lib/pixel-art.mjs'
import { chromium } from '@playwright/test'

const ROOT = join(dirname(new URL(import.meta.url).pathname), '..')
const PREVIEW = join(ROOT, 'docs/design/pixel-quest/progression-preview/index.html')
const TOKENS = join(ROOT, 'src/renderer/src/skins/pixel/tokens.css')
const OUT_DIR = join(ROOT, 'src/renderer/src/skins/pixel/sprites/materials')
const S = 64
const checkMode = process.argv.includes('--check')

const IDS = [
  ['silver', 'ag'],
  ['gold', 'au'],
  ['diamond', 'di'],
  ['obsidian', 'ob'],
  ['crystal', 'am'],
  ['starlight', 'st'],
  ['master', 'ms'],
  ['grandmaster', 'gm'],
  ['legend', 'lg'],
  ['myth', 'my'],
  ['eternal', 'et']
]

// ---- tokens.css: the single source of the colours ----
const css = readFileSync(TOKENS, 'utf8')
const tokens = {}
for (const m of css.matchAll(/(--[\w-]+):\s*(#[0-9a-fA-F]{6})\s*;/g))
  tokens[m[1]] = m[2].toLowerCase()
const SPRITE = [
  'void navy silver yellow cyan orange red lime green blue plum slate ink-blue sky teal white'
]
  .join('')
  .split(' ')
  .map((n) => tokens[`--pq-${n}`])
const rgb = (hex) =>
  hex
    .slice(1)
    .toUpperCase()
    .match(/../g)
    .map((h) => parseInt(h, 16))
const key = (r, g, b) => (r << 16) | (g << 8) | b

function allowedFor(prefix) {
  const set = new Map()
  for (const [name, hex] of Object.entries(tokens)) {
    if (name.startsWith(`--pq-m-${prefix}-`)) set.set(key(...rgb(hex)), name)
  }
  for (const hex of SPRITE) set.set(key(...rgb(hex)), 'sprite')
  set.set(key(...rgb(tokens['--deep'])), '--deep')
  return set
}

// ---- read the prototype ----
async function readPrototype() {
  const browser = await chromium.launch({ args: ['--allow-file-access-from-files'] })
  try {
    const page = await browser.newPage({ viewport: { width: 1200, height: 800 } })
    const errors = []
    page.on('pageerror', (e) => errors.push(e.message))
    await page.goto(pathToFileURL(PREVIEW).href, { waitUntil: 'networkidle' })
    if (errors.length) throw new Error(`prototype page errors: ${errors.join(' | ')}`)
    return await page.evaluate((ids) => {
      const css = getComputedStyle(document.documentElement)
      const protoTokens = {}
      for (const [, pre] of ids) {
        for (let i = 1; i <= 9; i++) {
          for (const n of [`${i}`, `c${i}`]) {
            const v = css.getPropertyValue(`--m-${pre}-${n}`).trim().toLowerCase()
            if (v) protoTokens[`--pq-m-${pre}-${n}`] = v
          }
        }
      }
      const read = (cv) => {
        const d = cv.getContext('2d').getImageData(0, 0, cv.width, cv.height).data
        return { w: cv.width, h: cv.height, data: Array.from(d) }
      }
      const secs = (s) => Math.round(parseFloat(String(s)) * (/ms$/.test(String(s)) ? 1 : 1000))
      const out = {}
      for (const [id] of ids) {
        const a = window.PQ.art.mat[id]()
        out[id] = {
          base: read(a.base),
          loop: a.fx ? { ...read(a.fx), n: a.n, durMs: secs(a.dur) } : null,
          promo: { ...read(a.promotion.strip), n: a.promotion.n, durMs: secs(a.promotion.dur) }
        }
      }
      return { out, protoTokens }
    }, IDS)
  } finally {
    await browser.close()
  }
}

// ---- PNG (8-bit indexed) ----
function chunk(type, data) {
  const body = Buffer.concat([Buffer.from(type, 'latin1'), data])
  const len = Buffer.alloc(4)
  len.writeUInt32BE(data.length)
  const crc = Buffer.alloc(4)
  crc.writeUInt32BE(crc32(body) >>> 0)
  return Buffer.concat([len, body, crc])
}

function encodePng(img) {
  const { w, h, data } = img
  const colours = new Set()
  for (let i = 0; i < data.length; i += 4)
    if (data[i + 3] === 255) colours.add(key(data[i], data[i + 1], data[i + 2]))
  const palette = [...colours].sort((a, b) => a - b)
  const index = new Map(palette.map((c, i) => [c, i + 1]))
  const raw = Buffer.alloc((w + 1) * h)
  for (let y = 0; y < h; y++) {
    raw[y * (w + 1)] = 0
    for (let x = 0; x < w; x++) {
      const i = (y * w + x) * 4
      raw[y * (w + 1) + 1 + x] =
        data[i + 3] === 0 ? 0 : index.get(key(data[i], data[i + 1], data[i + 2]))
    }
  }
  const ihdr = Buffer.alloc(13)
  ihdr.writeUInt32BE(w, 0)
  ihdr.writeUInt32BE(h, 4)
  ihdr[8] = 8
  ihdr[9] = 3
  const plte = Buffer.alloc((palette.length + 1) * 3)
  palette.forEach((c, i) => {
    plte[(i + 1) * 3] = (c >> 16) & 255
    plte[(i + 1) * 3 + 1] = (c >> 8) & 255
    plte[(i + 1) * 3 + 2] = c & 255
  })
  return Buffer.concat([
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    chunk('IHDR', ihdr),
    chunk('PLTE', plte),
    chunk('tRNS', Buffer.from([0])),
    chunk('IDAT', deflateSync(raw, { level: 9 })),
    chunk('IEND', Buffer.alloc(0))
  ])
}

// ---- validation ----
function validate(id, prefix, art, errors) {
  const allowed = allowedFor(prefix)
  const strips = [
    ['base', art.base, 1],
    ['loop', art.loop, art.loop?.n],
    ['promo', art.promo, art.promo.n]
  ]
  for (const [name, img, n] of strips) {
    if (!img) {
      errors.push(`${id}: ${name} missing`)
      continue
    }
    if (img.h !== S || img.w !== S * n)
      errors.push(`${id}: ${name} is ${img.w}x${img.h}, expected ${S * n}x${S}`)
    let bad = 0
    for (let i = 0; i < img.data.length; i += 4) {
      const a = img.data[i + 3]
      if (a === 0) continue
      if (a !== 255 || !allowed.has(key(img.data[i], img.data[i + 1], img.data[i + 2]))) bad++
    }
    if (bad)
      errors.push(`${id}: ${name} has ${bad} px that are partial alpha or not a palette token`)
  }
  let lit = 0
  const lastFrame = art.promo.n - 1
  for (let y = 0; y < S; y++)
    for (let x = 0; x < S; x++)
      if (art.promo.data[(y * art.promo.w + lastFrame * S + x) * 4 + 3] !== 0) lit++
  if (lit) errors.push(`${id}: last promotion frame is not blank (${lit} px)`)
}

// ---- manifest ----
function manifest(arts) {
  const lines = [
    '// Generated by scripts/gen-pixel-materials.mjs: do not edit.',
    '// Frame counts, durations and PNG strips of the 11 material arts (MaterialBadge).',
    '',
    "import type { MaterialArtId } from '../../../types'",
    '',
    'export interface MaterialStrip {',
    '  /** URL of a strip of `frames` frames, each 64 x 64 art px, side by side. */',
    '  src: string',
    '  frames: number',
    '  durMs: number',
    '}',
    '',
    'export interface MaterialArtData {',
    '  base: string',
    '  loop: MaterialStrip',
    '  promo: MaterialStrip',
    '}',
    '',
    'export const MATERIAL_ART_IDS: readonly MaterialArtId[] = [',
    ...IDS.map(([id]) => `  '${id}',`),
    ']',
    '',
    'export const MATERIAL_ART: Readonly<Record<MaterialArtId, MaterialArtData>> = {'
  ]
  for (const [id] of IDS) {
    const a = arts[id]
    lines.push(
      `  ${id}: {`,
      `    base: new URL('./${id}/base.png', import.meta.url).href,`,
      `    loop: { src: new URL('./${id}/loop.png', import.meta.url).href, frames: ${a.loop.n}, durMs: ${a.loop.durMs} },`,
      `    promo: { src: new URL('./${id}/promo.png', import.meta.url).href, frames: ${a.promo.n}, durMs: ${a.promo.durMs} }`,
      '  },'
    )
  }
  lines.push('}', '')
  const file = join(OUT_DIR, 'index.generated.ts')
  return execSync(`npx prettier --stdin-filepath "${file}"`, {
    input: lines.join('\n'),
    cwd: ROOT,
    encoding: 'utf8'
  })
}

// ---- main ----
const { out, protoTokens } = await readPrototype()
const errors = []
for (const [name, hex] of Object.entries(protoTokens)) {
  if (tokens[name] !== hex)
    errors.push(`token ${name}: tokens.css has ${tokens[name] ?? 'nothing'}, prototype ${hex}`)
}
const expected = new Map()
for (const [id, prefix] of IDS) {
  validate(id, prefix, out[id], errors)
  expected.set(join(OUT_DIR, id, 'base.png'), encodePng(out[id].base))
  if (out[id].loop) expected.set(join(OUT_DIR, id, 'loop.png'), encodePng(out[id].loop))
  expected.set(join(OUT_DIR, id, 'promo.png'), encodePng(out[id].promo))
}
if (errors.length) {
  for (const e of errors) console.error(`BAKE FAILED: ${e}`)
  process.exit(1)
}
expected.set(join(OUT_DIR, 'index.generated.ts'), manifest(out))

function existingFiles() {
  const found = []
  if (!existsSync(OUT_DIR)) return found
  for (const f of readdirSync(OUT_DIR, { withFileTypes: true })) {
    if (f.isDirectory()) {
      for (const g of readdirSync(join(OUT_DIR, f.name))) found.push(join(OUT_DIR, f.name, g))
    } else if (!f.name.endsWith('.test.ts') && !f.name.endsWith('.test.tsx')) {
      found.push(join(OUT_DIR, f.name))
    }
  }
  return found
}

/** True when both PNG buffers decode to the same size and RGBA pixels. */
function samePixels(a, b) {
  try {
    const x = decodePng(a)
    const y = decodePng(b)
    return x.w === y.w && x.h === y.h && Buffer.compare(Buffer.from(x.px), Buffer.from(y.px)) === 0
  } catch {
    return false
  }
}

if (checkMode) {
  let stale = 0
  for (const [path, bytes] of expected) {
    if (!existsSync(path)) {
      console.error(`CHECK FAILED: ${path} does not exist`)
      stale++
    } else if (
      path.endsWith('.png')
        ? !samePixels(readFileSync(path), bytes)
        : !readFileSync(path).equals(Buffer.from(bytes))
    ) {
      console.error(`CHECK FAILED: ${path} is stale`)
      stale++
    }
  }
  for (const p of existingFiles()) {
    if (!expected.has(p)) {
      console.error(`CHECK FAILED: ${p} is not produced by the bake`)
      stale++
    }
  }
  if (stale > 0) process.exit(1)
  console.log(`All ${expected.size} files up to date.`)
} else {
  for (const [path, bytes] of expected) {
    mkdirSync(dirname(path), { recursive: true })
    writeFileSync(path, bytes)
  }
  console.log(`wrote ${expected.size} files to ${OUT_DIR}`)
}
