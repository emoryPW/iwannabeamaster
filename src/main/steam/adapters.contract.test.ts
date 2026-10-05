// STM-06: one call script, MockSteamAdapter and a steamworks.js-shaped stub behave identically.
import { describe, expect, it } from 'vitest'
import type { SteamAdapter } from '@shared/steam'
import { createAdapter } from './createAdapter'
import { MockSteamAdapter } from './mockAdapter'
import { OfflineSteamAdapter } from './offlineAdapter'
import { RealSteamAdapter } from './realAdapter'
import { makeSteamworksStub } from './testkit'

const NOW = 1_700_000_000_000

interface Subject {
  adapter: SteamAdapter
}
type Factory = (o: {
  running: boolean
  skewSec: number
  unpublished?: string[]
  statsLoaded?: boolean
}) => Subject

const mock: Factory = ({ running, skewSec, unpublished = ['HIDDEN'], statsLoaded = true }) => ({
  adapter: new MockSteamAdapter({
    now: () => NOW,
    failures: {
      unavailable: !running,
      clockSkewSec: skewSec,
      unpublished,
      statsUnloaded: !statsLoaded
    }
  })
})
const real: Factory = ({ running, skewSec }) => {
  const stub = makeSteamworksStub({ running, skewSec, now: () => NOW, published: ['A', 'B'] })
  return { adapter: new RealSteamAdapter(() => stub.mod, 480) }
}
// The mock treats every key as published except the injected ones; give the stub the same behaviour.
const realOpen: Factory = ({ running, skewSec, unpublished, statsLoaded = true }) => {
  // The stub only knows a published list, so publish everything except the unpublished keys.
  const published = unpublished
    ? ['A', 'B', 'C'].filter((k) => !unpublished.includes(k))
    : undefined
  const stub = makeSteamworksStub({ running, skewSec, statsLoaded, published, now: () => NOW })
  return { adapter: new RealSteamAdapter(() => stub.mod, 480) }
}

describe.each([
  ['MockSteamAdapter', mock],
  ['RealSteamAdapter over a steamworks.js stub', realOpen]
])('STM-06 contract: %s', (_name, make) => {
  it('is unavailable until init succeeds and degrades to harmless values when Steam is down', () => {
    const { adapter } = make({ running: false, skewSec: 0 })
    expect(adapter.isAvailable()).toBe(false)
    const r = adapter.init()
    expect(r.ok).toBe(false)
    expect(typeof r.reason).toBe('string')
    expect(adapter.isAvailable()).toBe(false)
    expect(adapter.language()).toBeNull()
    expect(adapter.serverTimeSec()).toBeNull()
    expect(adapter.cloud()).toBeNull()
    expect(adapter.unlockAchievement('A')).toBe(false)
    expect(adapter.isAchievementUnlocked('A')).toBe(false)
    expect(adapter.getStatInt('STAT_TOTAL_MIN')).toBeNull()
    expect(adapter.setStatInt('STAT_TOTAL_MIN', 1)).toBe(false)
    expect(adapter.storeStats()).toBe(false)
    expect(adapter.restartIfNeeded(480)).toBe(false)
    expect(() => adapter.shutdown()).not.toThrow()
  })

  it('runs the same script once Steam is up', () => {
    const { adapter } = make({ running: true, skewSec: 90 })
    expect(adapter.init()).toEqual({ ok: true })
    expect(adapter.isAvailable()).toBe(true)
    expect(adapter.language()).toBe('english')
    expect(adapter.serverTimeSec()).toBe(NOW / 1000 + 90)
    expect(adapter.cloud()).toEqual({ account: true, app: true })
    expect(adapter.isAchievementUnlocked('A')).toBe(false)
    expect(adapter.unlockAchievement('A')).toBe(true)
    expect(adapter.unlockAchievement('A')).toBe(true) // idempotent
    expect(adapter.isAchievementUnlocked('A')).toBe(true)
    expect(adapter.getStatInt('STAT_TOTAL_MIN')).toBe(0)
    expect(adapter.setStatInt('STAT_TOTAL_MIN', 42)).toBe(true)
    expect(adapter.getStatInt('STAT_TOTAL_MIN')).toBe(42)
    expect(adapter.storeStats()).toBe(true)
    adapter.shutdown()
  })
})

describe.each([
  ['MockSteamAdapter', mock],
  ['RealSteamAdapter over a steamworks.js stub', realOpen]
])('STM-06 refusals: %s', (_name, make) => {
  it('an unpublished key is refused and stays locked', () => {
    const { adapter } = make({ running: true, skewSec: 0, unpublished: ['C'] })
    adapter.init()
    expect(adapter.unlockAchievement('A')).toBe(true)
    expect(adapter.unlockAchievement('C')).toBe(false)
    expect(adapter.isAchievementUnlocked('C')).toBe(false)
  })
  it('with stats not loaded, reads are null and writes are refused', () => {
    const { adapter } = make({ running: true, skewSec: 0, statsLoaded: false })
    adapter.init()
    expect(adapter.getStatInt('STAT_TOTAL_MIN')).toBeNull()
    expect(adapter.setStatInt('STAT_TOTAL_MIN', 1)).toBe(false)
  })
})

describe('STM-06 adapter specifics', () => {
  it('the stub with a published list refuses other keys, like an unpublished app', () => {
    const { adapter } = real({ running: true, skewSec: 0 })
    adapter.init()
    expect(adapter.unlockAchievement('NOPE')).toBe(false)
    expect(adapter.isAchievementUnlocked('NOPE')).toBe(false)
  })

  it('mock failure injection: unpublished, flaky, unloaded stats, skew, slow, unavailable', () => {
    const waits: number[] = []
    const a = new MockSteamAdapter({ now: () => NOW, delay: (ms) => waits.push(ms) })
    a.init()
    a.inject({ unpublished: ['X'] })
    expect(a.unlockAchievement('X')).toBe(false)
    expect(a.unlockAchievement('Y')).toBe(true)
    a.inject({ unpublished: [], flakyEvery: 2 })
    expect(a.unlockAchievement('Z')).toBe(true) // call 3
    expect(a.unlockAchievement('W')).toBe(false) // call 4: every 2nd fails
    a.inject({ flakyEvery: 0, statsUnloaded: true })
    expect(a.getStatInt('S')).toBeNull()
    expect(a.setStatInt('S', 1)).toBe(false)
    a.inject({ statsUnloaded: false, clockSkewSec: 600, slowMs: 25 })
    expect(a.serverTimeSec()).toBe(NOW / 1000 + 600)
    expect(waits).toContain(25)
    a.inject({ unavailable: true })
    expect(a.isAvailable()).toBe(false)
    expect(a.init().ok).toBe(false)
    expect(a.calls.length).toBeGreaterThan(5)
  })

  it('mock persists to a store and reloads; a corrupt store starts empty', () => {
    let text: string | null = null
    const store = { read: () => text, write: (t: string) => (text = t) }
    const a = new MockSteamAdapter({ store })
    a.init()
    a.unlockAchievement('K')
    a.setStatInt('S', 7)
    a.seedUnlocked('L')
    const b = new MockSteamAdapter({ store })
    b.init()
    expect(b.snapshot()).toEqual({ unlocked: ['K', 'L'], stats: { S: 7 } })
    text = '{nope'
    const c = new MockSteamAdapter({ store })
    expect(c.snapshot().unlocked).toEqual([])
  })

  it('real adapter: a throwing loader or missing module degrades, calls never throw', () => {
    const a = new RealSteamAdapter(() => {
      throw new Error('no native file')
    })
    expect(a.init()).toEqual({ ok: false, reason: 'steamworks.js could not be loaded' })
    expect(a.restartIfNeeded(1)).toBe(false)
    const stub = makeSteamworksStub()
    const b = new RealSteamAdapter(() => ({
      ...stub.mod,
      restartAppIfNecessary: () => {
        throw new Error('x')
      }
    }))
    expect(b.restartIfNeeded(1)).toBe(false)
    const c = new RealSteamAdapter(() => ({
      init: () => ({
        ...stub.mod.init(),
        achievement: {
          activate: () => {
            throw new Error('boom')
          },
          isActivated: () => true
        }
      }),
      restartAppIfNecessary: () => true
    }))
    c.init()
    expect(c.unlockAchievement('A')).toBe(false)
    expect(c.restartIfNeeded(1)).toBe(true)
    c.shutdown()
    expect(c.isAvailable()).toBe(false)
  })

  it('real adapter: a null stat read stays null (unknown)', () => {
    const stub = makeSteamworksStub({ statsLoaded: false })
    const a = new RealSteamAdapter(() => stub.mod)
    a.init()
    expect(a.getStatInt('S')).toBeNull()
  })

  it('createAdapter picks by mode, packaging and release', () => {
    const base = { appId: 480, isPackaged: false, release: false }
    expect(createAdapter({ ...base, mode: 'offline' })).toBeInstanceOf(OfflineSteamAdapter)
    expect(createAdapter({ ...base, mode: 'mock' })).toBeInstanceOf(MockSteamAdapter)
    expect(createAdapter({ ...base, mode: 'auto' })).toBeInstanceOf(MockSteamAdapter)
    expect(createAdapter({ ...base, mode: 'auto', isPackaged: true })).toBeInstanceOf(
      RealSteamAdapter
    )
    // an explicit mock is honoured even in a packaged release build
    expect(
      createAdapter({ ...base, mode: 'mock', isPackaged: true, release: true })
    ).toBeInstanceOf(MockSteamAdapter)
    expect(
      createAdapter({ ...base, mode: 'auto', isPackaged: true, release: true })
    ).toBeInstanceOf(RealSteamAdapter)
    const stub = makeSteamworksStub()
    const r = createAdapter({ ...base, mode: 'real', load: () => stub.mod })
    expect(r).toBeInstanceOf(RealSteamAdapter)
    expect(r.init().ok).toBe(true)
  })

  it('offline adapter is inert', () => {
    const a = new OfflineSteamAdapter('why')
    expect(a.init()).toEqual({ ok: false, reason: 'why' })
    expect(a.kind).toBe('offline')
    expect(a.restartIfNeeded()).toBe(false)
  })
})
