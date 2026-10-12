import { describe, expect, it } from 'vitest'
import { createClock, parseScale, parseStart } from './clock'
import { createElectronPowerPort } from './power'

function sources() {
  let w = 1_000_000
  let m = 500
  return {
    wall: () => w,
    mono: () => m,
    adv(ms: number) {
      w += ms
      m += ms
    }
  }
}

describe('createClock', () => {
  it('applies IWBAM_TIME_SCALE when unpackaged', () => {
    const s = sources()
    const c = createClock({ scale: '60', packaged: false, wall: s.wall, mono: s.mono })
    const w0 = c.wallNow()
    s.adv(1000)
    expect(c.wallNow() - w0).toBe(60_000)
    expect(c.monoNow()).toBe(500 + 60_000)
  })

  it('ignores the scale when packaged', () => {
    const s = sources()
    const c = createClock({ scale: '60', packaged: true, wall: s.wall, mono: s.mono })
    s.adv(1000)
    expect(c.wallNow()).toBe(1_001_000)
    expect(c.monoNow()).toBe(1500)
  })

  it('starts at IWBAM_TIME_START when unpackaged and ignores it when packaged', () => {
    const t0 = Date.parse('2026-10-05T12:00:00Z')
    const s = sources()
    const c = createClock({
      scale: '60',
      start: String(t0),
      packaged: false,
      wall: s.wall,
      mono: s.mono
    })
    expect(c.wallNow()).toBe(t0)
    s.adv(1000)
    expect(c.wallNow()).toBe(t0 + 60_000)
    expect(parseStart('2026-10-05T12:00:00Z')).toBe(t0)
    for (const bad of [undefined, '', 'x', -1]) expect(parseStart(bad)).toBeNull()
    const p = sources()
    const cp = createClock({ start: String(t0), packaged: true, wall: p.wall, mono: p.mono })
    expect(cp.wallNow()).toBe(1_000_000)
  })

  it('falls back to 1 for bad scales and uses real time by default', () => {
    for (const bad of [undefined, '', 'x', '0', '-3', NaN]) expect(parseScale(bad)).toBe(1)
    expect(parseScale(5)).toBe(5)
    expect(parseScale(3600)).toBe(100)
    expect(parseScale('1e9')).toBe(100)
    const c = createClock({ packaged: true })
    expect(Math.abs(c.wallNow() - Date.now())).toBeLessThan(1000)
    expect(c.monoNow()).toBeGreaterThan(0)
  })
})

describe('createElectronPowerPort', () => {
  it('maps monitor events and the save blocker', () => {
    const on = new Map<string, () => void>()
    const stopped: number[] = []
    const p = createElectronPowerPort({
      powerMonitor: {
        on: (e, cb) => on.set(e, cb),
        removeListener: (e) => on.delete(e)
      },
      powerSaveBlocker: { start: () => 7, stop: (id) => stopped.push(id) }
    })
    let n = 0
    const off = p.onSuspend(() => n++)
    on.get('suspend')?.()
    expect(n).toBe(1)
    off()
    expect(on.has('suspend')).toBe(false)
    p.onResume(() => n++)
    on.get('resume')?.()
    expect(n).toBe(2)
    p.preventSuspension()()
    expect(stopped).toEqual([7])
  })
})
