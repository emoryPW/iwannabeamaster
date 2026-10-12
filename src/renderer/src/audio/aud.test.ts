import { describe, expect, it, vi } from 'vitest'
import { AudioEngine, browserContext, type AudioContextLike } from './engine'
import { createSfx, type CueName } from './sfx'
import { pentatonic } from './voices'

const RATE = 22050
const NAMES: CueName[] = [
  'start',
  'stop',
  'benchmark',
  'achievement',
  'rankUp',
  'dailyTarget',
  'prompt',
  'error',
  'tick'
]

interface Fake extends AudioContextLike {
  started: number
  resumed: number
  gains: { value: number }[]
  buffers: Float32Array[]
}

function fakeContext(state = 'running'): Fake {
  const f: Fake = {
    state,
    sampleRate: RATE,
    destination: {},
    started: 0,
    resumed: 0,
    gains: [],
    buffers: [],
    createBuffer: (_c, len) => {
      const data = new Float32Array(len)
      f.buffers.push(data)
      return { getChannelData: () => data }
    },
    createBufferSource: () => ({
      buffer: null,
      connect: () => undefined,
      start: () => void f.started++
    }),
    createGain: () => {
      const gain = { value: 1 }
      f.gains.push(gain)
      return { gain, connect: () => undefined }
    },
    resume: () => {
      f.resumed++
      return Promise.resolve()
    }
  }
  return f
}

describe('AUD-01 every cue renders non-silent, below 0 dBFS and within its length cap', () => {
  const sfx = createSfx()
  for (const name of NAMES) {
    it(name, () => {
      const cue = sfx[name]
      const out = cue.render(RATE)
      let peak = 0
      let sum = 0
      for (const v of out) {
        expect(Number.isFinite(v)).toBe(true)
        peak = Math.max(peak, Math.abs(v))
        sum += v * v
      }
      expect(peak).toBeGreaterThan(0.1)
      expect(peak).toBeLessThan(1)
      expect(Math.sqrt(sum / out.length)).toBeGreaterThan(0.005)
      expect(out.length / RATE).toBeLessThanOrEqual(cue.maxSec)
      expect(cue.maxSec).toBeLessThanOrEqual(4)
      expect(Math.max(...Array.from(out.slice(-8)).map(Math.abs))).toBeLessThan(0.01)
      expect(cue.render(RATE)).toEqual(out) // deterministic
    })
  }
  it('uses the D major pentatonic', () => {
    expect(pentatonic(0)).toBeCloseTo(293.66, 1)
    expect(pentatonic(5)).toBeCloseTo(587.32, 1)
    expect(pentatonic(-1) < pentatonic(0)).toBe(true)
    expect(pentatonic(3) / pentatonic(0)).toBeCloseTo(2 ** (7 / 12), 5)
  })
})

describe('AUD-02 mute, volume and mute-when-hidden', () => {
  it('plays only while audible and keeps the context closed when muted', () => {
    const ctx = fakeContext()
    const create = vi.fn(() => ctx)
    let hidden = false
    const e = new AudioEngine({ createContext: create, isHidden: () => hidden })
    e.setMuted(true)
    expect(e.play('start')).toBe(false)
    expect(create).not.toHaveBeenCalled()
    e.setMuted(false)
    e.setVolume(0)
    expect(e.play('start')).toBe(false)
    e.setVolume(0.5)
    expect(e.play('start')).toBe(true)
    expect(ctx.started).toBe(1)
    hidden = true
    expect(e.play('stop')).toBe(false)
    e.setMuteWhenHidden(false)
    expect(e.play('stop')).toBe(true)
  })
  it('applies and clamps the volume on the master gain', () => {
    const ctx = fakeContext()
    const e = new AudioEngine({ createContext: () => ctx, isHidden: () => false })
    e.setVolume(7)
    e.play('prompt')
    expect(ctx.gains[0]?.value).toBe(1)
    e.setVolume(0.25)
    expect(ctx.gains[0]?.value).toBe(0.25)
    e.setVolume(Number.NaN)
    expect(ctx.gains[0]?.value).toBe(0)
  })
})

describe('AUD-03 context lifecycle', () => {
  it('resumes a suspended context on play and on unlock, and renders each cue once', () => {
    const ctx = fakeContext('suspended')
    const e = new AudioEngine({ createContext: () => ctx, isHidden: () => false })
    e.unlock()
    expect(ctx.resumed).toBe(1)
    e.play('achievement')
    e.play('achievement')
    expect(ctx.resumed).toBe(3)
    expect(ctx.buffers).toHaveLength(1)
    expect(ctx.started).toBe(2)
    expect(Math.max(...(ctx.buffers[0] ?? []))).toBeGreaterThan(0.1)
    e.dispose()
    expect(e.play('start')).toBe(true) // a fresh context after dispose
  })
  it('survives a failing context factory', () => {
    const e = new AudioEngine({
      createContext: () => {
        throw new Error('no audio')
      },
      isHidden: () => false
    })
    expect(e.play('error')).toBe(false)
    e.unlock()
  })
})

describe('AUD-04 defaults', () => {
  it('reads document.hidden by default and has a browser context factory', () => {
    const ctx = fakeContext()
    const e = new AudioEngine({ createContext: () => ctx })
    expect(e.isAudible()).toBe(true)
    expect(() => browserContext()).toThrow()
    class Ctor {
      state = 'running'
    }
    Object.defineProperty(window, 'AudioContext', { configurable: true, value: Ctor })
    expect(browserContext()).toBeInstanceOf(Ctor)
    Reflect.deleteProperty(window, 'AudioContext')
  })
})
