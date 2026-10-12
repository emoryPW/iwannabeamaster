// CEL-A3: PixelConfetti determinism, fillRect per live particle, one clear per frame, caps.
import { act, render } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import {
  MAX_PIXEL_PARTICLES,
  PixelConfetti,
  drawPixels,
  emitPixels,
  stepPixels
} from './PixelConfetti'

function recorder() {
  const fills: [number, number, number, number][] = []
  const g = {
    clearRect: vi.fn(),
    fillRect: vi.fn((...a: [number, number, number, number]) => void fills.push(a)),
    fillStyle: ''
  }
  return { g, fills }
}

afterEach(() => {
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
})

describe('CEL-A3 PixelConfetti', () => {
  it('is deterministic per seed', () => {
    const c = ['#111']
    expect(emitPixels(30, 4, 210, 100, c)).toEqual(emitPixels(30, 4, 210, 100, c))
    expect(emitPixels(30, 4, 210, 100, c)).not.toEqual(emitPixels(30, 5, 210, 100, c))
  })
  it('caps the pool at 120 and moves by whole art px', () => {
    const ps = emitPixels(500, 1, 210, 100, [])
    expect(ps).toHaveLength(MAX_PIXEL_PARTICLES)
    expect(ps.every((p) => p.size === 1 || p.size === 2)).toBe(true)
    let live = ps
    for (let i = 0; i < 5; i++) live = stepPixels(live, 100)
    expect(live.every((p) => Number.isInteger(p.x) && Number.isInteger(p.y))).toBe(true)
    for (let i = 0; i < 40; i++) live = stepPixels(live, 100)
    expect(live).toHaveLength(0)
  })
  it('draws one clear and one fillRect per live particle', () => {
    const { g } = recorder()
    drawPixels(g, emitPixels(48, 2, 210, 100, []), 210, 100)
    expect(g.clearRect).toHaveBeenCalledTimes(1)
    expect(g.fillRect).toHaveBeenCalledTimes(48)
  })
  it('draws the 48 and 90 counts', () => {
    for (const n of [48, 90]) {
      const { g } = recorder()
      drawPixels(g, emitPixels(n, 2, 210, 100, []), 210, 100)
      expect(g.fillRect).toHaveBeenCalledTimes(n)
    }
  })
  it('runs a 15 fps loop that skips frames and stops when the particles die', () => {
    const { g } = recorder()
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(
      g as unknown as CanvasRenderingContext2D
    )
    const frames: FrameRequestCallback[] = []
    vi.stubGlobal('requestAnimationFrame', (cb: FrameRequestCallback) => frames.push(cb))
    vi.stubGlobal('cancelAnimationFrame', () => undefined)
    const { getByTestId, unmount } = render(<PixelConfetti count={20} />)
    expect(getByTestId('confetti').tagName).toBe('CANVAS')
    act(() => frames.shift()?.(0))
    expect(g.clearRect).toHaveBeenCalledTimes(1)
    act(() => frames.shift()?.(10)) // too soon: skipped
    expect(g.clearRect).toHaveBeenCalledTimes(1)
    act(() => frames.shift()?.(70))
    expect(g.clearRect).toHaveBeenCalledTimes(2)
    expect(g.fillRect).toHaveBeenCalledTimes(40)
    for (let t = 140; frames.length && t < 20000; t += 70) act(() => frames.shift()?.(t))
    expect(frames).toHaveLength(0)
    unmount()
  })
  it('stops when the page is hidden', () => {
    const { g } = recorder()
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(
      g as unknown as CanvasRenderingContext2D
    )
    const frames: FrameRequestCallback[] = []
    vi.stubGlobal('requestAnimationFrame', (cb: FrameRequestCallback) => frames.push(cb))
    vi.stubGlobal('cancelAnimationFrame', () => undefined)
    vi.spyOn(document, 'hidden', 'get').mockReturnValue(true)
    render(<PixelConfetti count={20} />)
    act(() => frames.shift()?.(0))
    expect(frames).toHaveLength(0)
    expect(g.fillRect).not.toHaveBeenCalled()
  })
  it('draws nothing under Reduce Motion', () => {
    const { queryByTestId } = render(<PixelConfetti reduceMotion />)
    expect(queryByTestId('confetti')).toBeNull()
  })
})
