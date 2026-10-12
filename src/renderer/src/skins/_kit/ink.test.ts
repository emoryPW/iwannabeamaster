import { describe, expect, it } from 'vitest'
import { contour, hatch, inkRng, stipple } from './ink'

const box = { x: 10, y: 20, w: 60, h: 40 }
const nums = (d: string): number[] => (d.match(/-?\d+(?:\.\d+)?/g) ?? []).map(Number)

describe('ink toolkit', () => {
  it('is deterministic per seed and differs between seeds', () => {
    expect(hatch(box, { seed: 3 })).toBe(hatch(box, { seed: 3 }))
    expect(hatch(box, { seed: 3 })).not.toBe(hatch(box, { seed: 4 }))
    expect(stipple(box, { seed: 1 })).toBe(stipple(box, { seed: 1 }))
    const pts = [
      { x: 0, y: 0 },
      { x: 50, y: 10 },
      { x: 90, y: 0 }
    ]
    expect(contour(pts, { seed: 2 })).toBe(contour(pts, { seed: 2 }))
    const r = inkRng(7)
    const s = Array.from({ length: 50 }, r)
    expect(s.every((v) => v >= 0 && v < 1)).toBe(true)
    expect(Array.from({ length: 50 }, inkRng(7))).toEqual(s)
  })

  it('keeps hatch strokes inside the box (wobble is clamped after it is applied)', () => {
    const d = hatch(box, { angle: 30, gap: 3, jitter: 0.5 })
    expect(d.startsWith('M')).toBe(true)
    const n = nums(d)
    for (let i = 0; i < n.length; i += 2) {
      expect(n[i]).toBeGreaterThanOrEqual(box.x)
      expect(n[i]).toBeLessThanOrEqual(box.x + box.w)
      expect(n[i + 1]).toBeGreaterThanOrEqual(box.y)
      expect(n[i + 1]).toBeLessThanOrEqual(box.y + box.h)
    }
  })

  it('returns empty paths for degenerate input and bounds the dot count', () => {
    expect(hatch({ x: 0, y: 0, w: 0, h: 5 })).toBe('')
    expect(hatch(box, { gap: 0 })).toBe('')
    expect(contour([{ x: 0, y: 0 }])).toBe('')
    expect(stipple({ x: 0, y: 0, w: 5, h: 0 })).toBe('')
    expect((stipple(box, { count: 1e9 }).match(/M/g) ?? []).length).toBeLessThanOrEqual(2000)
  })

  it('stays inside the box even with a large jitter, and ignores non-finite options', () => {
    const d = hatch(box, { gap: 3, jitter: 50 })
    const n = nums(d)
    for (let i = 0; i < n.length; i += 2) {
      expect(n[i]).toBeGreaterThanOrEqual(box.x)
      expect(n[i]).toBeLessThanOrEqual(box.x + box.w)
      expect(n[i + 1]).toBeGreaterThanOrEqual(box.y)
      expect(n[i + 1]).toBeLessThanOrEqual(box.y + box.h)
    }
    expect(hatch(box, { gap: NaN })).toBe('')
    expect(hatch({ ...box, x: Infinity })).toBe('')
    expect(hatch({ ...box, w: NaN })).toBe('')
    expect(hatch(box, { angle: NaN, jitter: NaN, breakup: NaN, seed: NaN })).toMatch(/^M/)
    expect(
      contour([
        { x: 0, y: NaN },
        { x: 1, y: 1 }
      ])
    ).toBe('')
    expect(stipple({ x: 0, y: 0, w: Infinity, h: 5 })).toBe('')
  })

  it('bounds output for a tiny gap or step and a huge box', () => {
    const t0 = Date.now()
    const tiny = hatch({ x: 0, y: 0, w: 1e6, h: 1e6 }, { gap: 1e-9 })
    expect(tiny.length).toBeLessThan(2_000_000)
    expect((hatch(box, { gap: 1e-9 }).match(/M/g) ?? []).length).toBeLessThanOrEqual(4000)
    const long = contour(
      [
        { x: 0, y: 0 },
        { x: 1e6, y: 0 }
      ],
      { step: 1e-9 }
    )
    expect(long.length).toBeLessThan(2_000_000)
    expect(Date.now() - t0).toBeLessThan(2000)
  })
})
