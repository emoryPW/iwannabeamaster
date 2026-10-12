// S6: UkiyoeConfetti: seeded, capped, finite, one clear per frame, no canvas under Reduce Motion, stops when hidden.
import { act, render } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { MAX_PIECES, UkiyoeConfetti, draw, emit, step, type Draw } from './Confetti'

function recorder() {
  const g = {
    clearRect: vi.fn(),
    save: vi.fn(),
    restore: vi.fn(),
    translate: vi.fn(),
    rotate: vi.fn(),
    fillRect: vi.fn(),
    beginPath: vi.fn(),
    moveTo: vi.fn(),
    quadraticCurveTo: vi.fn(),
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

describe('UkiyoeConfetti', () => {
  it('is deterministic per seed and capped', () => {
    expect(emit(30, 4, 360, [])).toEqual(emit(30, 4, 360, []))
    expect(emit(30, 4, 360, [])).not.toEqual(emit(30, 5, 360, []))
    expect(emit(900, 1, 360, [])).toHaveLength(MAX_PIECES)
  })
  it('makes every fourth piece gold leaf and the rest petals in the given colours', () => {
    const ps = emit(40, 2, 360, ['#e7a9a2'])
    expect(ps.filter((p) => p.leaf)).toHaveLength(10)
    expect(ps.filter((p) => !p.leaf).every((p) => p.color === '#e7a9a2')).toBe(true)
  })
  it('is finite: every piece is gone after 5 seconds', () => {
    let ps = emit(80, 3, 360, [])
    for (let i = 0; i < 100; i++) ps = step(ps, 0.05, 240)
    expect(ps).toHaveLength(0)
  })
  it('draws one clear then a path per petal and a rect per leaf, none before its delay', () => {
    const ps = emit(8, 1, 360, [])
    const g = recorder()
    draw(g, ps, 360, 240)
    expect(g.clearRect).toHaveBeenCalledTimes(1)
    expect(g.fillRect.mock.calls.length + g.fill.mock.calls.length).toBe(
      ps.filter((p) => p.age >= p.delay).length
    )
    const ready = ps.map((p) => ({ ...p, age: p.delay + 0.1 }))
    const h = recorder()
    draw(h, ready, 360, 240)
    expect(h.fill).toHaveBeenCalledTimes(ready.filter((p) => !p.leaf).length)
    expect(h.fillRect).toHaveBeenCalledTimes(ready.filter((p) => p.leaf).length)
  })
  it('renders no canvas under Reduce Motion', () => {
    const { container } = render(<UkiyoeConfetti reduceMotion />)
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
    const { container } = render(<UkiyoeConfetti count={10} />)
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
