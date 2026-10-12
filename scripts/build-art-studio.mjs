// node scripts/build-art-studio.mjs [--check] [--out <file>] [--hosted-out <file>]
// Builds two pages from the same template, core and app script (HTML, CSS, JS and the screenshots from
// shots.manifest.json inlined as data: URIs). No network, no CDN. To use final real screenshots, replace the PNG files
// listed in the manifest (same names, or edit the manifest) and run this script again.
//   docs/design/art-v4/studio/art-studio.html         offline page: a full document, exports download files.
//   docs/design/art-v4/studio/hosted-art-studio.html  hosted page: an HTML fragment for a viewer that blocks downloads
//     (no doctype, html, head or body tags; the host supplies them). The only difference in behaviour is the
//     `hosted: true` flag in the embedded data: export copies text and shows a preview instead of downloading.
import { createHash } from 'node:crypto'
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname, join, resolve, sep } from 'node:path'
import { fileURLToPath } from 'node:url'

const repoRoot = resolve(dirname(fileURLToPath(import.meta.url)), '..')
export const STUDIO_DIR = join(repoRoot, 'docs/design/art-v4/studio')
export const DEFAULT_OUT = join(STUDIO_DIR, 'art-studio.html')
export const DEFAULT_HOSTED_OUT = join(STUDIO_DIR, 'hosted-art-studio.html')

export const LIMITS = {
  side: 4096,
  pixels: 16 * 1024 * 1024,
  fileBytes: 3 * 1024 * 1024,
  totalBytes: 12 * 1024 * 1024,
  shots: 24
}

/** Reads width and height from a PNG header. Throws when the bytes are not a PNG. */
export function readPngSize(buf) {
  const sig = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]
  if (
    buf.length < 24 ||
    sig.some((b, i) => buf[i] !== b) ||
    buf.toString('latin1', 12, 16) !== 'IHDR'
  ) {
    throw new Error('not a PNG file')
  }
  return { width: buf.readUInt32BE(16), height: buf.readUInt32BE(20) }
}

const ID = /^[a-z0-9][a-z0-9-]{0,40}$/
const HEX = /^#[0-9a-f]{6}$/i

/** Checks the manifest shape. Returns a list of problems (empty when valid). */
export function validateManifest(m) {
  const errs = []
  const bad = (msg) => errs.push(msg)
  if (!m || typeof m !== 'object') return ['manifest is not an object']
  if (m.version !== 1) bad('version must be 1')
  if (typeof m.datasetId !== 'string' || !ID.test(m.datasetId))
    bad('datasetId must be a short slug')
  if (!Array.isArray(m.paletteKeys) || m.paletteKeys.length < 1 || m.paletteKeys.length > 12)
    bad('paletteKeys needs 1 to 12 entries')
  const keys = new Set()
  for (const k of m.paletteKeys ?? []) {
    if (!k || !/^[a-zA-Z]{2,20}$/.test(k.key) || typeof k.label !== 'string' || !k.label)
      bad('bad paletteKeys entry')
    else keys.add(k.key)
  }
  const skins = new Map()
  if (!Array.isArray(m.skins) || m.skins.length === 0) bad('skins is empty')
  for (const s of m.skins ?? []) {
    if (!s || !ID.test(s.id) || typeof s.label !== 'string' || !s.label || s.label.length > 30) {
      bad('bad skin entry')
      continue
    }
    if (skins.has(s.id)) bad(`duplicate skin ${s.id}`)
    skins.set(s.id, s)
    if (s.keep || s.noPalette) {
      if (s.defaultPalette)
        bad(`skin ${s.id} has no theme controls and must not have a defaultPalette`)
    } else {
      const p = s.defaultPalette
      if (
        !p ||
        [...keys].some((k) => !HEX.test(p[k] ?? '')) ||
        Object.keys(p).some((k) => !keys.has(k))
      )
        bad(`skin ${s.id} needs a defaultPalette with exactly the palette keys`)
    }
  }
  const ids = new Set()
  if (!Array.isArray(m.shots) || m.shots.length === 0 || m.shots.length > LIMITS.shots)
    bad(`shots needs 1 to ${LIMITS.shots} entries`)
  for (const s of m.shots ?? []) {
    if (!s || !ID.test(s.id)) {
      bad('bad shot id')
      continue
    }
    if (ids.has(s.id)) bad(`duplicate shot ${s.id}`)
    ids.add(s.id)
    if (!skins.has(s.skin)) bad(`shot ${s.id}: unknown skin`)
    if (!ID.test(s.page ?? '') || typeof s.pageLabel !== 'string' || !s.pageLabel)
      bad(`shot ${s.id}: bad page`)
    if (s.blank === true) {
      if (s.file !== undefined) bad(`shot ${s.id}: a blank template has no file`)
      if (!['wired', 'reserved', 'mixed'].includes(s.status))
        bad(`shot ${s.id}: a blank template needs status wired, reserved or mixed`)
      if (
        !Array.isArray(s.slots) ||
        s.slots.length === 0 ||
        !s.slots.every((x) => /^[a-z][a-z0-9-]*\.[a-z]+$/.test(x))
      )
        bad(`shot ${s.id}: a blank template needs its slots`)
    } else if (
      typeof s.file !== 'string' ||
      !/^shots\/[A-Za-z0-9._-]+\.png$/.test(s.file) ||
      s.file.includes('..')
    )
      bad(`shot ${s.id}: file must be shots/<name>.png`)
    if (!Number.isInteger(s.width) || !Number.isInteger(s.height) || s.width < 1 || s.height < 1)
      bad(`shot ${s.id}: bad size`)
    else if (s.width > LIMITS.side || s.height > LIMITS.side || s.width * s.height > LIMITS.pixels)
      bad(`shot ${s.id}: image too large`)
  }
  return errs
}

/** Loads the manifest and the PNGs, checks each file against its declared size and returns the page data. */
export function loadDataset(studioDir = STUDIO_DIR) {
  const manifest = JSON.parse(readFileSync(join(studioDir, 'shots.manifest.json'), 'utf8'))
  const errs = validateManifest(manifest)
  if (errs.length) throw new Error(`shots.manifest.json: ${errs.join('; ')}`)
  let total = 0
  const shots = manifest.shots.map((s) => {
    if (s.blank) {
      const hash = createHash('sha256')
        .update(`blank:${s.id}:${s.width}x${s.height}`)
        .digest('hex')
        .slice(0, 16)
      return {
        id: s.id,
        skin: s.skin,
        page: s.page,
        pageLabel: s.pageLabel,
        width: s.width,
        height: s.height,
        hash,
        blank: true,
        slots: s.slots,
        status: s.status,
        dataUri: null
      }
    }
    const abs = resolve(studioDir, s.file)
    if (!abs.startsWith(resolve(studioDir) + sep))
      throw new Error(`${s.id}: file leaves the studio folder`)
    if (!existsSync(abs)) throw new Error(`${s.id}: missing file ${s.file}`)
    const buf = readFileSync(abs)
    if (buf.length > LIMITS.fileBytes) throw new Error(`${s.id}: ${s.file} is larger than 3 MB`)
    total += buf.length
    const size = readPngSize(buf)
    if (size.width !== s.width || size.height !== s.height) {
      throw new Error(
        `${s.id}: ${s.file} is ${size.width}x${size.height} but the manifest says ${s.width}x${s.height}`
      )
    }
    return {
      id: s.id,
      skin: s.skin,
      page: s.page,
      pageLabel: s.pageLabel,
      width: s.width,
      height: s.height,
      hash: createHash('sha256').update(buf).digest('hex').slice(0, 16),
      dataUri: `data:image/png;base64,${buf.toString('base64')}`
    }
  })
  if (total > LIMITS.totalBytes) throw new Error('screenshots together are larger than 12 MB')
  return {
    datasetId: manifest.datasetId,
    paletteKeys: manifest.paletteKeys,
    skins: manifest.skins,
    shots
  }
}

/** JSON that is safe inside a <script type="application/json"> element. */
export function jsonForScript(value) {
  return JSON.stringify(value)
    .replace(/</g, '\\u003c')
    .replace(/\u2028/g, '\\u2028')
    .replace(/\u2029/g, '\\u2029')
}
const jsForScript = (src) => src.replace(/<\/script/gi, '<\\/script').replace(/<!--/g, '<\\!--')

/**
 * Keeps the blocks written for one variant and drops the other's. A block is
 * <!--@@OFFLINE-->...<!--@@/OFFLINE--> or <!--@@HOSTED-->...<!--@@/HOSTED-->, and the markers are removed with it,
 * so the text outside the blocks is shared by both pages.
 */
export function selectVariant(html, variant) {
  if (variant !== 'offline' && variant !== 'hosted') throw new Error(`unknown variant ${variant}`)
  const block = (name) => new RegExp(`<!--@@${name}-->([\\s\\S]*?)<!--@@/${name}-->`, 'g')
  const drop = variant === 'hosted' ? 'OFFLINE' : 'HOSTED'
  const keep = variant === 'hosted' ? 'HOSTED' : 'OFFLINE'
  const out = html.replace(block(drop), '').replace(block(keep), (_m, body) => body)
  if (/<!--@@\/?(OFFLINE|HOSTED)-->/.test(out))
    throw new Error('template has an unbalanced variant block')
  return out
}

export function renderStudio(studioDir = STUDIO_DIR, variant = 'offline') {
  const read = (f) => readFileSync(join(studioDir, f), 'utf8')
  const dataset = loadDataset(studioDir)
  if (variant === 'hosted') dataset.hosted = true
  const parts = {
    '/*@@STYLE@@*/': read('src/style.css'),
    '@@DATA@@': jsonForScript(dataset),
    '/*@@CORE@@*/': jsForScript(read('studio-core.cjs')),
    '/*@@APP@@*/': jsForScript(read('src/app.js'))
  }
  if (variant === 'hosted') parts['/*@@STYLE_HOSTED@@*/'] = read('src/style.hosted.css')
  let html = selectVariant(read('src/template.html'), variant)
  for (const [marker, body] of Object.entries(parts)) {
    if (!html.includes(marker)) throw new Error(`template is missing ${marker}`)
    html = html.replace(marker, () => body)
  }
  return html
}

function write(out, html) {
  mkdirSync(dirname(out), { recursive: true })
  writeFileSync(out, html)
  return { out, bytes: Buffer.byteLength(html) }
}

export function buildStudio({ studioDir = STUDIO_DIR, out = DEFAULT_OUT } = {}) {
  return write(out, renderStudio(studioDir, 'offline'))
}

export function buildHostedStudio({ studioDir = STUDIO_DIR, out = DEFAULT_HOSTED_OUT } = {}) {
  return write(out, renderStudio(studioDir, 'hosted'))
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const args = process.argv.slice(2)
  const pathArg = (flag, fallback) => {
    const i = args.indexOf(flag)
    return i >= 0 ? resolve(args[i + 1] ?? '') : fallback
  }
  const out = pathArg('--out', DEFAULT_OUT)
  const hostedOut = pathArg('--hosted-out', DEFAULT_HOSTED_OUT)
  try {
    if (args.includes('--check')) {
      let ok = true
      for (const [name, file, variant] of [
        ['art-studio.html', out, 'offline'],
        ['hosted-art-studio.html', hostedOut, 'hosted']
      ]) {
        const same =
          existsSync(file) && readFileSync(file, 'utf8') === renderStudio(STUDIO_DIR, variant)
        console.log(
          same ? `${name} is up to date` : `${name} is stale: run node scripts/build-art-studio.mjs`
        )
        ok &&= same
      }
      process.exitCode = ok ? 0 : 1
    } else {
      for (const r of [buildStudio({ out }), buildHostedStudio({ out: hostedOut })])
        console.log(`wrote ${r.out} (${(r.bytes / 1048576).toFixed(2)} MB)`)
    }
  } catch (err) {
    console.error(err instanceof Error ? err.message : err)
    process.exitCode = 1
  }
}
