// Pure checks for the art ingest (no browser, no writes): the submission schema, file names, headers and rights.
// Used by scripts/ingest-art.mjs and tests/scripts/art-ingest.test.ts.
import { createHash, randomBytes } from 'node:crypto'
import {
  closeSync,
  constants as fsc,
  existsSync,
  fstatSync,
  lstatSync,
  mkdirSync,
  openSync,
  readSync,
  realpathSync,
  renameSync,
  rmSync,
  rmdirSync,
  writeFileSync
} from 'node:fs'
import { basename, dirname, isAbsolute, join, relative, resolve, sep } from 'node:path'

export const MAX_BYTES = 10 * 1024 * 1024
export const MAX_DIM = 4096
export const MAX_PIXELS = 8 * 1024 * 1024
export const DECODE_TIMEOUT_MS = 30_000
export const STAGING_MANIFEST = 'staging-manifest.json'
const ASPECT_TOLERANCE = 0.01

/** @typedef {{ id: string, skin: string, key: string, width: number, height: number, transparent: boolean }} Slot */

export class IngestError extends Error {}
/** A command-line mistake: the message is followed by the usage text and the exit code is 2. */
export class UsageError extends IngestError {}
export const USAGE =
  'usage: node scripts/ingest-art.mjs <incoming-dir> [--out <dir>] [--apply] [--slots <file>]\n' +
  '         [--reviewers <file>] [--approvals <file>] [--skins-dir <dir>] [--credits <file>]'
const fail = (m) => {
  throw new IngestError(m)
}

/** Format by magic bytes: 'png' | 'jpeg' | 'webp' | null. SVG, HTML, GIF and everything else give null. */
export function sniff(buf) {
  if (
    buf.length >= 8 &&
    buf.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))
  )
    return 'png'
  if (buf.length >= 3 && buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) return 'jpeg'
  if (
    buf.length >= 12 &&
    buf.toString('latin1', 0, 4) === 'RIFF' &&
    buf.toString('latin1', 8, 12) === 'WEBP'
  )
    return 'webp'
  return null
}

/** Declared pixel size from the header alone (before any decoder sees the file), or null when unreadable. */
export function headerSize(buf, format) {
  try {
    if (format === 'png') {
      if (buf.length < 24 || buf.toString('latin1', 12, 16) !== 'IHDR') return null
      return { width: buf.readUInt32BE(16), height: buf.readUInt32BE(20) }
    }
    if (format === 'jpeg') {
      let i = 2
      while (i + 9 < buf.length) {
        if (buf[i] !== 0xff) return null
        const m = buf[i + 1]
        if (m === 0xff) {
          i++
          continue
        }
        if (m === 0xd8 || (m >= 0xd0 && m <= 0xd7) || m === 0x01) {
          i += 2
          continue
        }
        const len = buf.readUInt16BE(i + 2)
        if (m >= 0xc0 && m <= 0xcf && m !== 0xc4 && m !== 0xc8 && m !== 0xcc)
          return { height: buf.readUInt16BE(i + 5), width: buf.readUInt16BE(i + 7) }
        if (len < 2) return null
        i += 2 + len
      }
      return null
    }
    if (format === 'webp') {
      const kind = buf.toString('latin1', 12, 16)
      if (kind === 'VP8X')
        return { width: 1 + buf.readUIntLE(24, 3), height: 1 + buf.readUIntLE(27, 3) }
      if (kind === 'VP8L') {
        const b = buf.readUInt32LE(21)
        return { width: (b & 0x3fff) + 1, height: ((b >> 14) & 0x3fff) + 1 }
      }
      if (kind === 'VP8 ')
        return { width: buf.readUInt16LE(26) & 0x3fff, height: buf.readUInt16LE(28) & 0x3fff }
    }
  } catch {
    return null
  }
  return null
}

/** EXIF orientation (1..8) of a JPEG, 1 when absent or unreadable. 5..8 mean the stored picture is turned a quarter. */
export function jpegOrientation(buf) {
  try {
    let i = 2
    while (i + 4 <= buf.length) {
      if (buf[i] !== 0xff) return 1
      const m = buf[i + 1]
      if (m === 0xff) {
        i++
        continue
      }
      if (m === 0xd8 || (m >= 0xd0 && m <= 0xd7) || m === 0x01) {
        i += 2
        continue
      }
      if (m === 0xda || m === 0xd9) return 1
      const len = buf.readUInt16BE(i + 2)
      if (len < 2) return 1
      if (m === 0xe1 && buf.toString('latin1', i + 4, i + 10) === 'Exif\0\0') {
        const t = i + 10
        const le = buf.toString('latin1', t, t + 2) === 'II'
        if (!le && buf.toString('latin1', t, t + 2) !== 'MM') return 1
        const u16 = (o) => (le ? buf.readUInt16LE(o) : buf.readUInt16BE(o))
        const u32 = (o) => (le ? buf.readUInt32LE(o) : buf.readUInt32BE(o))
        if (u16(t + 2) !== 42) return 1
        const ifd = t + u32(t + 4)
        const n = u16(ifd)
        for (let k = 0; k < n; k++) {
          const e = ifd + 2 + k * 12
          if (e + 12 > i + 2 + len) return 1
          if (u16(e) === 0x0112) {
            const v = u16(e + 8)
            return v >= 1 && v <= 8 ? v : 1
          }
        }
        return 1
      }
      i += 2 + len
    }
  } catch {
    return 1
  }
  return 1
}

/** The size a viewer sees: the stored header size, turned when a JPEG's EXIF orientation is 5..8. */
export function displaySize(buf, format) {
  const size = headerSize(buf, format)
  if (!size) return null
  if (format === 'jpeg' && jpegOrientation(buf) >= 5)
    return { width: size.height, height: size.width }
  return size
}

export const sha256 = (buf) => createHash('sha256').update(buf).digest('hex')

const EXT = { png: ['.png'], jpeg: ['.jpg', '.jpeg'], webp: ['.webp'] }

/** A bare file name inside the incoming directory: no separators, no dot-dot, no URL, no drive, no hidden file. */
export function checkFileName(name) {
  if (typeof name !== 'string' || name === '' || name.length > 100)
    fail('file: a short bare file name is required')
  if (
    /[\\/\0:]/.test(name) ||
    name.includes('..') ||
    name.startsWith('.') ||
    isAbsolute(name) ||
    basename(name) !== name
  )
    fail(`file: ${JSON.stringify(name)} is not a bare file name`)
  const lower = name.toLowerCase()
  if (
    !Object.values(EXT)
      .flat()
      .some((e) => lower.endsWith(e))
  )
    fail('file: only .png, .jpg, .jpeg and .webp are accepted')
  return name
}

/** Resolve a bare name inside dir; throws when the result would leave dir. */
export function insideDir(dir, name) {
  const base = resolve(dir)
  const p = resolve(base, checkFileName(name))
  if (!p.startsWith(base + sep)) fail('file: path leaves the incoming directory')
  return p
}

const str = (v, what, max = 500) => {
  if (typeof v !== 'string' || v.trim() === '' || v.length > max)
    fail(`${what}: a non-empty text of at most ${max} characters is required`)
  // eslint-disable-next-line no-control-regex
  if (/[\u0000-\u001f]/.test(v)) fail(`${what}: control characters are not allowed`)
  return v.trim()
}

/**
 * Validate a parsed submission.json against the approved slots. Returns normalised items; throws IngestError on the
 * first problem. Everything in it is a CLAIM by the sender: `rights.commercial: true` only says the sender asserts a
 * commercial grant. Any `rights.authorization` the sender includes is ignored (flagged as `ignoredAuthorization`):
 * authorisation comes only from the operator's own approvals file, see matchApproval.
 * @param {unknown} raw
 * @param {readonly Slot[]} slots
 */
export function parseSubmission(raw, slots) {
  if (typeof raw !== 'object' || raw === null || Array.isArray(raw))
    fail('submission: an object is required')
  if (raw.schema !== 1) fail('submission: schema must be 1')
  if (!Array.isArray(raw.items) || raw.items.length === 0 || raw.items.length > 64)
    fail('submission: 1 to 64 items are required')
  const seen = new Set()
  return raw.items.map((it, n) => {
    const at = `items[${n}]`
    if (typeof it !== 'object' || it === null) fail(`${at}: an object is required`)
    const slot = slots.find((s) => s.id === it.slot)
    if (!slot) fail(`${at}.slot: ${JSON.stringify(it.slot)} is not an approved slot`)
    if (seen.has(slot.id)) fail(`${at}.slot: ${slot.id} appears twice`)
    seen.add(slot.id)
    const file = checkFileName(it.file)
    const author = str(it.author, `${at}.author`, 120)
    const source = str(it.source, `${at}.source`)
    if (typeof it.rights !== 'object' || it.rights === null)
      fail(`${at}.rights: an object is required`)
    const license = str(it.rights.license, `${at}.rights.license`, 200)
    const holder = str(it.rights.holder, `${at}.rights.holder`, 200)
    if (it.rights.commercial !== undefined && typeof it.rights.commercial !== 'boolean')
      fail(`${at}.rights.commercial: true or false`)
    const claimsCommercial = it.rights.commercial === true
    return {
      slot,
      file,
      author,
      source,
      rights: { license, holder, claimsCommercial },
      ignoredAuthorization: it.rights.authorization !== undefined
    }
  })
}

const SHA_RE = /^[0-9a-f]{64}$/
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/

/** Parse the operator-owned reviewers list (an array of non-empty names). */
export function parseReviewers(raw) {
  if (typeof raw !== 'object' || raw === null || !Array.isArray(raw.reviewers))
    fail('reviewers file: { "reviewers": [names] } is required')
  for (const r of raw.reviewers) str(r, 'reviewers[]', 120)
  return raw.reviewers
}

/**
 * Parse the operator-owned approvals file. Each record approves ONE submitted file (slot + SHA-256 of its bytes)
 * under one licence and holder for commercial inclusion. Nothing the sender wrote can create or alter a record.
 */
export function parseApprovals(raw) {
  if (typeof raw !== 'object' || raw === null || raw.schema !== 1 || !Array.isArray(raw.approvals))
    fail('approvals file: { "schema": 1, "approvals": [...] } is required')
  return raw.approvals.map((a, n) => {
    const at = `approvals[${n}]`
    if (typeof a !== 'object' || a === null) fail(`${at}: an object is required`)
    if (a.scope !== 'commercial') fail(`${at}.scope: "commercial" is the only scope`)
    if (typeof a.sha256 !== 'string' || !SHA_RE.test(a.sha256))
      fail(`${at}.sha256: 64 lowercase hex characters`)
    const date = str(a.date, `${at}.date`, 10)
    if (!DATE_RE.test(date)) fail(`${at}.date: YYYY-MM-DD`)
    return {
      slot: str(a.slot, `${at}.slot`, 120),
      sha256: a.sha256,
      scope: 'commercial',
      license: str(a.license, `${at}.license`, 200),
      holder: str(a.holder, `${at}.holder`, 200),
      reviewer: str(a.reviewer, `${at}.reviewer`, 120),
      date,
      record: str(a.record, `${at}.record`)
    }
  })
}

/**
 * Is this item approved for commercial inclusion by the operator? The submission must claim it AND an approval must
 * match the slot, the SHA-256 of the submitted bytes, the licence and the holder, made by a reviewer the operator
 * trusts. Returns { ok: true, approval } or { ok: false, reason }.
 */
export function matchApproval(item, digest, approvals, trusted) {
  if (!item.rights.claimsCommercial)
    return { ok: false, reason: 'the submission does not claim a commercial grant' }
  const same = approvals.filter((a) => a.slot === item.slot.id && a.sha256 === digest)
  if (same.length === 0)
    return { ok: false, reason: `no operator approval for ${item.slot.id} with sha256 ${digest}` }
  const scoped = same.find(
    (a) => a.license === item.rights.license && a.holder === item.rights.holder
  )
  if (!scoped)
    return { ok: false, reason: 'the licence or holder differs from the operator approval' }
  if (!trusted.includes(scoped.reviewer))
    return {
      ok: false,
      reason: `reviewer ${JSON.stringify(scoped.reviewer)} is not a trusted reviewer`
    }
  return { ok: true, approval: scoped }
}

/** Check one file's bytes against its slot before decoding. Returns { format, width, height } as DISPLAYED. */
export function checkImageBytes(buf, file, slot) {
  if (buf.length === 0) fail(`${file}: empty file`)
  if (buf.length > MAX_BYTES) fail(`${file}: larger than ${MAX_BYTES / 1024 / 1024} MB`)
  const format = sniff(buf)
  if (!format)
    fail(`${file}: not a PNG, JPEG or WebP image (SVG, HTML and other types are refused)`)
  const ext = file.toLowerCase().slice(file.lastIndexOf('.'))
  if (!EXT[format].includes(ext))
    fail(`${file}: the extension does not match the file contents (${format})`)
  const size = headerSize(buf, format)
  if (!size || size.width < 1 || size.height < 1) fail(`${file}: unreadable image header`)
  // A phone JPEG is stored sideways with an EXIF orientation 5..8: judge the size a viewer would see.
  const shown = displaySize(buf, format)
  checkDimensions(file, shown, slot)
  return { format, ...shown }
}

/** After decoding: the decoder's (orientation-applied) size must be the size the header promised. */
export function checkDecodedMatchesHeader(file, buf, format, decoded) {
  const want = displaySize(buf, format)
  const swapped = want && { width: want.height, height: want.width }
  const same = (a, b) => a && a.width === b.width && a.height === b.height
  // JPEG: exactly the oriented size. PNG and WebP carry no orientation we honour: the stored size, either way round.
  if (format === 'jpeg' ? !same(want, decoded) : !same(want, decoded) && !same(swapped, decoded))
    fail(`${file}: the decoded size ${decoded.width}x${decoded.height} differs from its header`)
}

/** Dimension rules shared by the header check and the decoded size: caps, aspect ratio, not smaller than the spec. */
export function checkDimensions(file, { width, height }, slot) {
  if (width > MAX_DIM || height > MAX_DIM)
    fail(`${file}: ${width}x${height} exceeds ${MAX_DIM} px on a side`)
  if (width * height > MAX_PIXELS) fail(`${file}: more than ${MAX_PIXELS} pixels`)
  const want = slot.width / slot.height
  if (Math.abs(width / height / want - 1) > ASPECT_TOLERANCE)
    fail(
      `${file}: ${width}x${height} does not keep the ${slot.width}x${slot.height} aspect ratio of ${slot.id} (images are never stretched)`
    )
  if (width < slot.width)
    fail(
      `${file}: ${width}x${height} is smaller than the ${slot.width}x${slot.height} of ${slot.id}`
    )
}

/** The output format for a slot: transparent slots keep PNG alpha, the rest are WebP. */
export const outputFormat = (slot) => (slot.transparent ? 'png' : 'webp')

const MAX_SUBMISSION_BYTES = 1024 * 1024

/**
 * Read one regular file safely: no symbolic link at the last step, not a hardlinked file (nlink must be 1), size
 * limited BEFORE reading. The checks run on the opened descriptor, so there is no check-then-open gap.
 */
export function readRegularFile(path, label, maxBytes = MAX_BYTES) {
  const l = lstatSync(path)
  if (l.isSymbolicLink()) fail(`${label}: not a regular file (symbolic link)`)
  if (!l.isFile()) fail(`${label}: not a regular file`)
  const noFollow = fsc.O_NOFOLLOW ?? 0
  const fd = openSync(path, fsc.O_RDONLY | noFollow)
  try {
    const st = fstatSync(fd)
    if (!st.isFile()) fail(`${label}: not a regular file`)
    if (st.nlink !== 1) fail(`${label}: not a regular file (hard link, nlink ${st.nlink})`)
    if (st.size > maxBytes) fail(`${label}: larger than ${Math.round(maxBytes / 1024 / 1024)} MB`)
    const buf = Buffer.alloc(st.size)
    let at = 0
    while (at < buf.length) {
      const n = readSync(fd, buf, at, buf.length - at, at)
      if (n === 0) break
      at += n
    }
    return buf.subarray(0, at)
  } finally {
    closeSync(fd)
  }
}
export const readSubmissionFile = (path) =>
  readRegularFile(path, 'submission.json', MAX_SUBMISSION_BYTES)

/** realpath of the longest existing prefix of p, plus the rest: where a path would really land. */
export function realish(p) {
  const abs = resolve(p)
  const rest = []
  let cur = abs
  while (!existsSync(cur)) {
    const up = dirname(cur)
    if (up === cur) break
    rest.unshift(basename(cur))
    cur = up
  }
  return join(realpathSync(cur), ...rest)
}

/** True when child is the same path as parent or lies below it. */
export function isInside(child, parent) {
  const r = relative(parent, child)
  return r === '' || (!r.startsWith('..') && !isAbsolute(r))
}

/**
 * The incoming directory is untrusted data. It must be a real directory that is not inside the project, does not
 * contain the project, does not contain the current directory, and does not hold (or sit inside) any path the tool
 * trusts or writes: --out, --slots, --reviewers, --approvals, --credits, --skins-dir.
 * @param {string} incoming
 * @param {{ cwd: string, projectRoot: string, trusted: Record<string, { path: string, dir: boolean }> }} o
 */
export function checkIncomingDir(incoming, { cwd, projectRoot, trusted }) {
  const st = lstatSync(incoming)
  if (st.isSymbolicLink() || !st.isDirectory())
    fail('incoming must be a real directory (not a link)')
  const dir = realpathSync(incoming)
  const here = realpathSync(cwd)
  if (isInside(here, dir))
    fail('run from outside the incoming directory (it holds untrusted files)')
  const proj = realpathSync(projectRoot)
  if (isInside(dir, proj) || isInside(proj, dir))
    fail('the incoming directory must be outside the project and must not contain it')
  for (const [name, { path, dir: isDir }] of Object.entries(trusted)) {
    const real = realish(path)
    const anchor = isDir ? real : dirname(real)
    if (isInside(real, dir) || isInside(dir, anchor))
      fail(`--${name} must not be inside the incoming directory or contain it`)
  }
  return dir
}

const VALUE_OPTIONS = ['out', 'slots', 'reviewers', 'approvals', 'skins-dir', 'credits']

/** Strict argument parsing. Throws UsageError for a missing value, an unknown option or a missing directory. */
export function parseArgs(argv) {
  const args = argv.filter((a) => a !== '--')
  const opts = { apply: false }
  let incoming
  for (let i = 0; i < args.length; i++) {
    const a = args[i]
    if (a === '--apply') opts.apply = true
    else if (a.startsWith('--')) {
      const name = a.slice(2)
      if (!VALUE_OPTIONS.includes(name)) throw new UsageError(`unknown option ${a}`)
      const v = args[i + 1]
      if (v === undefined || v === '' || v.startsWith('--'))
        throw new UsageError(`${a} needs a value`)
      opts[name] = v
      i++
    } else if (incoming === undefined) incoming = a
    else throw new UsageError(`unexpected argument ${JSON.stringify(a)}`)
  }
  if (incoming === undefined) throw new UsageError('an incoming directory is required')
  return { incoming, ...opts }
}

/**
 * All-or-nothing file changes. put() and remove() only record intent. commit() writes every new file beside its
 * target first, then swaps targets one by one keeping the old bytes aside; any failure puts every old file back,
 * removes the new ones and any directory it created, and leaves nothing behind. Files only: it never deletes a
 * directory tree and never touches a path it was not given.
 * @param {{ fault?: (step: number, what: string) => void }} [o] test hook: throw to simulate a failure
 */
export class Transaction {
  constructor(o = {}) {
    this.ops = []
    this.fault = o.fault
  }
  put(target, data) {
    this.ops.push({ kind: 'put', target: resolve(target), data })
  }
  remove(target) {
    this.ops.push({ kind: 'remove', target: resolve(target) })
  }
  commit() {
    const tag = randomBytes(6).toString('hex')
    const temps = []
    const createdDirs = []
    const undo = []
    const backups = []
    let step = 0
    const tick = (what) => this.fault?.(step++, what)
    try {
      const seen = new Set()
      for (const op of this.ops) {
        if (seen.has(op.target)) fail(`internal: ${op.target} changed twice in one batch`)
        seen.add(op.target)
        const dir = dirname(op.target)
        const missing = []
        for (let d = dir; !existsSync(d); d = dirname(d)) missing.unshift(d)
        for (const d of missing) {
          mkdirSync(d)
          createdDirs.push(d)
        }
        if (existsSync(op.target) || isLink(op.target)) {
          const st = lstatSync(op.target)
          if (!st.isFile())
            fail(`${op.target}: refusing to replace something that is not a plain file`)
        }
        if (op.kind === 'put') {
          const tmp = join(dir, `.${basename(op.target)}.iwbam-new-${tag}`)
          tick(`write ${basename(op.target)}`)
          writeFileSync(tmp, op.data, { flag: 'wx' })
          temps.push(tmp)
          op.tmp = tmp
        }
      }
      for (const op of this.ops) {
        const had = existsSync(op.target)
        if (had) {
          const bak = join(dirname(op.target), `.${basename(op.target)}.iwbam-old-${tag}`)
          tick(`back up ${basename(op.target)}`)
          renameSync(op.target, bak)
          backups.push(bak)
          undo.push(() => renameSync(bak, op.target))
        }
        if (op.kind === 'put') {
          tick(`publish ${basename(op.target)}`)
          renameSync(op.tmp, op.target)
          undo.push(() => rmSync(op.target, { force: true }))
        }
      }
    } catch (e) {
      const stuck = []
      for (const u of undo.reverse()) {
        try {
          u()
        } catch (err) {
          stuck.push(String(err?.message ?? err))
        }
      }
      for (const t of temps) rmSync(t, { force: true })
      for (const d of createdDirs.reverse()) {
        try {
          rmdirSync(d)
        } catch {
          /* not empty or already gone: leave it */
        }
      }
      if (stuck.length)
        throw new IngestError(
          `batch failed and could not be fully rolled back (${stuck.join('; ')}); old files are kept as *.iwbam-old-${tag}`
        )
      throw e
    }
    for (const b of backups) rmSync(b, { force: true })
  }
}
function isLink(p) {
  try {
    return lstatSync(p).isSymbolicLink()
  } catch {
    return false
  }
}
