// S6: TabletopConfetti: seeded, capped, finite, one clear per frame, no canvas under Reduce Motion, stops when hidden.
import { act, render } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { MAX_PIECES, TabletopConfetti, draw, emit, step, type Draw } from './Confetti'

function recorder() {
  const g = {
    clearRect: vi.fn(),
    save: vi.fn(),
    restore: vi.fn(),
    translate: vi.fn(),
    rotate: vi.fn(),
    beginPath: vi.fn(),
    moveTo: vi.fn(),
    lineTo: vi.fn(),
    closePath: vi.fn(),
    fill: vi.fn(),
    globalAlpha: 1,
    fillStyle: ''
  }
  return g satisfies Draw
}

afterEach(() => {
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
})

describe('TabletopConfetti', () => {
  it('is deterministic per seed and capped', () => {
    expect(emit(30, 4, 360, 240, [])).toEqual(emit(30, 4, 360, 240, []))
    expect(emit(30, 4, 360, 240, [])).not.toEqual(emit(30, 5, 360, 240, []))
    expect(emit(900, 1, 360, 240, [])).toHaveLength(MAX_PIECES)
  })
  it('makes every third piece a parchment scrap and the rest sparks in the given colours', () => {
    const ps = emit(40, 2, 360, 240, ['#c79a3a'])
    expect(ps.filter((p) => p.scrap)).toHaveLength(13)
    expect(ps.filter((p) => !p.scrap).every((p) => p.color === '#c79a3a')).toBe(true)
  })
  it('is finite: every piece is gone after 5 seconds', () => {
    let ps = emit(80, 3, 360, 240, [])
    for (let i = 0; i < 100; i++) ps = step(ps, 0.05, 240)
    expect(ps).toHaveLength(0)
  })
  it('sparks start at the foot, scraps at the top, and sparks fall back under gravity', () => {
    const ps = emit(30, 1, 360, 240, [])
    expect(ps.filter((p) => !p.scrap).every((p) => p.y > 200 && p.vy < 0)).toBe(true)
    expect(ps.filter((p) => p.scrap).every((p) => p.y < 0 && p.vy > 0)).toBe(true)
    const spark = ps.find((p) => !p.scrap)!
    const vy0 = spark.vy
    step([spark], 0.5, 240)
    expect(spark.vy).toBeGreaterThan(vy0)
  })
  it('draws one clear then one path per live piece, none before its delay', () => {
    const ps = emit(8, 1, 360, 240, [])
    const g = recorder()
    draw(g, ps, 360, 240)
    expect(g.clearRect).toHaveBeenCalledTimes(1)
    expect(g.fill).toHaveBeenCalledTimes(ps.filter((p) => p.age >= p.delay).length)
    const ready = ps.map((p) => ({ ...p, age: p.delay + 0.1 }))
    const h = recorder()
    draw(h, ready, 360, 240)
    expect(h.fill).toHaveBeenCalledTimes(ready.length)
  })
  it('renders no canvas under Reduce Motion', () => {
    const { container } = render(<TabletopConfetti reduceMotion />)
    expect(container.querySelector('canvas')).toBeNull()
  })
  it('renders an aria-hidden canvas otherwise and stops its loop when the window is hidden', () => {
    const g = recorder()
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(
      g as unknown as CanvasRenderingContext2D
    )
    const frames: FrameRequestCallback[] = []
    vi.stubGlobal('requestAnimationFrame', (cb: FrameRequestCallback) => frames.push(cb))
    vi.stubGlobal('cancelAnimationFrame', () => undefined)
    const { container } = render(<TabletopConfetti count={10} />)
    const canvas = container.querySelector('canvas')
    expect(canvas).toHaveAttribute('aria-hidden', 'true')
    act(() => frames.shift()?.(0))
    act(() => frames.shift()?.(16))
    expect(frames).toHaveLength(1)
    Object.defineProperty(document, 'hidden', { configurable: true, value: true })
    act(() => frames.shift()?.(32))
    expect(frames).toHaveLength(0)
    Object.defineProperty(document, 'hidden', { configurable: true, value: false })
  })
})
