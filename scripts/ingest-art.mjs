/* global createImageBitmap, OffscreenCanvas */
// node scripts/ingest-art.mjs <incoming-dir> [--out <dir>] [--apply] [--slots <file>] [--reviewers <file>]
//   [--approvals <file>] [--skins-dir <dir>] [--credits <file>]   (tests point the last four at copies)
// Safe intake of delivered raster art (PNG, JPEG, WebP) described by <incoming-dir>/submission.json.
//   default  validate, decode in a sandboxed Chromium with no network, re-encode (metadata dropped) and STAGE the
//            result as reference-only under --out (default .cache/art-staging). Nothing enters the game.
//   --apply  the operator's explicit request to bundle into src/renderer/src/skins/<skin>/assets/art/ and update that
//            skin's artwork.ts and the credits. Only for items whose slot + SHA-256 + licence + holder match a record in
//            the operator's art-approvals.json made by a reviewer in trusted-reviewers.json. What the sender writes in
//            submission.json (rights, "authorization") is a claim, never an approval.
// The incoming directory is data: only read (never the working directory, never executed), never inside or around
// the project, and never holding any path this tool trusts or writes. Every write of a batch is one transaction:
// all of it lands or none of it. Contract: docs/design/art-v4/IMPLEMENTATION-CONTRACT.md.
import { existsSync, readFileSync, readdirSync, realpathSync } from 'node:fs'
import { join, relative, resolve, sep } from 'node:path'
import { fileURLToPath } from 'node:url'
import { root } from './lib/aliases.mjs'
import {
  DECODE_TIMEOUT_MS,
  IngestError,
  STAGING_MANIFEST,
  Transaction,
  USAGE,
  UsageError,
  checkDecodedMatchesHeader,
  checkDimensions,
  checkImageBytes,
  checkIncomingDir as checkIncomingDirRaw,
  insideDir,
  matchApproval,
  outputFormat,
  parseApprovals,
  parseArgs,
  parseReviewers,
  parseSubmission,
  readRegularFile,
  readSubmissionFile,
  sha256
} from './lib/art-ingest.mjs'

const SLOTS_FILE = 'docs/design/art-v4/art-slots.json'
const REVIEWERS_FILE = 'docs/design/art-v4/trusted-reviewers.json'
const APPROVALS_FILE = 'docs/design/art-v4/art-approvals.json'
const CREDITS_FILE = 'docs/design/art-v4/art-credits.json'
const SKINS_DIR = 'src/renderer/src/skins'
const DEFAULT_OUT = '.cache/art-staging'

/**
 * Decode in a sandboxed headless Chromium: all requests aborted, EXIF orientation applied, ONE deadline over launch,
 * context, page and decode. Returns { width, height, bytes } of the upright, metadata-free re-encode.
 */
export async function decodeAndReencode(
  bytes,
  format,
  quality = 0.92,
  timeoutMs = DECODE_TIMEOUT_MS
) {
  let stage = 'loading Playwright'
  let browser
  let timer
  let late = false
  const work = (async () => {
    let chromium
    try {
      ;({ chromium } = await import('playwright'))
    } catch (e) {
      throw new IngestError(`Playwright is not available: ${firstLine(e)}`)
    }
    stage = 'starting the sandboxed Chromium'
    try {
      browser = await chromium.launch({ headless: true, chromiumSandbox: true, timeout: timeoutMs })
    } catch (e) {
      throw new IngestError(
        `could not start Chromium (is it installed? try "npx playwright install chromium"): ${firstLine(e)}`
      )
    }
    if (late) {
      // the deadline already fired (and its finally saw no browser): this launch finished too late, close it here
      await browser.close().catch(() => {})
      throw new IngestError('decode timed out')
    }
    stage = 'preparing the decoder page'
    const ctx = await browser.newContext({
      offline: true,
      javaScriptEnabled: true,
      acceptDownloads: false
    })
    await ctx.route('**/*', (r) => r.abort())
    const page = await ctx.newPage()
    stage = 'decoding'
    return page.evaluate(
      async ({ b64, mime, q }) => {
        const bin = atob(b64)
        const arr = new Uint8Array(bin.length)
        for (let i = 0; i < bin.length; i++) arr[i] = bin.charCodeAt(i)
        const bmp = await createImageBitmap(new Blob([arr]), { imageOrientation: 'from-image' })
        const c = new OffscreenCanvas(bmp.width, bmp.height)
        const g = c.getContext('2d')
        g.drawImage(bmp, 0, 0)
        const out = await c.convertToBlob({ type: mime, quality: q })
        if (out.type !== mime) throw new Error(`encoder gave ${out.type}`)
        const buf = new Uint8Array(await out.arrayBuffer())
        let s = ''
        for (let i = 0; i < buf.length; i += 0x8000)
          s += String.fromCharCode(...buf.subarray(i, i + 0x8000))
        return { width: bmp.width, height: bmp.height, b64: btoa(s) }
      },
      {
        b64: bytes.toString('base64'),
        mime: format === 'png' ? 'image/png' : 'image/webp',
        q: quality
      }
    )
  })()
  work.catch(() => {})
  const deadline = new Promise((_, rej) => {
    timer = setTimeout(() => {
      late = true
      rej(
        new IngestError(`decode timed out after ${Math.round(timeoutMs / 1000)} s while ${stage}`)
      )
    }, timeoutMs)
  })
  try {
    const r = await Promise.race([work, deadline])
    return { width: r.width, height: r.height, bytes: Buffer.from(r.b64, 'base64') }
  } catch (e) {
    if (e instanceof IngestError) throw e
    if (stage === 'decoding')
      throw new IngestError(`could not decode the image (corrupt or unsupported): ${firstLine(e)}`)
    throw new IngestError(`the decoder failed while ${stage}: ${firstLine(e)}`)
  } finally {
    clearTimeout(timer)
    await browser?.close().catch(() => {})
  }
}
const firstLine = (e) => String(e?.message ?? e).split('\n')[0]

/** Run the decoder from the trusted project folder, never from a directory a sender could have planted files in. */
function enterTrustedCwd() {
  try {
    process.chdir(root)
  } catch {
    /* worker threads (tests) cannot chdir: the caller already checked cwd is outside incoming */
  }
}

function artworkTs(skin, keys) {
  const imports = keys.map((k) => `import ${k.name} from './art/${k.file}'`).join('\n')
  const body = keys.map((k) => `  ${k.name}`).join(',\n')
  return `// Reviewed raster artwork for this skin, keyed by slot id suffix (e.g. home, portrait, rank).
// Written by \`scripts/ingest-art.mjs --apply\`. Entries are bundled asset URLs only, never network URLs.
// A missing entry draws the vector fallback.
${imports}${imports ? '\n\n' : ''}export const ARTWORK: Readonly<Record<string, string | undefined>> = {${body ? `\n${body}\n` : ''}}
`
}

const ART_FILE = /^[a-z][a-z0-9-]*\.(png|webp)$/
const camel = (f) =>
  f.replace(/\.(png|webp)$/, '').replace(/-([a-z0-9])/g, (_, c) => c.toUpperCase())

/** artwork.ts text for a final list of art file names. One import per image name; a name twice is refused. */
function artworkFor(skin, files) {
  const names = new Map()
  for (const f of [...files].sort()) {
    const stem = f.replace(/\.(png|webp)$/, '')
    if (names.has(stem))
      throw new IngestError(`${skin}: ${stem} exists as both .png and .webp; remove one`)
    names.set(stem, f)
  }
  return artworkTs(
    skin,
    [...names.values()].map((f) => ({ file: f, name: camel(f) }))
  )
}
const basename = (p) => p.split(sep).pop()

/** Files already staged by an earlier batch in --out: the manifest and the files it names, nothing else. */
function knownStaged(out) {
  const manifest = join(out, STAGING_MANIFEST)
  if (!existsSync(manifest)) return new Set()
  try {
    const m = JSON.parse(readFileSync(manifest, 'utf8'))
    const names = (m.items ?? [])
      .map((i) => i.file)
      .filter((f) => typeof f === 'string' && /^[a-z][a-z0-9.-]*\.(png|webp)$/.test(f))
    return new Set([STAGING_MANIFEST, ...names])
  } catch {
    return new Set()
  }
}

const readJson = (p) => JSON.parse(readFileSync(p, 'utf8'))

export async function main(argv, hooks = {}) {
  try {
    const o = parseArgs(argv)
    const cwd = process.cwd()
    const paths = {
      out: resolve(root, o.out ?? DEFAULT_OUT),
      slots: resolve(root, o.slots ?? SLOTS_FILE),
      reviewers: resolve(root, o.reviewers ?? REVIEWERS_FILE),
      approvals: resolve(root, o.approvals ?? APPROVALS_FILE),
      credits: resolve(root, o.credits ?? CREDITS_FILE),
      'skins-dir': resolve(root, o['skins-dir'] ?? SKINS_DIR)
    }
    const incoming = checkIncomingDirRaw(resolve(o.incoming), {
      cwd,
      projectRoot: root,
      trusted: {
        out: { path: paths.out, dir: true },
        slots: { path: paths.slots, dir: false },
        reviewers: { path: paths.reviewers, dir: false },
        approvals: { path: paths.approvals, dir: false },
        credits: { path: paths.credits, dir: false },
        'skins-dir': { path: paths['skins-dir'], dir: true }
      }
    })
    enterTrustedCwd()
    const slots = readJson(paths.slots).slots
    const trusted = parseReviewers(readJson(paths.reviewers))
    const approvals = existsSync(paths.approvals) ? parseApprovals(readJson(paths.approvals)) : []
    const items = parseSubmission(
      JSON.parse(readSubmissionFile(join(incoming, 'submission.json')).toString('utf8')),
      slots
    )
    for (const it of items)
      if (it.ignoredAuthorization)
        console.warn(
          `note: ${it.slot.id}: the "authorization" in submission.json is ignored (only the operator's approvals file counts)`
        )

    // A reserved slot is proposal-only: the skin draws it from live data or cosmetics, so --apply refuses it before
    // anything is read or written. Staging a proposal (no --apply) stays fine.
    if (o.apply) {
      const reserved = items.filter((it) => it.slot.status !== 'wired')
      if (reserved.length)
        throw new IngestError(
          `--apply: reserved slot, proposal-only (not wired into the game): ${reserved.map((it) => `${it.slot.id} (${it.slot.reason ?? 'no reason recorded'})`).join('; ')}`
        )
    }

    // 1. Validate and decode everything in memory. Nothing is written yet.
    const staged = []
    for (const it of items) {
      const p = insideDir(incoming, it.file)
      const buf = readRegularFile(p, it.file)
      if (relative(incoming, realpathSync(p)).startsWith('..'))
        throw new IngestError(`${it.file}: leaves the incoming directory`)
      const digest = sha256(buf)
      const { format } = checkImageBytes(buf, it.file, it.slot)
      const fmt = outputFormat(it.slot)
      const r = await decodeAndReencode(buf, fmt)
      checkDecodedMatchesHeader(it.file, buf, format, r)
      checkDimensions(it.file, r, it.slot)
      const verdict = matchApproval(it, digest, approvals, trusted)
      staged.push({
        item: it,
        verdict,
        out: r.bytes,
        entry: {
          slot: it.slot.id,
          file: `${it.slot.id}.${fmt}`,
          from: format,
          width: r.width,
          height: r.height,
          bytes: r.bytes.length,
          sha256: digest,
          author: it.author,
          source: it.source,
          claimedRights: {
            license: it.rights.license,
            holder: it.rights.holder,
            commercial: it.rights.claimsCommercial
          },
          approved: verdict.ok,
          referenceOnly: !verdict.ok
        }
      })
    }
    if (o.apply) {
      const no = staged.filter((x) => !x.verdict.ok)
      if (no.length)
        throw new IngestError(
          `--apply: not approved for commercial inclusion: ${no.map((x) => `${x.item.slot.id} (${x.verdict.reason})`).join('; ')}`
        )
    }

    // 2. One transaction for every write of the batch.
    const tx = new Transaction({ fault: hooks.fault })
    const known = knownStaged(paths.out)
    for (const x of staged) {
      const target = join(paths.out, x.entry.file)
      if (existsSync(target) && !known.has(x.entry.file))
        throw new IngestError(
          `${x.entry.file}: already exists in --out and was not staged by this tool; not overwriting`
        )
      tx.put(target, x.out)
    }
    const fresh = new Set([STAGING_MANIFEST, ...staged.map((x) => x.entry.file)])
    for (const name of known)
      if (!fresh.has(name) && existsSync(join(paths.out, name))) tx.remove(join(paths.out, name))
    tx.put(
      join(paths.out, STAGING_MANIFEST),
      JSON.stringify({ schema: 1, items: staged.map((x) => x.entry) }, null, 2) + '\n'
    )
    const log = staged.map(
      (x) =>
        `staged ${x.entry.file} (${x.entry.width}x${x.entry.height}, ${x.verdict.ok ? 'operator-approved' : 'reference-only'})`
    )
    if (o.apply) {
      const skinsRoot = paths['skins-dir']
      const credits = readJson(paths.credits)
      const bySkin = new Map()
      for (const x of staged) {
        const it = x.item
        const skinDir = join(skinsRoot, it.slot.skin)
        const art = join(skinDir, 'assets/art')
        const ext = x.entry.file.split('.').pop()
        const other = ext === 'png' ? 'webp' : 'png'
        tx.put(join(art, `${it.slot.key}.${ext}`), x.out)
        // a format change replaces the known alternate of this same slot, and nothing else
        const alt = join(art, `${it.slot.key}.${other}`)
        if (existsSync(alt)) tx.remove(alt)
        credits.raster = credits.raster.filter((c) => c.slot !== it.slot.id)
        credits.raster.push({
          slot: it.slot.id,
          file: `${it.slot.skin}/assets/art/${it.slot.key}.${ext}`,
          sha256: x.entry.sha256,
          author: it.author,
          source: it.source,
          license: it.rights.license,
          holder: it.rights.holder,
          authorization: {
            reviewer: x.verdict.approval.reviewer,
            date: x.verdict.approval.date,
            record: x.verdict.approval.record
          }
        })
        const s = bySkin.get(skinDir) ?? { add: new Set(), drop: new Set() }
        s.add.add(`${it.slot.key}.${ext}`)
        s.drop.add(`${it.slot.key}.${other}`)
        bySkin.set(skinDir, s)
      }
      credits.raster.sort((a, b) => a.slot.localeCompare(b.slot))
      tx.put(paths.credits, JSON.stringify(credits, null, 2) + '\n')
      for (const [skinDir, s] of bySkin) {
        const art = join(skinDir, 'assets/art')
        const now = existsSync(art) ? readdirSync(art).filter((f) => ART_FILE.test(f)) : []
        const final = [...now.filter((f) => !s.drop.has(f)), ...s.add]
        const mine = credits.raster.filter((c) => c.file.startsWith(`${basename(skinDir)}/`))
        tx.put(
          join(art, 'ART-CREDITS.json'),
          JSON.stringify({ schema: 1, items: mine }, null, 2) + '\n'
        )
        tx.put(
          join(art, 'LICENSE-ART.txt'),
          `Artwork in this folder is bundled under the per-item rights recorded in ART-CREDITS.json.\nEach item has a license, a rights holder and the project operator's recorded commercial approval.\nThis file is a pointer, not a licence grant; the fonts' OFL does not cover artwork.\n`
        )
        tx.put(
          join(skinDir, 'assets/artwork.ts'),
          artworkFor(basename(skinDir), [...new Set(final)])
        )
        log.push(`bundled into ${relative(root, skinDir)}`)
      }
    }
    tx.commit()
    for (const l of log) console.log(l)
    return 0
  } catch (e) {
    if (e instanceof UsageError) {
      console.error(`ingest-art: ${e.message}\n${USAGE}`)
      return 2
    }
    if (e instanceof IngestError || e?.code === 'ENOENT' || e instanceof SyntaxError) {
      console.error(`ingest refused: ${e.message}`)
      return 1
    }
    throw e
  }
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url))
  process.exitCode = await main(process.argv.slice(2))
