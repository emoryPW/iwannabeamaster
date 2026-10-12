/* eslint-disable @typescript-eslint/no-explicit-any, @typescript-eslint/no-unsafe-assignment, @typescript-eslint/no-unsafe-member-access, @typescript-eslint/no-unsafe-argument, @typescript-eslint/no-unsafe-call, @typescript-eslint/no-unsafe-return */
// Art studio regressions found in review: text rules, JPEG orientation, file size, reference limits, plain-language errors.
import { randomBytes } from 'node:crypto'
import { createRequire } from 'node:module'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'
import { deflateSync } from 'node:zlib'
import { describe, expect, it } from 'vitest'

const core = createRequire(import.meta.url)(
  join(import.meta.dirname, '../../docs/design/art-v4/studio/studio-core.cjs')
)
const build = (await import(
  pathToFileURL(join(import.meta.dirname, '../../scripts/build-art-studio.mjs')).href
)) as { loadDataset(): any }
const reg = build.loadDataset()
const HOME = reg.shots.find((s: any) => s.id === 'ukiyoe-home')

const crcTable = Array.from({ length: 256 }, (_, n) => {
  let c = n
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1
  return c >>> 0
})
const crc32 = (b: Buffer): number => {
  let c = 0xffffffff
  for (const x of b) c = crcTable[(c ^ x) & 0xff] ^ (c >>> 8)
  return (c ^ 0xffffffff) >>> 0
}
const chunk = (type: string, body: Buffer): Buffer => {
  const len = Buffer.alloc(4)
  len.writeUInt32BE(body.length)
  const crc = Buffer.alloc(4)
  crc.writeUInt32BE(crc32(Buffer.concat([Buffer.from(type), body])))
  return Buffer.concat([len, Buffer.from(type), body, crc])
}
/** A PNG of random (incompressible) pixels, stored without compression so its size is predictable. */
function noisePng(w: number, h: number): Buffer {
  const ihdr = Buffer.alloc(13)
  ihdr.writeUInt32BE(w, 0)
  ihdr.writeUInt32BE(h, 4)
  ihdr[8] = 8
  ihdr[9] = 2
  const rows = Buffer.concat(
    Array.from({ length: h }, () => Buffer.concat([Buffer.from([0]), randomBytes(w * 3)]))
  )
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk('IHDR', ihdr),
    chunk('IDAT', deflateSync(rows, { level: 0 })),
    chunk('IEND', Buffer.alloc(0))
  ])
}
function jpeg(w: number, h: number, orientation: number | null, little = false): Buffer {
  const u16 = (n: number): Buffer => {
    const b = Buffer.alloc(2)
    if (little) b.writeUInt16LE(n)
    else b.writeUInt16BE(n)
    return b
  }
  const u32 = (n: number): Buffer => {
    const b = Buffer.alloc(4)
    if (little) b.writeUInt32LE(n)
    else b.writeUInt32BE(n)
    return b
  }
  const parts = [Buffer.from([0xff, 0xd8])]
  if (orientation !== null) {
    const tiff = Buffer.concat([
      Buffer.from(little ? 'II' : 'MM'),
      u16(42),
      u32(8),
      u16(1),
      u16(0x0112),
      u16(3),
      u32(1),
      u16(orientation),
      u16(0),
      u32(0)
    ])
    const payload = Buffer.concat([Buffer.from('Exif\0\0', 'latin1'), tiff])
    const len = Buffer.alloc(2)
    len.writeUInt16BE(payload.length + 2)
    parts.push(Buffer.from([0xff, 0xe1]), len, payload)
  }
  const sof = Buffer.alloc(17)
  sof[0] = 8
  sof.writeUInt16BE(h, 1)
  sof.writeUInt16BE(w, 3)
  sof[5] = 3
  const sofLen = Buffer.alloc(2)
  sofLen.writeUInt16BE(sof.length + 2)
  parts.push(Buffer.from([0xff, 0xc0]), sofLen, sof, Buffer.alloc(24))
  return Buffer.concat(parts)
}
const refOf = (png: Buffer, name: string): any => {
  const info = core.sniffImage(png)
  return {
    name,
    type: 'image/png',
    width: info.width,
    height: info.height,
    bytes: png.length,
    hash: core.hashBytes(png),
    data: core.bytesToBase64(png)
  }
}
const base = (over: Record<string, unknown> = {}): any => ({
  format: 'iwbam-art-studio-feedback',
  version: 1,
  datasetId: reg.datasetId,
  createdAt: '2026-10-12T01:02:03.000Z',
  author: { name: 'Lin', license: 'CC0-1.0' },
  shots: [],
  ...over
})
const state = (over: Record<string, unknown> = {}): any => ({
  author: 'Lin',
  license: 'CC0-1.0',
  message: '',
  refs: [],
  palettes: {},
  shots: {},
  ...over
})
const roundTrip = (fb: any): any => core.parseFeedbackFile('x.json', 100, JSON.stringify(fb), reg)

describe('typed text', () => {
  it('keeps emoji joiners and strips hidden characters, the same rule on input, export and import', () => {
    const family = '👨\u200d👩\u200d👧 ❤️\u200d🔥'
    expect(core.cleanText(family)).toBe(family)
    expect(core.cleanText('a\u200bb\ufeffc\u202ed')).toBe('abcd')
    expect(core.cleanText('x\u200dy')).toBe('xy')
    expect(core.cleanText('\u200d😀')).toBe('😀')
    expect(core.cleanText('😀\u200d\u200d😀')).toBe('😀😀')
    expect(core.cleanText('l1\nl2')).toBe('l1\nl2')
    expect(core.cleanText('l1\nl2', true)).toBe('l1l2')
    const fb = core.buildFeedback(
      state({
        message: family,
        shots: {
          [HOME.id]: { strokes: [], notes: [{ x: 1, y: 2, text: `${family}\u200b` }], frames: [] }
        }
      }),
      reg
    )
    expect(fb.shots[0].notes[0].text).toBe(family)
    const res = roundTrip(fb)
    expect(res.errors).toEqual([])
    expect(res.value.message).toBe(family)
    // A file that carries what the page never writes is still refused.
    const bad = structuredClone(fb)
    bad.message = 'a\u200bb'
    expect(roundTrip(bad).ok).toBe(false)
    bad.message = 'a\u200db'
    expect(roundTrip(bad).ok).toBe(false)
    bad.message = '😀\u200d'
    expect(roundTrip(bad).ok).toBe(false)
  })

  it('keeps tag-like text strokes and frame labels as plain text instead of blocking export', () => {
    const fb = core.buildFeedback(
      state({
        shots: {
          [HOME.id]: {
            strokes: [
              { tool: 'text', color: '#ff0000', size: 6, text: '<Start>', points: [[10, 10]] },
              {
                tool: 'text',
                color: '#ff0000',
                size: 6,
                text: 'java\u200bscript:x',
                points: [[10, 20]]
              }
            ],
            notes: [],
            frames: [{ x: 1, y: 1, w: 50, h: 50, label: '<img src=x onerror=1>' }]
          }
        }
      }),
      reg
    )
    const [a, b] = fb.shots[0].strokes
    expect(a.text).toBe('＜Start＞')
    expect(b.text).toBe('javascript：x')
    expect(fb.shots[0].frames[0].label).toBe('＜img src=x onerror=1＞')
    expect(roundTrip(fb).errors).toEqual([])
    // The validator still refuses raw markup arriving in a file.
    const raw = structuredClone(fb)
    raw.shots[0].frames[0].label = '<img>'
    expect(roundTrip(raw).ok).toBe(false)
  })
})

describe('JPEG orientation', () => {
  it('reads the EXIF orientation in both byte orders and ignores anything malformed', () => {
    expect(core.sniffImage(jpeg(300, 200, 6))).toMatchObject({
      type: 'image/jpeg',
      width: 300,
      height: 200,
      orientation: 6
    })
    expect(core.sniffImage(jpeg(300, 200, 8, true))).toMatchObject({ orientation: 8 })
    expect(core.sniffImage(jpeg(300, 200, null))).toMatchObject({
      width: 300,
      height: 200,
      orientation: 1
    })
    expect(core.sniffImage(jpeg(300, 200, 9))).toMatchObject({ orientation: 1 })
    const cut = jpeg(300, 200, 6)
    expect(core.sniffImage(cut.subarray(0, 44))).toBeNull()
  })
  it('accepts a swapped decoded size only for the sideways orientations of a JPEG', () => {
    const sideways = core.sniffImage(jpeg(300, 200, 6))
    expect(core.sameDecodedSize(sideways, 300, 200)).toBe(true)
    expect(core.sameDecodedSize(sideways, 200, 300)).toBe(true)
    expect(core.sameDecodedSize(sideways, 250, 300)).toBe(false)
    const upright = core.sniffImage(jpeg(300, 200, 3))
    expect(core.sameDecodedSize(upright, 300, 200)).toBe(true)
    expect(core.sameDecodedSize(upright, 200, 300)).toBe(false)
    const png = core.sniffImage(noisePng(30, 20))
    expect(core.sameDecodedSize(png, 20, 30)).toBe(false)
  })
})

describe('feedback size and reference limits', () => {
  const NOTE = '汉'.repeat(500)
  const heavy = (kind: 'notes' | 'texts'): any => {
    const shots: Record<string, any> = {}
    for (const s of reg.shots) {
      shots[s.id] = {
        strokes: Array.from({ length: 1500 }, (_, i) =>
          kind === 'texts' || i < 0
            ? { tool: 'text', color: '#e8341c', size: 6, text: '汉'.repeat(80), points: [[1, 1]] }
            : {
                tool: 'pen',
                color: '#e8341c',
                size: 6,
                points: [
                  [1.5, 2.5],
                  [3.5, 4.5],
                  [5.5, 6.5],
                  [7.5, 8.5],
                  [9.5, 10.5]
                ]
              }
        ),
        notes: Array.from({ length: 100 }, (_, i) => ({ x: 1 + i, y: 2, text: NOTE })),
        frames: Array.from({ length: 40 }, (_, i) => ({
          x: i,
          y: i,
          w: 5,
          h: 5,
          label: '汉'.repeat(40)
        }))
      }
    }
    return shots
  }
  const w = 800
  const h = Math.floor((core.LIMITS.refEncodedBytes - 4000) / (1 + w * 3))
  const refs = Array.from({ length: core.LIMITS.refs }, (_, i) =>
    refOf(noisePng(w, h), `ref${i}.png`)
  )

  it('six largest references with every note and stroke the page allows still import', () => {
    expect(refs[0].bytes).toBeLessThanOrEqual(core.LIMITS.refEncodedBytes)
    expect(refs[0].bytes).toBeGreaterThan(core.LIMITS.refEncodedBytes - 8000)
    const fb = core.buildFeedback(
      state({ message: '汉'.repeat(1000), refs, shots: heavy('notes') }),
      reg
    )
    const text = JSON.stringify(fb)
    const bytes = core.utf8Length(text)
    expect(bytes).toBeGreaterThan(18 * 1024 * 1024)
    expect(bytes).toBeLessThanOrEqual(core.LIMITS.jsonBytes)
    const res = core.parseFeedbackFile('iwbam-art_x_feedback_20261012.json', bytes, text, reg)
    expect(res.errors).toEqual([])
    expect(res.value.references).toHaveLength(6)
    expect(res.value.shots[0].notes[99].text).toBe(NOTE)
  }, 60_000)

  it('counts bytes, not characters, and refuses what the page could not read back', () => {
    const fb = core.buildFeedback(
      state({ message: '汉'.repeat(1000), refs, shots: heavy('texts') }),
      reg
    )
    const text = JSON.stringify(fb)
    const bytes = core.utf8Length(text)
    expect(bytes).toBeGreaterThan(core.LIMITS.jsonBytes)
    // Every individual limit holds, so the schema check alone would let this through ...
    expect(core.validateFeedback(JSON.parse(text), reg).errors).toEqual([])
    // ... which is why the import (and the export self-check built on it) also measures the exact size.
    const res = core.parseFeedbackFile('x.json', bytes, text, reg)
    expect(res.ok).toBe(false)
    expect(res.errors.join()).toMatch(/larger than 24 MB/)
    expect(core.utf8Length('汉😀a')).toBe(3 + 4 + 1)
  }, 60_000)

  it('refuses stored references over the display size or pixel cap before any decode', () => {
    const ok = refOf(noisePng(64, 48), 'ok.png')
    expect(roundTrip(base({ references: [ok] })).errors).toEqual([])
    const wide = refOf(noisePng(1700, 8), 'wide.png')
    const r1 = roundTrip(base({ references: [wide] }))
    expect(r1.ok).toBe(false)
    expect(r1.errors.join()).toMatch(/longer than 1600/)
    // Declared small but the data says huge: the size read from the data is held to the same limits.
    const huge = refOf(noisePng(4096, 4), 'huge.png')
    const spoof = { ...huge, width: 64, height: 48 }
    const r2 = roundTrip(base({ references: [spoof] }))
    expect(r2.ok).toBe(false)
    const big = Buffer.from(noisePng(64, 48))
    big.writeUInt32BE(4096, 16)
    big.writeUInt32BE(4096, 20)
    const bigRef = {
      ...ok,
      width: 4096,
      height: 4096,
      data: core.bytesToBase64(big),
      hash: core.hashBytes(big)
    }
    const r3 = roundTrip(base({ references: [bigRef] }))
    expect(r3.ok).toBe(false)
    expect(r3.errors.join()).toMatch(/longer than 1600|12 million/)
  })
})

describe('plain-language problems', () => {
  it('names the page, the note and what to do, and keeps the technical text', () => {
    const fb = core.buildFeedback(
      state({
        shots: {
          [HOME.id]: {
            strokes: [],
            notes: [
              { x: 1, y: 2, text: 'fine' },
              { x: 5, y: 6, text: 'x' }
            ],
            frames: []
          }
        },
        message: 'hi'
      }),
      reg
    )
    fb.shots[0].notes[1].text = 'a\u200bb'
    fb.shots[0].notes[1].x = 99999
    fb.evil = 1
    fb.shots.push({ id: 'nope', imageHash: 'x', width: 1, height: 1, strokes: [], notes: [] })
    const res = core.parseFeedbackFile('x.json', 100, JSON.stringify(fb), reg)
    const text = core.explainErrors(res.errors, reg, res.context)
    expect(text.join('\n')).toContain(
      '第 1 项批注(浮世绘 首页)的第 2 条备注的文字:含有看不见的控制字符'
    )
    expect(text.join('\n')).toContain('第 2 条备注的横向位置:数值超出范围,应在 0 到 1280 之间')
    expect(text.join('\n')).toContain('多出一个不认识的项目“evil”')
    expect(text.join('\n')).toContain('文件里有这个批注台不认识的截图')
    expect(text.join('\n')).toContain(
      '技术信息:shots[0].notes[1].text: contains control characters'
    )
    expect(core.explainErrors(['file is not valid JSON'], reg)[0]).toMatch(
      /^这不是有效的 JSON 文件/
    )
    expect(core.explainErrors(['file larger than 24 MB'], reg)[0]).toMatch(/^文件超过 24 MB/)
    expect(core.explainErrors(['something new'], reg)[0]).toMatch(
      /^文件里有一处格式不对.*something new/
    )
    expect(core.explainErrors(['... and 4 more problems'], reg)[0]).toMatch(/另外还有 4 处/)
    expect(core.fileNameProblem('file name has forbidden characters')).toBe(
      '文件名里有不能用的字符'
    )
  })
})
