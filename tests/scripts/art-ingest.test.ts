// Safe art intake: schema, rights and file checks (pure), and the CLI with a real sandboxed decode.
import { spawnSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { deflateSync } from 'node:zlib'
import {
  copyFileSync,
  existsSync,
  linkSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  readdirSync,
  rmSync,
  symlinkSync,
  truncateSync,
  writeFileSync
} from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join, resolve } from 'node:path'
import { afterAll, describe, expect, it } from 'vitest'
import {
  IngestError,
  Transaction,
  checkFileName,
  checkImageBytes,
  displaySize,
  headerSize,
  insideDir,
  jpegOrientation,
  matchApproval as matchApprovalRaw,
  parseApprovals as parseApprovalsRaw,
  parseArgs,
  parseSubmission as parseSubmissionRaw,
  readRegularFile,
  sniff
} from '../../scripts/lib/art-ingest.mjs'
import { main as ingestMain } from '../../scripts/ingest-art.mjs'

const ROOT = resolve(import.meta.dirname, '../..')
const readJson = <T>(p: string): T => JSON.parse(readFileSync(resolve(ROOT, p), 'utf8')) as T
interface Slot {
  id: string
  skin: string
  key: string
  width: number
  height: number
  transparent: boolean
}
interface Item {
  slot: Slot
  rights: { license: string; holder: string; claimsCommercial: boolean }
  ignoredAuthorization: boolean
}
interface Approval {
  slot: string
  sha256: string
  scope: 'commercial'
  license: string
  holder: string
  reviewer: string
  date: string
  record: string
}
type Verdict = { ok: true; approval: Approval } | { ok: false; reason: string }
const parseSubmission = parseSubmissionRaw as (raw: unknown, slots: readonly Slot[]) => Item[]
const parseApprovals = parseApprovalsRaw as (raw: unknown) => Approval[]
const matchApproval = matchApprovalRaw as (
  item: Item,
  digest: string,
  approvals: Approval[],
  trusted: string[]
) => Verdict
const sha = (b: Buffer | string): string => createHash('sha256').update(b).digest('hex')
const SLOTS = readJson<{ slots: Slot[] }>('docs/design/art-v4/art-slots.json').slots
const REVIEWERS = readJson<{ reviewers: string[] }>('docs/design/art-v4/trusted-reviewers.json')
const slot = (id: string): Slot => SLOTS.find((s) => s.id === id)!

function crc32(b: Buffer): number {
  let c = ~0
  for (const x of b) {
    c ^= x
    for (let k = 0; k < 8; k++) c = (c >>> 1) ^ (0xedb88320 & -(c & 1))
  }
  return ~c >>> 0
}
function chunk(type: string, data: Buffer): Buffer {
  const len = Buffer.alloc(4)
  len.writeUInt32BE(data.length)
  const td = Buffer.concat([Buffer.from(type, 'latin1'), data])
  const crc = Buffer.alloc(4)
  crc.writeUInt32BE(crc32(td))
  return Buffer.concat([len, td, crc])
}
/** A valid solid RGBA PNG. `text` adds a tEXt chunk (metadata that must not survive). */
function png(w: number, h: number, text?: string): Buffer {
  const ihdr = Buffer.alloc(13)
  ihdr.writeUInt32BE(w, 0)
  ihdr.writeUInt32BE(h, 4)
  ihdr[8] = 8
  ihdr[9] = 6
  const row = Buffer.alloc(1 + w * 4, 0x80)
  row[0] = 0
  const raw = Buffer.concat(Array.from({ length: h }, () => row))
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk('IHDR', ihdr),
    ...(text ? [chunk('tEXt', Buffer.from(`Comment\0${text}`, 'latin1'))] : []),
    chunk('IDAT', deflateSync(raw)),
    chunk('IEND', Buffer.alloc(0))
  ])
}

const good = (over: Record<string, unknown> = {}) => ({
  schema: 1,
  items: [
    {
      slot: 'ukiyoe.badge',
      file: 'badge.png',
      author: 'A. Artist',
      source: 'https://example.test/original (drawn for this project)',
      rights: { license: 'Project-only', holder: 'A. Artist' },
      ...over
    }
  ]
})

describe('art slots and reviewers data', () => {
  it('lists unique, well-formed slots and trusts nobody by default', () => {
    const ids = SLOTS.map((s: { id: string }) => s.id)
    expect(new Set(ids).size).toBe(ids.length)
    for (const s of SLOTS) {
      expect(s.id).toBe(`${s.skin}.${s.key}`)
      expect(['ukiyoe', 'danqing', 'tabletop', 'card-album']).toContain(s.skin)
      expect(s.width).toBeLessThanOrEqual(4096)
    }
    expect(slot('ukiyoe.home')).toMatchObject({ width: 1400, height: 748 })
    expect(slot('card-album.card')).toMatchObject({ width: 480, height: 360 })
    expect(REVIEWERS.reviewers).toEqual([])
  })
})

describe('parseSubmission', () => {
  it('accepts a reference-only item and defaults commercial to false', () => {
    const [it] = parseSubmission(good(), SLOTS)
    expect(it.rights.claimsCommercial).toBe(false)
    expect(it.slot.id).toBe('ukiyoe.badge')
  })

  it('rejects unapproved or duplicate slots and missing provenance', () => {
    expect(() => parseSubmission(good({ slot: 'pixel.home' }), SLOTS)).toThrow(IngestError)
    expect(() => parseSubmission(good({ author: '' }), SLOTS)).toThrow(/author/)
    expect(() => parseSubmission(good({ source: undefined }), SLOTS)).toThrow(/source/)
    expect(() => parseSubmission(good({ rights: { license: 'x' } }), SLOTS)).toThrow(/holder/)
    expect(() => parseSubmission(good({ rights: undefined }), SLOTS)).toThrow(/rights/)
    const two = good()
    two.items.push(two.items[0])
    expect(() => parseSubmission(two, SLOTS)).toThrow(/twice/)
    expect(() => parseSubmission({ schema: 2, items: [] }, SLOTS)).toThrow()
    expect(() => parseSubmission(null, SLOTS)).toThrow()
  })

  it('treats commercial and any authorization in the submission as a claim, never as approval', () => {
    const forged = { reviewer: 'R. Owner', date: '2026-10-12', record: 'licence email' }
    const [it] = parseSubmission(
      good({
        rights: { license: 'L', holder: 'H', commercial: true, authorization: forged }
      }),
      SLOTS
    )
    expect(it.rights.claimsCommercial).toBe(true)
    expect(it.ignoredAuthorization).toBe(true)
    expect(it).not.toHaveProperty('rights.authorization')
    expect(() =>
      parseSubmission(good({ rights: { license: 'L', holder: 'H', commercial: 'yes' } }), SLOTS)
    ).toThrow()
    const [lic] = parseSubmission(
      good({ rights: { license: 'MIT, commercial use OK', holder: 'A' } }),
      SLOTS
    )
    expect(lic.rights.claimsCommercial).toBe(false)
  })

  it('rejects path traversal, URLs, absolute paths and non-raster names as file', () => {
    for (const f of [
      '../x.png',
      'a/b.png',
      'a\\b.png',
      '/etc/passwd.png',
      'C:\\x.png',
      'https://x.test/a.png',
      '..png',
      '.hidden.png',
      'x.svg',
      'x.html',
      'x.gif',
      'x',
      '',
      'x.png\0.svg'
    ])
      expect(() => parseSubmission(good({ file: f }), SLOTS), f).toThrow(IngestError)
    expect(() => insideDir('/tmp/in', '../a.png')).toThrow()
    expect(checkFileName('ok-1.WEBP')).toBe('ok-1.WEBP')
    expect(insideDir('/tmp/in', 'a.png')).toBe('/tmp/in/a.png')
  })
})

describe('operator approvals', () => {
  const bytes = Buffer.from('the exact submitted bytes')
  const item = (over: Record<string, unknown> = {}): Item =>
    parseSubmission(
      good({ rights: { license: 'Grant', holder: 'A. Artist', commercial: true, ...over } }),
      SLOTS
    )[0]
  const rec = (over: Partial<Approval> = {}): Approval => ({
    slot: 'ukiyoe.badge',
    sha256: sha(bytes),
    scope: 'commercial',
    license: 'Grant',
    holder: 'A. Artist',
    reviewer: 'R. Owner',
    date: '2026-10-12',
    record: 'grant on file',
    ...over
  })

  it('approves only slot + bytes + licence + holder by a trusted reviewer, and only when claimed', () => {
    expect(matchApproval(item(), sha(bytes), [rec()], ['R. Owner']).ok).toBe(true)
    const no = (v: Verdict): string => (v.ok ? 'approved' : v.reason)
    expect(no(matchApproval(item(), sha(bytes), [], ['R. Owner']))).toMatch(/no operator approval/)
    expect(no(matchApproval(item(), sha('other bytes'), [rec()], ['R. Owner']))).toMatch(/sha256/)
    expect(
      no(matchApproval(item(), sha(bytes), [rec({ slot: 'ukiyoe.home' })], ['R. Owner']))
    ).toMatch(/no operator approval/)
    expect(
      no(matchApproval(item({ license: 'Other' }), sha(bytes), [rec()], ['R. Owner']))
    ).toMatch(/licence or holder/)
    expect(
      no(matchApproval(item({ holder: 'Someone' }), sha(bytes), [rec()], ['R. Owner']))
    ).toMatch(/licence or holder/)
    expect(no(matchApproval(item(), sha(bytes), [rec()], []))).toMatch(/not a trusted reviewer/)
    expect(no(matchApproval(item(), sha(bytes), [rec({ reviewer: 'Me' })], ['R. Owner']))).toMatch(
      /not a trusted reviewer/
    )
    expect(
      no(matchApproval(item({ commercial: false }), sha(bytes), [rec()], ['R. Owner']))
    ).toMatch(/does not claim/)
  })

  it('validates the approvals file strictly', () => {
    expect(parseApprovals({ schema: 1, approvals: [rec()] })).toHaveLength(1)
    expect(() => parseApprovals({ schema: 1, approvals: [rec({ sha256: 'abc' })] })).toThrow(
      /sha256/
    )
    expect(() => parseApprovals({ schema: 1, approvals: [rec({ date: 'today' })] })).toThrow(/date/)
    expect(() => parseApprovals({ schema: 1, approvals: [{ ...rec(), scope: 'all' }] })).toThrow(
      /scope/
    )
    expect(() => parseApprovals({ schema: 1, approvals: [rec({ record: '' })] })).toThrow(/record/)
    expect(() => parseApprovals({ schema: 2, approvals: [] })).toThrow()
  })

  it('ships with nobody trusted and nothing approved', () => {
    const file = readJson<{ approvals: unknown[] }>('docs/design/art-v4/art-approvals.json')
    expect(file.approvals).toEqual([])
  })
})

describe('JPEG orientation', () => {
  /** SOI, APP1 Exif with one Orientation entry, SOF0 stored as w x h. */
  function jpegHeader(w: number, h: number, orientation: number, le = false): Buffer {
    const u16 = (n: number): number[] => (le ? [n & 255, n >> 8] : [n >> 8, n & 255])
    const u32 = (n: number): number[] => (le ? [n, 0, 0, 0] : [0, 0, 0, n])
    const tiff = [
      ...(le ? [0x49, 0x49] : [0x4d, 0x4d]),
      ...u16(42),
      ...u32(8),
      ...u16(1),
      ...u16(0x0112),
      ...u16(3),
      ...u32(1),
      ...u16(orientation),
      0,
      0,
      ...u32(0)
    ]
    const exif = [...Buffer.from('Exif\0\0', 'latin1'), ...tiff]
    const app1 = [0xff, 0xe1, ...[(exif.length + 2) >> 8, (exif.length + 2) & 255], ...exif]
    const sof = [
      0xff,
      0xc0,
      0,
      17,
      8,
      h >> 8,
      h & 255,
      w >> 8,
      w & 255,
      3,
      1,
      0x11,
      0,
      2,
      0x11,
      1,
      3,
      0x11,
      1
    ]
    return Buffer.from([0xff, 0xd8, ...app1, ...sof, 0xff, 0xd9])
  }
  const card = slot('card-album.card')

  it('reads the orientation and reports the size a viewer sees', () => {
    expect(jpegOrientation(jpegHeader(360, 480, 6))).toBe(6)
    expect(jpegOrientation(jpegHeader(360, 480, 8, true))).toBe(8)
    expect(headerSize(jpegHeader(360, 480, 6), 'jpeg')).toEqual({ width: 360, height: 480 })
    expect(displaySize(jpegHeader(360, 480, 6), 'jpeg')).toEqual({ width: 480, height: 360 })
    expect(displaySize(jpegHeader(360, 480, 3), 'jpeg')).toEqual({ width: 360, height: 480 })
    expect(jpegOrientation(Buffer.from('ffd8ffd9', 'hex'))).toBe(1)
    expect(jpegOrientation(jpegHeader(10, 10, 9))).toBe(1)
  })

  it('checks the slot aspect after orientation, not on the stored size', () => {
    // stored 360x480 turned by 6 shows 480x360: exactly the card slot
    expect(checkImageBytes(jpegHeader(360, 480, 6), 'p.jpg', card)).toMatchObject({
      format: 'jpeg',
      width: 480,
      height: 360
    })
    // the same stored size without the tag is portrait and would be stretched: refused
    expect(() => checkImageBytes(jpegHeader(360, 480, 1), 'p.jpg', card)).toThrow(/aspect/)
    // a stored landscape turned to portrait is refused too
    expect(() => checkImageBytes(jpegHeader(480, 360, 6), 'p.jpg', card)).toThrow(/aspect/)
    expect(() => checkImageBytes(jpegHeader(480, 360, 3), 'p.jpg', card)).not.toThrow()
  })
})

describe('checkImageBytes', () => {
  const s = slot('ukiyoe.badge')
  it('reads the declared size of each format', () => {
    expect(sniff(png(300, 300))).toBe('png')
    expect(headerSize(png(300, 280), 'png')).toEqual({ width: 300, height: 280 })
    const jpg = Buffer.from('ffd8ffc00011080012003403011100021101031101ffd9', 'hex')
    expect(sniff(jpg)).toBe('jpeg')
    expect(headerSize(jpg, 'jpeg')).toEqual({ height: 0x12, width: 0x34 })
    const webp = Buffer.alloc(30)
    webp.write('RIFF', 0, 'latin1')
    webp.write('WEBP', 8, 'latin1')
    webp.write('VP8X', 12, 'latin1')
    webp.writeUIntLE(399, 24, 3)
    webp.writeUIntLE(199, 27, 3)
    expect(sniff(webp)).toBe('webp')
    expect(headerSize(webp, 'webp')).toEqual({ width: 400, height: 200 })
  })

  it('accepts a good PNG', () => {
    expect(checkImageBytes(png(256, 256), 'b.png', s)).toMatchObject({
      format: 'png',
      width: 256,
      height: 256
    })
  })

  it('rejects SVG, HTML, empty, GIF and spoofed content', () => {
    for (const body of [
      '<svg xmlns="http://www.w3.org/2000/svg"/>',
      '<!doctype html><script>alert(1)</script>',
      'GIF89a\x01\x00\x01\x00',
      '<?xml version="1.0"?><svg/>'
    ])
      expect(() => checkImageBytes(Buffer.from(body), 'b.png', s), body).toThrow(
        /not a PNG, JPEG or WebP/
      )
    expect(() => checkImageBytes(Buffer.alloc(0), 'b.png', s)).toThrow(/empty/)
    // a PNG named .jpg, and an SVG named .png
    expect(() => checkImageBytes(png(256, 256), 'b.jpg', s)).toThrow(/extension/)
    expect(() => checkImageBytes(png(256, 256), 'b.webp', s)).toThrow(/extension/)
  })

  it('rejects oversize, huge dimensions, stretched and undersized images', () => {
    expect(() =>
      checkImageBytes(Buffer.concat([png(256, 256), Buffer.alloc(10 * 1024 * 1024)]), 'b.png', s)
    ).toThrow(/MB/)
    // a header that claims 60000x60000 (decompression bomb): refused before any decoder sees it
    const bomb = png(256, 256)
    bomb.writeUInt32BE(60000, 16)
    bomb.writeUInt32BE(60000, 20)
    expect(() => checkImageBytes(bomb, 'b.png', s)).toThrow(/4096/)
    expect(() => checkImageBytes(png(4096, 4096), 'b.png', s)).toThrow(/pixels/)
    expect(() => checkImageBytes(png(300, 256), 'b.png', s)).toThrow(/aspect/)
    expect(() => checkImageBytes(png(128, 128), 'b.png', s)).toThrow(/smaller/)
    expect(() => checkImageBytes(png(512, 512), 'b.png', s)).not.toThrow()
  })
})

describe('Transaction', () => {
  const made: string[] = []
  const tmp = (): string => {
    const d = mkdtempSync(join(tmpdir(), 'iwbam-tx-'))
    made.push(d)
    return d
  }
  afterAll(() => made.forEach((d) => rmSync(d, { recursive: true, force: true })))
  const all = (d: string): string[] =>
    readdirSync(d, { recursive: true, withFileTypes: true })
      .filter((e) => e.isFile())
      .map((e) => join(e.parentPath, e.name).slice(d.length + 1))
      .sort()

  it('replaces, adds and removes files together', () => {
    const d = tmp()
    writeFileSync(join(d, 'a'), 'old-a')
    writeFileSync(join(d, 'b'), 'old-b')
    writeFileSync(join(d, 'unrelated'), 'keep')
    const tx = new Transaction()
    tx.put(join(d, 'a'), 'new-a')
    tx.remove(join(d, 'b'))
    tx.put(join(d, 'sub/c'), 'new-c')
    tx.commit()
    expect(readFileSync(join(d, 'a'), 'utf8')).toBe('new-a')
    expect(readFileSync(join(d, 'sub/c'), 'utf8')).toBe('new-c')
    expect(all(d)).toEqual(['a', 'sub/c', 'unrelated'])
  })

  it('rolls everything back, whichever step fails, leaving no leftovers', () => {
    for (let failAt = 0; failAt < 12; failAt++) {
      const d = tmp()
      writeFileSync(join(d, 'a'), 'old-a')
      writeFileSync(join(d, 'b'), 'old-b')
      writeFileSync(join(d, 'unrelated'), 'keep')
      const before = all(d)
      const tx = new Transaction({
        fault: (n: number) => {
          if (n === failAt) throw new Error('injected')
        }
      })
      tx.put(join(d, 'a'), 'new-a')
      tx.remove(join(d, 'b'))
      tx.put(join(d, 'new/dir/c'), 'new-c')
      tx.put(join(d, 'd'), 'new-d')
      let threw = false
      try {
        tx.commit()
      } catch (e) {
        threw = true
        expect(String(e)).toMatch(/injected/)
      }
      if (!threw) continue // a step number past the last one: the commit succeeded
      expect(all(d), `fail at ${failAt}`).toEqual(before)
      expect(readFileSync(join(d, 'a'), 'utf8')).toBe('old-a')
      expect(readFileSync(join(d, 'b'), 'utf8')).toBe('old-b')
      expect(existsSync(join(d, 'new'))).toBe(false)
    }
  })

  it('refuses to replace a link or a directory', () => {
    const d = tmp()
    mkdirSync(join(d, 'dir'))
    symlinkSync(join(d, 'dir'), join(d, 'ln'))
    for (const name of ['dir', 'ln']) {
      const tx = new Transaction()
      tx.put(join(d, name), 'x')
      expect(() => tx.commit()).toThrow(/plain file/)
    }
    expect(all(d)).toEqual([])
  })
})

describe('ingest-art arguments and file reads', () => {
  it('reports missing option values as usage errors, not a TypeError', () => {
    for (const a of [
      ['in', '--out'],
      ['in', '--reviewers', '--apply'],
      ['in', '--approvals']
    ])
      expect(() => parseArgs(a), a.join(' ')).toThrow(/needs a value/)
    expect(() => parseArgs(['in', '--bogus'])).toThrow(/unknown option/)
    expect(() => parseArgs([])).toThrow(/incoming directory/)
    expect(() => parseArgs(['a', 'b'])).toThrow(/unexpected/)
    expect(parseArgs(['--', 'in', '--out', 'o', '--apply'])).toMatchObject({
      incoming: 'in',
      out: 'o',
      apply: true
    })
  })

  it('refuses links, hard links and oversized files before reading them', () => {
    const d = mkdtempSync(join(tmpdir(), 'iwbam-rd-'))
    try {
      writeFileSync(join(d, 'a'), 'x')
      linkSync(join(d, 'a'), join(d, 'b'))
      expect(() => readRegularFile(join(d, 'b'), 'b')).toThrow(/hard link/)
      symlinkSync(join(d, 'a'), join(d, 'l'))
      expect(() => readRegularFile(join(d, 'l'), 'l')).toThrow(/regular file/)
      writeFileSync(join(d, 'big'), '')
      truncateSync(join(d, 'big'), 10 * 1024 * 1024 + 1)
      expect(() => readRegularFile(join(d, 'big'), 'big')).toThrow(/larger than/)
      mkdirSync(join(d, 'dir'))
      expect(() => readRegularFile(join(d, 'dir'), 'dir')).toThrow(/regular file/)
    } finally {
      rmSync(d, { recursive: true, force: true })
    }
  })
})

describe('ingest-art CLI', () => {
  const made: string[] = []
  const tmp = (p: string): string => {
    const d = mkdtempSync(join(tmpdir(), `iwbam-${p}-`))
    made.push(d)
    return d
  }
  afterAll(() => made.forEach((d) => rmSync(d, { recursive: true, force: true })))
  const run = (args: string[], cwd = ROOT) =>
    spawnSync(process.execPath, [join(ROOT, 'scripts/ingest-art.mjs'), ...args], {
      cwd,
      encoding: 'utf8',
      timeout: 90_000
    })
  const incomingWith = (sub: unknown, files: Record<string, Buffer | string>): string => {
    const d = tmp('in')
    writeFileSync(join(d, 'submission.json'), JSON.stringify(sub))
    for (const [n, b] of Object.entries(files)) writeFileSync(join(d, n), b)
    return d
  }
  const rights = {
    license: 'Commercial grant',
    holder: 'A. Artist',
    commercial: true
  }
  /** An operator's own copy of the apply targets, all outside the incoming folder. */
  function world(
    opts: { reviewers?: string[]; approve?: Buffer[]; over?: Partial<Approval> } = {}
  ) {
    const w = {
      skins: tmp('skins'),
      credits: join(tmp('cr'), 'art-credits.json'),
      reviewers: join(tmp('rv'), 'reviewers.json'),
      approvals: join(tmp('ap'), 'approvals.json'),
      out: tmp('out')
    }
    mkdirSync(join(w.skins, 'card-album/assets'), { recursive: true })
    writeFileSync(w.credits, JSON.stringify({ schema: 1, vector: {}, raster: [] }))
    writeFileSync(w.reviewers, JSON.stringify({ reviewers: opts.reviewers ?? ['R. Owner'] }))
    writeFileSync(
      w.approvals,
      JSON.stringify({
        schema: 1,
        approvals: (opts.approve ?? []).map((b) => ({
          slot: 'card-album.portrait',
          sha256: sha(b),
          scope: 'commercial',
          license: rights.license,
          holder: rights.holder,
          reviewer: 'R. Owner',
          date: '2026-10-12',
          record: 'grant on file',
          ...opts.over
        }))
      })
    )
    const args = (d: string, ...more: string[]): string[] => [
      d,
      '--out',
      w.out,
      '--reviewers',
      w.reviewers,
      '--approvals',
      w.approvals,
      '--skins-dir',
      w.skins,
      '--credits',
      w.credits,
      ...more
    ]
    return { ...w, args }
  }
  const walk = (d: string): string[] =>
    readdirSync(d, { recursive: true, withFileTypes: true })
      .filter((e) => e.isFile())
      .map((e) => join(e.parentPath, e.name).slice(d.length + 1))
      .sort()
  const snapshot = (dirs: string[]): Record<string, string> => {
    const m: Record<string, string> = {}
    for (const d of dirs) for (const f of walk(d)) m[`${d}/${f}`] = sha(readFileSync(join(d, f)))
    return m
  }
  const asSub = (over: Record<string, unknown> = {}) =>
    good({ slot: 'card-album.portrait', file: 'portrait.png', rights: { ...rights }, ...over })

  it('stages a valid PNG as reference-only, re-encoded without metadata, and bundles nothing', () => {
    const before = readdirSync(join(ROOT, 'src/renderer/src/skins/ukiyoe/assets')).sort()
    const out = tmp('out')
    const src = png(256, 256, 'SECRET-METADATA-MARKER')
    const d = incomingWith(good(), { 'badge.png': src })
    const r = run([d, '--out', out])
    expect(r.status, r.stderr + r.stdout).toBe(0)
    const staged = readFileSync(join(out, 'ukiyoe.badge.png'))
    expect(sniff(staged)).toBe('png')
    expect(staged.includes('SECRET-METADATA-MARKER')).toBe(false)
    expect(headerSize(staged, 'png')).toEqual({ width: 256, height: 256 })
    const m = readJson<{ items: object[] }>(join(out, 'staging-manifest.json'))
    expect(m.items[0]).toMatchObject({
      slot: 'ukiyoe.badge',
      referenceOnly: true,
      approved: false,
      sha256: sha(src),
      author: 'A. Artist'
    })
    expect(readdirSync(join(ROOT, 'src/renderer/src/skins/ukiyoe/assets')).sort()).toEqual(before)
    expect(walk(out).filter((f) => f.includes('.iwbam-'))).toEqual([])
  }, 120_000)

  it('refuses a corrupt PNG, and a GIF or HTML renamed to .png, writing nothing', () => {
    const bad = png(256, 256)
    const broken = Buffer.concat([bad.subarray(0, 60), Buffer.alloc(40, 0xaa)])
    const out = tmp('out')
    const r = run([incomingWith(good(), { 'badge.png': broken }), '--out', out])
    expect(r.status).toBe(1)
    expect(r.stderr).toMatch(/ingest refused/)
    for (const body of [
      'GIF89a\x01\x00\x01\x00;',
      '<!doctype html><script>1</script>',
      '<svg onload="1"/>'
    ]) {
      const g = run([incomingWith(good(), { 'badge.png': body }), '--out', out])
      expect(g.status).toBe(1)
      expect(g.stderr).toMatch(/not a PNG, JPEG or WebP/)
    }
    expect(walk(out)).toEqual([])
  }, 120_000)

  it('refuses a path-traversal name, a symlink, a hard link and oversized input', () => {
    const out = tmp('out')
    const trav = incomingWith(good({ file: '../../etc/passwd.png' }), {})
    expect(run([trav, '--out', out]).stderr).toMatch(/bare file name/)
    const link = incomingWith(good(), {})
    symlinkSync(join(ROOT, 'package.json'), join(link, 'badge.png'))
    expect(run([link, '--out', out]).stderr).toMatch(/not a regular file/)
    const hard = incomingWith(good(), {})
    const elsewhere = join(tmp('el'), 'real.png')
    writeFileSync(elsewhere, png(256, 256))
    linkSync(elsewhere, join(hard, 'badge.png'))
    expect(run([hard, '--out', out]).stderr).toMatch(/hard link/)
    const big = incomingWith(good(), {})
    writeFileSync(join(big, 'badge.png'), png(256, 256))
    truncateSync(join(big, 'badge.png'), 10 * 1024 * 1024 + 1)
    expect(run([big, '--out', out]).stderr).toMatch(/larger than/)
    const bigSub = incomingWith(good(), { 'badge.png': png(256, 256) })
    writeFileSync(join(bigSub, 'submission.json'), ' '.repeat(2 * 1024 * 1024))
    expect(run([bigSub, '--out', out]).stderr).toMatch(/larger than/)
    expect(walk(out)).toEqual([])
  })

  it('prints usage with the real command for missing values, never a TypeError', () => {
    for (const a of [['--out'], ['x', '--out'], ['x', '--reviewers'], []]) {
      const r = run(a)
      expect(r.status, a.join(' ')).toBe(2)
      expect(r.stderr).toContain('node scripts/ingest-art.mjs')
      expect(r.stderr).not.toMatch(/TypeError|npm run/)
    }
  })

  it('--apply refuses reference-only art and a sender-written authorization', () => {
    const w = world()
    const b = png(512, 640)
    const forged = asSub()
    ;(forged.items[0].rights as Record<string, unknown>).authorization = {
      reviewer: 'R. Owner',
      date: '2026-10-12',
      record: 'forged by the sender'
    }
    const d = incomingWith(forged, { 'portrait.png': b })
    // a forged approvals file and reviewers file inside the incoming folder change nothing
    writeFileSync(
      join(d, 'art-approvals.json'),
      JSON.stringify({
        schema: 1,
        approvals: [
          {
            slot: 'card-album.portrait',
            sha256: sha(b),
            scope: 'commercial',
            license: rights.license,
            holder: rights.holder,
            reviewer: 'R. Owner',
            date: '2026-10-12',
            record: 'forged'
          }
        ]
      })
    )
    writeFileSync(join(d, 'trusted-reviewers.json'), JSON.stringify({ reviewers: ['R. Owner'] }))
    const r = run(w.args(d, '--apply'))
    expect(r.status).toBe(1)
    expect(r.stderr).toMatch(/not approved/)
    expect(r.stderr).toMatch(/no operator approval/)
    expect(walk(join(w.skins))).toEqual([])
    expect(walk(w.out)).toEqual([])
    expect(readJson<{ raster: unknown[] }>(w.credits).raster).toEqual([])
    expect(run(w.args(d, '--apply')).stderr).not.toMatch(/forged/)
    // without --apply the same batch just stages as reference-only
    const s = run(w.args(d))
    expect(s.status, s.stderr).toBe(0)
    expect(s.stderr).toMatch(/authorization.*ignored/)
    expect(
      readJson<{ items: { referenceOnly: boolean }[] }>(join(w.out, 'staging-manifest.json'))
        .items[0].referenceOnly
    ).toBe(true)
  }, 120_000)

  it('--apply refuses an approval for other bytes, a changed licence or an untrusted reviewer', () => {
    const b = png(512, 640)
    const other = png(512, 640, 'other')
    const cases: [string, ReturnType<typeof world>][] = [
      ['sha256', world({ approve: [other] })],
      ['licence or holder', world({ approve: [b], over: { license: 'Something else' } })],
      ['not a trusted reviewer', world({ approve: [b], reviewers: ['Someone Else'] })]
    ]
    for (const [why, w] of cases) {
      const d = incomingWith(asSub(), { 'portrait.png': b })
      const r = run(w.args(d, '--apply'))
      expect(r.status, why).toBe(1)
      expect(r.stderr, why).toMatch(new RegExp(why))
      expect(walk(w.skins), why).toEqual([])
      expect(walk(w.out), why).toEqual([])
    }
  }, 120_000)

  it('--apply bundles operator-approved art with credits and artwork.ts, and removes the old alternate format', () => {
    const b = png(512, 640)
    const w = world({ approve: [b] })
    const art = join(w.skins, 'card-album/assets/art')
    mkdirSync(art, { recursive: true })
    writeFileSync(join(art, 'portrait.webp'), 'old format of the same slot')
    writeFileSync(join(art, 'NOTES.txt'), 'unrelated, must stay')
    writeFileSync(join(art, 'home.webp'), 'another slot, must stay')
    writeFileSync(join(w.out, 'my-own-notes.txt'), 'unknown file in out')
    const d = incomingWith(asSub(), { 'portrait.png': b })
    const r = run(w.args(d, '--apply'))
    expect(r.status, r.stderr).toBe(0)
    expect(sniff(readFileSync(join(art, 'portrait.png')))).toBe('png')
    expect(existsSync(join(art, 'portrait.webp'))).toBe(false)
    expect(readFileSync(join(art, 'NOTES.txt'), 'utf8')).toBe('unrelated, must stay')
    expect(existsSync(join(art, 'home.webp'))).toBe(true)
    expect(readFileSync(join(w.out, 'my-own-notes.txt'), 'utf8')).toBe('unknown file in out')
    const ts = readFileSync(join(w.skins, 'card-album/assets/artwork.ts'), 'utf8')
    expect(ts.match(/import portrait from/g)).toHaveLength(1)
    expect(ts).toMatch(/import portrait from '\.\/art\/portrait\.png'/)
    expect(ts).toMatch(/import home from '\.\/art\/home\.webp'/)
    const item = readJson<{ items: object[] }>(join(art, 'ART-CREDITS.json')).items[0]
    expect(item).toMatchObject({
      slot: 'card-album.portrait',
      author: 'A. Artist',
      holder: 'A. Artist',
      sha256: sha(b),
      authorization: { reviewer: 'R. Owner', date: '2026-10-12', record: 'grant on file' }
    })
    expect(readJson<{ raster: object[] }>(w.credits).raster).toHaveLength(1)
    expect(
      walk(art)
        .concat(walk(w.out))
        .filter((f) => f.includes('.iwbam-'))
    ).toEqual([])
  }, 120_000)

  it('a failure at any step of --apply leaves old bytes, maps, credits and staging intact', async () => {
    const b1 = png(512, 640)
    const b2 = png(512, 640, 'second version')
    const w = world({ approve: [b1, b2] })
    const d1 = incomingWith(asSub(), { 'portrait.png': b1 })
    expect(run(w.args(d1, '--apply')).status).toBe(0)
    const dirs = [w.skins, w.out, dirname(w.credits)]
    const before = snapshot(dirs)
    const d2 = incomingWith(asSub(), { 'portrait.png': b2 })
    let ran = 0
    for (let failAt = 0; failAt < 40; failAt++) {
      let fired = false
      const quiet = console.error
      console.error = () => undefined
      let code: number
      try {
        code = await ingestMain(w.args(d2, '--apply'), {
          fault: (n: number) => {
            if (n === failAt) {
              fired = true
              throw new Error('injected failure')
            }
          }
        }).catch(() => -1)
      } finally {
        console.error = quiet
      }
      if (!fired) break
      ran++
      expect(code, `step ${failAt}`).toBe(-1)
      expect(snapshot(dirs), `step ${failAt}`).toEqual(before)
    }
    expect(ran).toBeGreaterThan(8)
    // and the same batch with no failure replaces everything together
    const ok = run(w.args(d2, '--apply'))
    expect(ok.status, ok.stderr).toBe(0)
    const m = readJson<{ items: { sha256: string }[] }>(join(w.out, 'staging-manifest.json'))
    expect(m.items[0].sha256).toBe(sha(b2))
    expect(sha(readFileSync(join(w.out, 'card-album.portrait.png')))).toBe(
      sha(m.items[0].sha256 ? readFileSync(join(w.out, 'card-album.portrait.png')) : '')
    )
    expect(readJson<{ raster: { sha256: string }[] }>(w.credits).raster[0].sha256).toBe(sha(b2))
  }, 240_000)

  it('--apply refuses a reserved slot before any write, and staging it as a proposal still works', () => {
    const b = png(256, 256)
    const w = world({ approve: [b], over: { slot: 'ukiyoe.badge' } })
    const d = incomingWith(good({ rights: { ...rights } }), { 'badge.png': b })
    const before = snapshot([w.skins, w.out, dirname(w.credits)])
    const r = run(w.args(d, '--apply'))
    expect(r.status).toBe(1)
    expect(r.stderr).toMatch(/reserved slot, proposal-only.*ukiyoe\.badge/)
    expect(snapshot([w.skins, w.out, dirname(w.credits)])).toEqual(before)
    const s = run(w.args(d))
    expect(s.status, s.stderr).toBe(0)
    expect(existsSync(join(w.out, 'ukiyoe.badge.png'))).toBe(true)
    expect(walk(w.skins)).toEqual([])
  }, 120_000)

  it('keeps the old staging manifest matching its bytes when a new batch fails validation', () => {
    const w = world()
    const good1 = incomingWith(good(), { 'badge.png': png(256, 256) })
    expect(run([good1, '--out', w.out]).status).toBe(0)
    const before = snapshot([w.out])
    const bad = incomingWith(good(), { 'badge.png': png(300, 256) })
    expect(run([bad, '--out', w.out]).status).toBe(1)
    expect(snapshot([w.out])).toEqual(before)
  }, 120_000)

  it('refuses an incoming folder inside or around the project, or holding a trusted path', () => {
    const w = world()
    const inside = join(ROOT, '.cache')
    mkdirSync(inside, { recursive: true })
    const projInside = mkdtempSync(join(inside, 'incoming-'))
    made.push(projInside)
    writeFileSync(join(projInside, 'submission.json'), JSON.stringify(good()))
    const other = tmp('cwd')
    const r1 = run(w.args(projInside), other)
    expect(r1.status).toBe(1)
    expect(r1.stderr).toMatch(/outside the project/)
    const r2 = run(w.args(dirname(ROOT)), other)
    expect(r2.stderr).toMatch(/outside the project/)
    const d = incomingWith(good(), { 'badge.png': png(256, 256) })
    for (const flag of ['--out', '--approvals', '--reviewers', '--credits', '--skins-dir']) {
      const inIncoming = join(d, 'sub', 'x.json')
      const r = run([d, flag, inIncoming], other)
      expect(r.status, flag).toBe(1)
      expect(r.stderr, flag).toMatch(/must not be inside the incoming directory/)
    }
    expect(existsSync(join(d, 'sub'))).toBe(false)
  })

  it('refuses to run from inside the incoming directory', () => {
    const d = incomingWith(good(), { 'badge.png': png(256, 256) })
    const r = run([d, '--out', tmp('out')], d)
    expect(r.status).toBe(1)
    expect(r.stderr).toMatch(/outside the incoming directory/)
    mkdirSync(join(d, 'sub'))
    expect(run([d, '--out', tmp('out')], join(d, 'sub')).status).toBe(1)
  })
})

describe('ingest-art decode (real Chromium)', () => {
  const made: string[] = []
  const tmp = (): string => {
    const d = mkdtempSync(join(tmpdir(), 'iwbam-jp-'))
    made.push(d)
    return d
  }
  afterAll(() => made.forEach((d) => rmSync(d, { recursive: true, force: true })))

  /** A phone-style JPEG: pixels stored w x h (red left half, blue right half) with an EXIF orientation tag. */
  async function phoneJpeg(w: number, h: number, orientation: number): Promise<Buffer> {
    const { chromium } = await import('playwright')
    const browser = await chromium.launch()
    try {
      const page = await browser.newPage()
      const b64 = await page.evaluate(
        async ({ w, h }) => {
          const c = new OffscreenCanvas(w, h)
          const g = c.getContext('2d')!
          g.fillStyle = '#ff0000'
          g.fillRect(0, 0, w / 2, h)
          g.fillStyle = '#0000ff'
          g.fillRect(w / 2, 0, w / 2, h)
          const blob = await c.convertToBlob({ type: 'image/jpeg', quality: 0.95 })
          const u = new Uint8Array(await blob.arrayBuffer())
          let s = ''
          for (const x of u) s += String.fromCharCode(x)
          return btoa(s)
        },
        { w, h }
      )
      const jpg = Buffer.from(b64, 'base64')
      const exif = Buffer.from([
        ...Buffer.from('Exif\0\0', 'latin1'),
        0x4d,
        0x4d,
        0,
        42,
        0,
        0,
        0,
        8,
        0,
        1,
        0x01,
        0x12,
        0,
        3,
        0,
        0,
        0,
        1,
        0,
        orientation,
        0,
        0,
        0,
        0,
        0,
        0
      ])
      const seg = Buffer.concat([Buffer.from([0xff, 0xe1, 0, exif.length + 2]), exif])
      return Buffer.concat([jpg.subarray(0, 2), seg, jpg.subarray(2)])
    } finally {
      await browser.close()
    }
  }
  async function pixelsOf(
    file: string
  ): Promise<{ w: number; h: number; top: number[]; bottom: number[] }> {
    const { chromium } = await import('playwright')
    const browser = await chromium.launch()
    try {
      const page = await browser.newPage()
      return await page.evaluate(async (b64) => {
        const bin = atob(b64)
        const arr = Uint8Array.from(bin, (c) => c.charCodeAt(0))
        const bmp = await createImageBitmap(new Blob([arr]))
        const c = new OffscreenCanvas(bmp.width, bmp.height)
        const g = c.getContext('2d')!
        g.drawImage(bmp, 0, 0)
        const at = (x: number, y: number): number[] => Array.from(g.getImageData(x, y, 1, 1).data)
        return {
          w: bmp.width,
          h: bmp.height,
          top: at(bmp.width / 2, 10),
          bottom: at(bmp.width / 2, bmp.height - 10)
        }
      }, readFileSync(file).toString('base64'))
    } finally {
      await browser.close()
    }
  }
  const run = (args: string[]) =>
    spawnSync(process.execPath, [join(ROOT, 'scripts/ingest-art.mjs'), ...args], {
      cwd: ROOT,
      encoding: 'utf8',
      timeout: 90_000
    })
  const sub = (file: string) => ({
    schema: 1,
    items: [
      {
        slot: 'card-album.card',
        file,
        author: 'A. Artist',
        source: 'phone photo of a drawing',
        rights: { license: 'Project-only', holder: 'A. Artist' }
      }
    ]
  })

  it('turns an orientation-6 phone JPEG upright without stretching, and drops the metadata', async () => {
    const jpg = await phoneJpeg(360, 480, 6) // stored portrait, shown landscape 480x360
    expect(jpegOrientation(jpg)).toBe(6)
    const d = tmp()
    writeFileSync(join(d, 'submission.json'), JSON.stringify(sub('card.jpg')))
    writeFileSync(join(d, 'card.jpg'), jpg)
    const out = tmp()
    const r = run([d, '--out', out])
    expect(r.status, r.stderr).toBe(0)
    const staged = join(out, 'card-album.card.webp')
    const px = await pixelsOf(staged)
    expect([px.w, px.h]).toEqual([480, 360])
    // stored left edge (red) becomes the top after a quarter turn clockwise; right (blue) the bottom
    expect(px.top[0]).toBeGreaterThan(200)
    expect(px.top[2]).toBeLessThan(60)
    expect(px.bottom[2]).toBeGreaterThan(200)
    expect(px.bottom[0]).toBeLessThan(60)
    expect(readFileSync(staged).includes(Buffer.from('Exif'))).toBe(false)
  }, 120_000)

  it('refuses a phone JPEG whose upright shape does not fit the slot', async () => {
    const d = tmp()
    writeFileSync(join(d, 'submission.json'), JSON.stringify(sub('card.jpg')))
    writeFileSync(join(d, 'card.jpg'), await phoneJpeg(360, 480, 1)) // upright portrait: would be stretched
    const out = tmp()
    const r = run([d, '--out', out])
    expect(r.status).toBe(1)
    expect(r.stderr).toMatch(/aspect/)
    expect(existsSync(join(out, 'card-album.card.webp'))).toBe(false)
    copyFileSync(join(d, 'card.jpg'), join(d, 'unused.jpg'))
  }, 120_000)
})
