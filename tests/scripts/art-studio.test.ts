/* eslint-disable @typescript-eslint/no-explicit-any, @typescript-eslint/no-unsafe-assignment, @typescript-eslint/no-unsafe-member-access, @typescript-eslint/no-unsafe-argument, @typescript-eslint/no-unsafe-call */
// Art studio core helpers and the build script: coordinates, validation, export/import invariants.
import { createRequire } from 'node:module'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'
import { describe, expect, it } from 'vitest'

interface Core {
  LIMITS: Record<string, number>
  toImagePoint(x: number, y: number, r: unknown, w: number, h: number): { x: number; y: number }
  toPercent(x: number, y: number, w: number, h: number): { left: number; top: number }
  toClientPoint(x: number, y: number, r: unknown, w: number, h: number): { x: number; y: number }
  fitContain(
    a: number,
    b: number,
    c: number,
    d: number
  ): { x: number; y: number; w: number; h: number }
  addPoint(p: number[][], pt: number[], min: number, max: number): boolean
  hostileFileName(n: string): string
  exportName(a: string, s: string, k: string, d: Date): string
  sniffImage(b: Uint8Array): { type: string; width: number; height: number } | null
  checkImage(i: unknown, bytes: number, name: string): string
  contrastRatio(a: string, b: string): number
  createHistory(n: number): {
    push(s: unknown): void
    undo(c: unknown): unknown
    redo(c: unknown): unknown
    canUndo(): boolean
    canRedo(): boolean
  }
  hitFrame(f: Array<{ x: number; y: number; w: number; h: number }>, x: number, y: number): number
  hashBytes(b: Uint8Array): string
  bytesToBase64(b: Uint8Array): string
  validateFeedback(raw: unknown, reg: unknown): { ok: boolean; errors: string[]; value: any }
  parseFeedbackFile(
    n: string,
    s: number,
    t: string,
    reg: unknown
  ): { ok: boolean; errors: string[]; value: any }
  buildFeedback(state: unknown, reg: unknown, now?: Date): any
}
const core = createRequire(import.meta.url)(
  join(import.meta.dirname, '../../docs/design/art-v4/studio/studio-core.cjs')
) as Core
const build = (await import(
  pathToFileURL(join(import.meta.dirname, '../../scripts/build-art-studio.mjs')).href
)) as {
  validateManifest(m: unknown): string[]
  loadDataset(): {
    datasetId: string
    shots: Array<{ id: string; hash: string; width: number; height: number; blank?: boolean }>
  }
  jsonForScript(v: unknown): string
  readPngSize(b: Buffer): { width: number; height: number }
}

const reg = {
  datasetId: 'd1',
  paletteKeys: [
    { key: 'paper', label: 'p' },
    { key: 'ink', label: 'i' }
  ],
  skins: [
    { id: 'pixel', keep: true },
    { id: 'ukiyoe', keep: false },
    { id: 'assets', keep: false, noPalette: true }
  ],
  shots: [
    { id: 'a', skin: 'ukiyoe', width: 1280, height: 800, hash: 'h1' },
    { id: 'b', skin: 'assets', width: 256, height: 256, hash: 'h2' }
  ]
}
const stroke = {
  tool: 'pen',
  color: '#ff0000',
  size: 4,
  points: [
    [1, 2],
    [3, 4]
  ]
}
const file = (over: Record<string, unknown> = {}): any => ({
  format: 'iwbam-art-studio-feedback',
  version: 1,
  datasetId: 'd1',
  createdAt: '2026-10-12T01:02:03.000Z',
  author: { name: 'Lin', license: 'CC0-1.0' },
  shots: [
    {
      id: 'a',
      imageHash: 'h1',
      width: 1280,
      height: 800,
      strokes: [structuredClone(stroke)],
      notes: [{ n: 1, x: 5, y: 6, text: 'hi' }]
    }
  ],
  ...over
})

describe('coordinates', () => {
  const rect = (w: number, h: number) => ({ left: 10, top: 20, width: w, height: h })
  it('maps the same image pixel at every display width', () => {
    for (const w of [346, 640, 1280, 2000]) {
      const r = rect(w, (w * 800) / 1280)
      const back = core.toClientPoint(320, 200, r, 1280, 800)
      expect(core.toImagePoint(back.x, back.y, r, 1280, 800)).toEqual({ x: 320, y: 200 })
    }
  })
  it('clamps outside the canvas and survives a zero rect', () => {
    expect(core.toImagePoint(-50, 9999, rect(100, 100), 1280, 800)).toEqual({ x: 0, y: 800 })
    expect(core.toImagePoint(5, 5, rect(0, 0), 1280, 800)).toEqual({ x: 0, y: 0 })
  })
  it('percent, fit and point thinning', () => {
    expect(core.toPercent(640, 200, 1280, 800)).toEqual({ left: 50, top: 25 })
    expect(core.fitContain(200, 100, 100, 100)).toEqual({ x: 0, y: 25, w: 100, h: 50 })
    const pts: number[][] = []
    expect(core.addPoint(pts, [0, 0], 1, 3)).toBe(true)
    expect(core.addPoint(pts, [0.2, 0.2], 1, 3)).toBe(false)
    expect(core.addPoint(pts, [5, 5], 1, 1)).toBe(false)
  })
  it('hits frames topmost first', () => {
    const f = [
      { x: 0, y: 0, w: 100, h: 100 },
      { x: 50, y: 50, w: 100, h: 100 }
    ]
    expect(core.hitFrame(f, 60, 60)).toBe(1)
    expect(core.hitFrame(f, 10, 10)).toBe(0)
    expect(core.hitFrame(f, 500, 500)).toBe(-1)
  })
  it('history undo and redo', () => {
    const h = core.createHistory(2)
    h.push('a')
    h.push('b')
    h.push('c')
    expect(h.undo('d')).toBe('c')
    expect(h.redo('c')).toBe('d')
    expect(h.canRedo()).toBe(false)
  })
})

describe('files and images', () => {
  it('rejects hostile names', () => {
    for (const n of [
      '',
      '../a.png',
      'a/b.png',
      'a\\b.png',
      'a<b>.png',
      'a‮b.png',
      'CON.png',
      ' a.png',
      'a.',
      'x'.repeat(200)
    ])
      expect(core.hostileFileName(n)).not.toBe('')
    expect(core.hostileFileName('ref ok 参考.png')).toBe('')
  })
  it('names exports with ASCII only', () => {
    expect(core.exportName('林 Lin!', 'a', 'feedback.json', new Date(2026, 9, 12))).toBe(
      'iwbam-art_lin_a_feedback_20261012.json'
    )
    expect(core.exportName('', '', 'overlay.png', new Date(2026, 9, 2))).toBe(
      'iwbam-art_designer_overlay_20261002.png'
    )
  })
  it('sniffs real content, not the name', () => {
    const png = Buffer.alloc(32)
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]).copy(png)
    png.write('IHDR', 12)
    png.writeUInt32BE(300, 16)
    png.writeUInt32BE(200, 20)
    expect(core.sniffImage(png)).toEqual({ type: 'image/png', width: 300, height: 200 })
    expect(
      core.sniffImage(Buffer.from('<svg xmlns="http://www.w3.org/2000/svg"></svg>'))
    ).toBeNull()
    const info = core.sniffImage(png)
    expect(core.checkImage(info, 100, 'a.png')).toBe('')
    expect(core.checkImage({ type: 'image/png', width: 5000, height: 10 }, 100, 'a.png')).toMatch(
      /4096/
    )
    expect(core.checkImage({ type: 'image/png', width: 4000, height: 4000 }, 100, 'a.png')).toMatch(
      /million/
    )
    expect(core.checkImage(info, 11 * 1024 * 1024, 'a.png')).toMatch(/10 MB/)
    expect(core.checkImage(null, 1, 'a.png')).toMatch(/not a PNG/)
  })
  it('computes contrast', () => {
    expect(core.contrastRatio('#000000', '#ffffff')).toBe(21)
  })
})

describe('feedback schema', () => {
  it('round-trips build -> validate with notes mapped to image pixels', () => {
    const state = {
      author: 'Lin',
      license: 'CC0-1.0',
      message: 'm',
      refs: [],
      palettes: {
        ukiyoe: { paper: '#ffffff', ink: '#000000' },
        pixel: { paper: '#000000', ink: '#000000' }
      },
      shots: {
        a: {
          strokes: [stroke],
          notes: [{ x: 5, y: 6, text: 'hi' }],
          frames: [{ x: 1, y: 1, w: 10, h: 10, label: 'f' }]
        },
        b: { strokes: [], notes: [], frames: [] }
      }
    }
    const built = core.buildFeedback(state, reg, new Date('2026-10-12T01:02:03Z'))
    expect(Object.keys(built.palettes)).toEqual(['ukiyoe'])
    expect(built.shots.map((s: { id: string }) => s.id)).toEqual(['a'])
    const res = core.parseFeedbackFile('x.json', 100, JSON.stringify(built), reg)
    expect(res.errors).toEqual([])
    expect(res.value.shots[0].notes[0]).toEqual({ n: 1, x: 5, y: 6, text: 'hi' })
    expect(res.value.shots[0].frames).toHaveLength(1)
  })
  it('rejects unknown keys, prototype pollution, wrong set and stale hashes', () => {
    expect(core.validateFeedback(file({ evil: 1 }), reg).ok).toBe(false)
    expect(core.parseFeedbackFile('x.json', 10, '{"__proto__":{"a":1},"format":"x"}', reg).ok).toBe(
      false
    )
    expect(core.validateFeedback(file({ datasetId: 'x' }), reg).ok).toBe(false)
    const stale = file()
    stale.shots[0].imageHash = 'zzz'
    expect(core.validateFeedback(stale, reg).errors.join()).toMatch(/changed/)
    expect(({} as { polluted?: unknown }).polluted).toBeUndefined()
  })
  it('rejects markup, control characters and bad numbers', () => {
    const bad = file()
    bad.shots[0].notes[0].text = '<img src=x onerror=1>'
    expect(core.validateFeedback(bad, reg).ok).toBe(false)
    const ctl = file({ message: 'a‮b' })
    expect(core.validateFeedback(ctl, reg).ok).toBe(false)
    const far = file()
    far.shots[0].strokes[0].points = [[5000, 1]]
    expect(core.validateFeedback(far, reg).ok).toBe(false)
    const nan = file()
    nan.shots[0].strokes[0].size = 1000
    expect(core.validateFeedback(nan, reg).ok).toBe(false)
  })
  it('refuses palettes for Pixel and for blank templates, and bad file names or sizes', () => {
    expect(
      core.validateFeedback(
        file({ palettes: { pixel: { paper: '#000000', ink: '#000000' } } }),
        reg
      ).ok
    ).toBe(false)
    expect(
      core.validateFeedback(
        file({ palettes: { assets: { paper: '#000000', ink: '#000000' } } }),
        reg
      ).ok
    ).toBe(false)
    expect(core.parseFeedbackFile('a<b>.json', 10, '{}', reg).ok).toBe(false)
    expect(core.parseFeedbackFile('a.png', 10, '{}', reg).ok).toBe(false)
    expect(core.parseFeedbackFile('a.json', 99 * 1024 * 1024, '{}', reg).ok).toBe(false)
  })
  it('checks text strokes and frames', () => {
    const t = file()
    t.shots[0].strokes = [{ tool: 'text', color: '#000000', size: 4, text: 'hi', points: [[1, 1]] }]
    expect(core.validateFeedback(t, reg).ok).toBe(true)
    t.shots[0].strokes[0].points = [
      [1, 1],
      [2, 2]
    ]
    expect(core.validateFeedback(t, reg).ok).toBe(false)
    const f = file()
    f.shots[0].frames = [{ x: 0, y: 0, w: 9999, h: 10, label: 'x' }]
    expect(core.validateFeedback(f, reg).ok).toBe(false)
  })
  it('stores reference images with a verified hash, and refuses tampering', () => {
    const png = Buffer.alloc(40)
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]).copy(png)
    png.write('IHDR', 12)
    png.writeUInt32BE(30, 16)
    png.writeUInt32BE(20, 20)
    const ref = {
      name: 'r.png',
      type: 'image/png',
      width: 30,
      height: 20,
      bytes: 40,
      hash: core.hashBytes(png),
      data: core.bytesToBase64(png)
    }
    expect(core.validateFeedback(file({ references: [ref] }), reg).errors).toEqual([])
    expect(
      core.validateFeedback(file({ references: [{ ...ref, hash: '0000000000000000' }] }), reg).ok
    ).toBe(false)
    expect(core.validateFeedback(file({ references: [{ ...ref, width: 31 }] }), reg).ok).toBe(false)
    expect(core.validateFeedback(file({ references: [{ ...ref, data: '<svg/>' }] }), reg).ok).toBe(
      false
    )
    expect(
      core.validateFeedback(
        file({
          references: [{ name: 'r.png', type: 'image/png', width: 30, height: 20, bytes: 40 }]
        }),
        reg
      ).ok
    ).toBe(false)
  })
})

describe('build script', () => {
  it('validates the real manifest and dataset', () => {
    const ds = build.loadDataset()
    expect(
      ds.shots
        .filter((s) => s.blank)
        .map((s) => [s.width, s.height])
        .slice(0, 4)
    ).toEqual([
      [1400, 748],
      [1408, 692],
      [1400, 720],
      [1400, 600]
    ])
    expect(new Set(ds.shots.map((s) => s.hash)).size).toBe(ds.shots.length)
  })
  it('rejects bad manifests', () => {
    expect(build.validateManifest(null)).not.toEqual([])
    expect(
      build.validateManifest({ version: 1, datasetId: 'x', paletteKeys: [], skins: [], shots: [] })
    ).not.toEqual([])
  })
  it('escapes script-breaking text in embedded JSON', () => {
    expect(build.jsonForScript({ a: '</script><!--' })).not.toContain('</script')
  })
})
