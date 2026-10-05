import { act, render } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { Confetti } from './Confetti'
import { ParticleSystem, type Draw2D } from './particles'
import { createRng } from './rng'
import { useReducedMotion } from './useReducedMotion'

const emitOpts = { x: 100, y: 100 }

describe('PRT-01 the system never holds more than 400 particles', () => {
  it('caps emits and the configured pool', () => {
    const s = new ParticleSystem({ seed: 1 })
    expect(s.capacity).toBe(400)
    expect(s.emit(250, emitOpts)).toBe(250)
    expect(s.emit(250, emitOpts)).toBe(150)
    expect(s.count).toBe(400)
    expect(s.emit(10, emitOpts)).toBe(0)
    expect(new ParticleSystem({ seed: 1, max: 9999 }).capacity).toBe(400)
    expect(new ParticleSystem({ seed: 1, max: 5 }).capacity).toBe(5)
  })
  it('reuses slots after particles expire', () => {
    const s = new ParticleSystem({ seed: 2, max: 10 })
    s.emit(10, { ...emitOpts, life: 0.2 })
    for (let i = 0; i < 10; i++) s.step(0.1)
    expect(s.count).toBe(0)
    expect(s.emit(10, emitOpts)).toBe(10)
    s.clear()
    expect(s.count).toBe(0)
  })
})

describe('PRT-02 seeded and deterministic', () => {
  const run = (seed: number): string => {
    const s = new ParticleSystem({ seed, max: 50 })
    s.emit(50, { ...emitOpts, colors: ['#111', '#222'], gravity: 100 })
    for (let i = 0; i < 5; i++) s.step(0.016)
    return JSON.stringify(s.particles)
  }
  it('same seed same particles, other seed other particles', () => {
    expect(run(5)).toBe(run(5))
    expect(run(5)).not.toBe(run(6))
    const a = createRng(9)
    const b = createRng(9)
    expect([a(), a()]).toEqual([b(), b()])
  })
})

describe('PRT-03 motion, drawing and Confetti', () => {
  afterEach(() => vi.restoreAllMocks())
  it('moves under gravity and ignores negative or huge steps', () => {
    const s = new ParticleSystem({ seed: 3, max: 1 })
    s.emit(1, { ...emitOpts, speed: 0, life: 5 })
    s.step(-1)
    expect(s.particles[0]?.age).toBe(0)
    s.step(50)
    expect(s.particles[0]?.age).toBeCloseTo(0.1)
    expect(s.particles[0]?.y).toBeGreaterThan(100)
  })
  it('draws only live particles', () => {
    const s = new ParticleSystem({ seed: 4, max: 8 })
    s.emit(3, emitOpts)
    const g = {
      save: vi.fn(),
      restore: vi.fn(),
      translate: vi.fn(),
      rotate: vi.fn(),
      fillRect: vi.fn(),
      clearRect: vi.fn(),
      fillStyle: '',
      globalAlpha: 1
    } satisfies Draw2D
    s.draw(g, 200, 200)
    expect(g.fillRect).toHaveBeenCalledTimes(3)
    expect(g.clearRect).toHaveBeenCalledTimes(1)
  })
  it('Confetti animates a canvas and stops when its particles are gone', () => {
    const frames: FrameRequestCallback[] = []
    vi.stubGlobal('requestAnimationFrame', (cb: FrameRequestCallback) => frames.push(cb))
    vi.stubGlobal('cancelAnimationFrame', () => undefined)
    const { getByTestId, unmount } = render(<Confetti count={20} />)
    expect(getByTestId('confetti').tagName).toBe('CANVAS')
    expect(frames).toHaveLength(1)
    act(() => frames.shift()?.(0))
    act(() => frames.shift()?.(100))
    expect(frames.length).toBe(1)
    for (let t = 200; frames.length && t < 20000; t += 100) act(() => frames.shift()?.(t))
    expect(frames).toHaveLength(0)
    unmount()
    vi.unstubAllGlobals()
  })
  it('Confetti passes colours containing commas intact', () => {
    const styles: string[] = []
    const g = {
      save: vi.fn(),
      restore: vi.fn(),
      translate: vi.fn(),
      rotate: vi.fn(),
      fillRect: vi.fn(),
      clearRect: vi.fn(),
      set fillStyle(v: string) {
        styles.push(v)
      },
      globalAlpha: 1
    }
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(
      g as unknown as CanvasRenderingContext2D
    )
    const frames: FrameRequestCallback[] = []
    vi.stubGlobal('requestAnimationFrame', (cb: FrameRequestCallback) => frames.push(cb))
    vi.stubGlobal('cancelAnimationFrame', () => undefined)
    const { unmount } = render(<Confetti count={10} colors={['rgb(200,64,43)']} />)
    act(() => frames.shift()?.(0))
    expect(styles.length).toBeGreaterThan(0)
    expect(new Set(styles)).toEqual(new Set(['rgb(200,64,43)']))
    unmount()
    vi.unstubAllGlobals()
  })
  it('Confetti and the hook honour Reduce Motion', () => {
    const { queryByTestId } = render(<Confetti reduceMotion />)
    expect(queryByTestId('confetti')).toBeNull()
    const mql = (matches: boolean): MediaQueryList =>
      ({
        matches,
        addEventListener: vi.fn(),
        removeEventListener: vi.fn()
      }) as unknown as MediaQueryList
    const spy = vi.spyOn(window, 'matchMedia').mockReturnValue(mql(true))
    const Probe = (): React.ReactElement => <i data-testid="p">{String(useReducedMotion())}</i>
    expect(render(<Probe />).getByTestId('p').textContent).toBe('true')
    spy.mockImplementation(() => {
      throw new Error('no matchMedia')
    })
    expect(render(<Probe />).getAllByTestId('p')[1]?.textContent).toBe('false')
  })
})
