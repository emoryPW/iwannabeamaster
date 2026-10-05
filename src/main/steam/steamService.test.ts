// ACH-05, ACH-06, STM-01..05, STM-07 (PLAN 10.1) against the mock, with manual timers.
import { describe, expect, it } from 'vitest'
import { RULES, STEAM_DRAIN_MS, STEAM_DRAIN_SLOW_MS, type Rules } from '@shared/constants'
import type { SteamStatus } from '@shared/steam'
import { MockSteamAdapter } from './mockAdapter'
import { SteamService } from './service'
import { FakeClock, FakeLedger } from './testkit'

const S = 1000
const MIN = 60 * S

function setup(failures: ConstructorParameters<typeof MockSteamAdapter>[0] = {}, rules?: Rules) {
  const clock = new FakeClock()
  const adapter = new MockSteamAdapter({ now: clock.now, ...failures })
  const ledger = new FakeLedger(rules)
  const seen: SteamStatus[] = []
  const svc = new SteamService({
    adapter,
    ledger,
    now: clock.now,
    timers: clock,
    appId: 480,
    rules,
    onChange: (s) => seen.push(s)
  })
  return { clock, adapter, ledger, svc, seen }
}

const unlockCalls = (a: MockSteamAdapter): string[] =>
  a.calls.filter((c) => c.startsWith('unlock:'))

describe('ACH-05 / STM-01 Steam down, then up', () => {
  it('keeps unlocks unsynced with no unlock call, then sends each once, oldest first, ties by key', () => {
    const { clock, adapter, ledger, svc } = setup({ failures: { unavailable: true } })
    ledger.add('HOURS_10', 3000)
    ledger.add('HOURS_50', 1000)
    ledger.add('DAYS_30', 1000)
    svc.start()
    clock.advance(5 * MIN)
    expect(unlockCalls(adapter)).toEqual([])
    expect(ledger.pending()).toHaveLength(3)
    expect(svc.status().available).toBe(false)
    expect(svc.status().reason).toBe('Steam is not running')
    expect(svc.status().pendingUnlocks).toBe(3)

    adapter.inject({ unavailable: false })
    clock.advance(MIN) // next init retry
    expect(svc.status().available).toBe(true)
    clock.advance(10 * S)
    expect(unlockCalls(adapter)).toEqual(['unlock:DAYS_30', 'unlock:HOURS_50', 'unlock:HOURS_10'])
    expect(ledger.marked).toEqual(['DAYS_30', 'HOURS_50', 'HOURS_10'])
    expect(ledger.pending()).toHaveLength(0)
    expect(svc.status().lastSyncAt).not.toBeNull()
    clock.advance(10 * MIN)
    expect(unlockCalls(adapter)).toHaveLength(3)
  })

  it('init retries every 60 s for 10 minutes, then every 5 minutes', () => {
    const { clock, adapter, svc } = setup({ failures: { unavailable: true } })
    const inits = (): number => adapter.calls.filter((c) => c === 'init').length
    svc.start()
    expect(inits()).toBe(1)
    clock.advance(10 * MIN)
    expect(inits()).toBe(11)
    clock.advance(4 * MIN)
    expect(inits()).toBe(11)
    clock.advance(MIN)
    expect(inits()).toBe(12)
    clock.advance(10 * MIN)
    expect(inits()).toBe(14)
  })

  it('paces one unlock per 1.5 s, and one per 10 s while more than 3 are queued', () => {
    const { clock, adapter, ledger, svc } = setup()
    for (let i = 0; i < 3; i += 1) ledger.add(['HOURS_10', 'HOURS_50', 'HOURS_100'][i] ?? '', i)
    svc.start()
    clock.advance(0)
    expect(unlockCalls(adapter)).toHaveLength(1)
    clock.advance(STEAM_DRAIN_MS - 1)
    expect(unlockCalls(adapter)).toHaveLength(1)
    clock.advance(1)
    expect(unlockCalls(adapter)).toHaveLength(2)
    clock.advance(STEAM_DRAIN_MS)
    expect(unlockCalls(adapter)).toHaveLength(3)

    const b = setup()
    ;['HOURS_10', 'HOURS_50', 'HOURS_100', 'HOURS_200', 'HOURS_300'].forEach((k, i) =>
      b.ledger.add(k, i)
    )
    b.svc.start()
    b.clock.advance(0)
    expect(unlockCalls(b.adapter)).toHaveLength(1)
    b.clock.advance(STEAM_DRAIN_SLOW_MS - 1)
    expect(unlockCalls(b.adapter)).toHaveLength(1)
    b.clock.advance(1)
    expect(unlockCalls(b.adapter)).toHaveLength(2)
    b.clock.advance(STEAM_DRAIN_SLOW_MS) // 3 left, back to the fast pace afterwards
    expect(unlockCalls(b.adapter)).toHaveLength(3)
    b.clock.advance(STEAM_DRAIN_MS)
    expect(unlockCalls(b.adapter)).toHaveLength(4)
  })

  it('kick() picks up an unlock earned while connected', () => {
    const { clock, adapter, ledger, svc } = setup()
    svc.start()
    ledger.add('HOURS_10', clock.now())
    svc.kick()
    clock.advance(0)
    expect(unlockCalls(adapter)).toEqual(['unlock:HOURS_10'])
  })
})

describe('STM-02 failures back off per key', () => {
  it('retries at 30 s, 5 min, 30 min without blocking others; five failures cap it to the tick and set the hint', () => {
    const { clock, adapter, ledger, svc } = setup({ failures: { unpublished: ['HOURS_10'] } })
    ledger.add('HOURS_10', 1)
    ledger.add('HOURS_50', 2)
    svc.start()
    clock.advance(STEAM_DRAIN_MS)
    expect(ledger.marked).toEqual(['HOURS_50']) // not blocked by the failing key
    const tries = (): number => unlockCalls(adapter).filter((c) => c === 'unlock:HOURS_10').length
    expect(tries()).toBe(1)
    clock.advance(30 * S - STEAM_DRAIN_MS - 1)
    expect(tries()).toBe(1)
    clock.advance(1)
    expect(tries()).toBe(2)
    clock.advance(5 * MIN)
    expect(tries()).toBe(3)
    clock.advance(30 * MIN)
    expect(tries()).toBe(4)
    expect(svc.status().reason).toBeNull()
    clock.advance(30 * MIN) // 4th failure waited 30 min; the 5th attempt follows
    expect(tries()).toBe(5)
    expect(svc.status().reason).toContain('not published?')
    const t0 = tries()
    clock.advance(4 * MIN)
    expect(tries()).toBe(t0) // only on the 5-minute tick now
    clock.advance(2 * MIN)
    expect(tries()).toBeGreaterThan(t0)
    expect(svc.status().reason).toContain('not published?')

    adapter.inject({ unpublished: [] })
    svc.retry()
    clock.advance(0)
    expect(ledger.marked).toContain('HOURS_10')
    expect(svc.status().reason).toBeNull()
  })

  it('an unlock call that throws counts as a failure', () => {
    const { clock, adapter, ledger, svc } = setup()
    ledger.add('HOURS_10', 1)
    const orig = adapter.unlockAchievement.bind(adapter)
    let boom = true
    let tries = 0
    adapter.unlockAchievement = (k) => {
      tries++
      if (boom) throw new Error('native')
      return orig(k)
    }
    svc.start()
    clock.advance(0)
    expect(ledger.marked).toEqual([])
    expect(ledger.records.get('HOURS_10')?.steamSyncedAt).toBeNull()
    expect(tries).toBe(1)
    boom = false
    clock.advance(30 * S)
    expect(ledger.marked).toEqual(['HOURS_10'])
  })
})

describe('STM-03 accepted only after the read-back', () => {
  it('leaves steamSyncedAt null and retries when isAchievementUnlocked stays false', () => {
    const { clock, adapter, ledger, svc } = setup()
    ledger.add('HOURS_10', 1)
    adapter.isAchievementUnlocked = () => false
    svc.start()
    clock.advance(0)
    expect(unlockCalls(adapter)).toHaveLength(1)
    expect(ledger.marked).toEqual([])
    expect(ledger.records.get('HOURS_10')?.steamSyncedAt).toBeNull()
    clock.advance(30 * S)
    expect(unlockCalls(adapter)).toHaveLength(2)
  })
})

describe('ACH-06 / STM-04 reverse reconcile', () => {
  it('adds what Steam reports and the ledger lacks, origin steam, no re-activation', () => {
    const { clock, adapter, ledger, svc } = setup()
    adapter.seedUnlocked('HOURS_100')
    adapter.seedUnlocked('NOT_OURS')
    ledger.add('HOURS_10', 5, 7) // already synced: untouched
    svc.start()
    clock.advance(10 * S)
    const r = ledger.records.get('HOURS_100')
    expect(r).toMatchObject({
      origin: 'steam',
      unlockedAt: clock.t - 10 * S,
      steamSyncedAt: clock.t - 10 * S
    })
    expect(ledger.records.has('NOT_OURS')).toBe(false)
    expect(ledger.records.get('HOURS_10')?.origin).toBe('local')
    expect(unlockCalls(adapter)).toEqual([])
  })
})

describe('STM-05 stats', () => {
  const hwOf = (v: number) => ({ STAT_TOTAL_MIN: v })

  it('writes the high-water when it is above Steam, leaves a higher Steam value alone, and stores', () => {
    const a = setup()
    a.adapter.init()
    a.adapter.setStatInt('STAT_TOTAL_MIN', 100)
    a.ledger.hw = hwOf(120)
    a.svc.start()
    a.clock.advance(0)
    expect(a.adapter.snapshot().stats.STAT_TOTAL_MIN).toBe(120)
    expect(a.adapter.calls).toContain('storeStats')

    const b = setup()
    b.adapter.init()
    b.adapter.setStatInt('STAT_TOTAL_MIN', 150)
    b.ledger.hw = hwOf(120)
    b.svc.start()
    b.clock.advance(MIN)
    expect(b.adapter.snapshot().stats.STAT_TOTAL_MIN).toBe(150)
    expect(b.adapter.calls.filter((c) => c.startsWith('setStat'))).toEqual([
      'setStat:STAT_TOTAL_MIN'
    ])
  })

  it('pushes nothing while the stat read is null, then pushes once it loads', () => {
    const { clock, adapter, ledger, svc } = setup({ failures: { statsUnloaded: true } })
    ledger.hw = hwOf(120)
    svc.start()
    clock.advance(MIN)
    expect(adapter.calls.some((c) => c.startsWith('setStat'))).toBe(false)
    adapter.inject({ statsUnloaded: false })
    clock.advance(5 * MIN)
    expect(adapter.snapshot().stats.STAT_TOTAL_MIN).toBe(120)
  })

  it('storeStats follows an unlock at once; stat stores are at most every 5 minutes and at shutdown', () => {
    const { clock, adapter, ledger, svc } = setup()
    ledger.add('HOURS_10', 1)
    svc.start()
    clock.advance(0)
    const stores = (): number => adapter.calls.filter((c) => c === 'storeStats').length
    expect(stores()).toBe(1)
    ledger.hw = hwOf(10)
    svc.kick()
    clock.advance(STEAM_DRAIN_MS)
    expect(adapter.snapshot().stats.STAT_TOTAL_MIN).toBe(10)
    expect(stores()).toBe(1) // stat change waits for the 5-minute window
    clock.advance(5 * MIN)
    expect(stores()).toBe(2)
    ledger.hw = hwOf(11)
    svc.kick()
    clock.advance(STEAM_DRAIN_MS)
    expect(stores()).toBe(2)
    svc.shutdown()
    expect(stores()).toBe(3)
    expect(adapter.calls.at(-1)).toBe('shutdown')
    expect(clock.timers).toBe(0)
  })

  it('a refused stat write backs off like an unlock and shows the hint after five failures', () => {
    const { clock, adapter, ledger, svc } = setup()
    ledger.hw = hwOf(50)
    let allow = false
    const orig = adapter.setStatInt.bind(adapter)
    adapter.setStatInt = (n, v) => (allow ? orig(n, v) : false)
    svc.start()
    clock.advance(3 * 60 * MIN)
    expect(svc.status().reason).toContain('not published?')
    allow = true
    svc.retry()
    clock.advance(0)
    expect(adapter.snapshot().stats.STAT_TOTAL_MIN).toBe(50)
    expect(svc.status().reason).toBeNull()
  })
})

describe('clock check', () => {
  it('flags skew above 5 minutes at launch and re-checks every 30 minutes', () => {
    const { clock, adapter, svc } = setup({ failures: { clockSkewSec: 301 } })
    svc.start()
    expect(svc.clockSkewed()).toBe(true)
    adapter.inject({ clockSkewSec: 299 })
    clock.advance(29 * MIN)
    expect(svc.clockSkewed()).toBe(true)
    clock.advance(MIN)
    expect(svc.clockSkewed()).toBe(false)
    adapter.inject({ clockSkewSec: -400 })
    clock.advance(30 * MIN)
    expect(svc.clockSkewed()).toBe(true)
  })

  it('stays unskewed while Steam is down', () => {
    const { svc } = setup({ failures: { unavailable: true } })
    svc.start()
    expect(svc.clockSkewed()).toBe(false)
  })
})

describe('status and retry()', () => {
  it('reports kind, app id, language and cloud when up; retry() reconnects at once', () => {
    const { clock, adapter, svc, seen } = setup({ failures: { unavailable: true } })
    svc.start()
    expect(svc.status()).toMatchObject({
      kind: 'mock',
      available: false,
      appId: 480,
      language: null,
      cloud: null
    })
    adapter.inject({ unavailable: false })
    svc.retry()
    clock.advance(0)
    expect(svc.status()).toMatchObject({
      available: true,
      language: 'english',
      cloud: { account: true, app: true }
    })
    expect(seen.length).toBeGreaterThan(1)
    svc.shutdown()
    expect(clock.timers).toBe(0)
  })

  it('a throwing init is treated as unavailable', () => {
    const { adapter, svc } = setup()
    adapter.init = () => {
      throw new Error('x')
    }
    svc.start()
    expect(svc.status().available).toBe(false)
  })
})

describe('stat retry with unreadable stats', () => {
  it('does not spin the drain timer when a due retry cannot read the stat', () => {
    const { clock, adapter, ledger, svc, seen } = setup()
    ledger.hw = { STAT_TOTAL_MIN: 120 }
    const orig = adapter.setStatInt.bind(adapter)
    let fail = true
    adapter.setStatInt = (n, v) => (fail ? ((fail = false), false) : orig(n, v))
    svc.start()
    clock.advance(0)
    adapter.inject({ statsUnloaded: true })
    const before = seen.length
    clock.advance(31 * S)
    expect(seen.length - before).toBeLessThan(10)
  })
  it('keeps the unlock pace while a stat retry is due', () => {
    const { clock, adapter, ledger, svc } = setup()
    ledger.hw = { STAT_TOTAL_MIN: 120 }
    const orig = adapter.setStatInt.bind(adapter)
    let fail = true
    adapter.setStatInt = (n, v) => (fail ? ((fail = false), false) : orig(n, v))
    const times: number[] = []
    const origUnlock = adapter.unlockAchievement.bind(adapter)
    adapter.unlockAchievement = (k) => (times.push(clock.now()), origUnlock(k))
    svc.start()
    clock.advance(25 * S)
    for (const k of ['HOURS_10', 'HOURS_50', 'DAYS_30', 'DAYS_100', 'STREAK_7', 'STREAK_30']) {
      ledger.add(k, 1)
    }
    svc.kick()
    clock.advance(2 * MIN)
    expect(times.length).toBeGreaterThanOrEqual(5)
    for (let i = 1; i < times.length; i++) {
      // queue was 6, 5, 4 at the first three sends (slow pace), then 3 or fewer (normal pace)
      const gap = (times[i] ?? 0) - (times[i - 1] ?? 0)
      expect(gap).toBeGreaterThanOrEqual(i <= 3 ? STEAM_DRAIN_SLOW_MS : STEAM_DRAIN_MS)
    }
  })

  it('does not spin on a capped stat whose high-water entry vanished', () => {
    const { clock, adapter, ledger, svc, seen } = setup()
    ledger.hw = { STAT_TOTAL_MIN: 120 }
    adapter.setStatInt = () => false
    svc.start()
    clock.advance(70 * MIN)
    expect(svc.status().reason).toMatch(/keeps refusing STAT_TOTAL_MIN/)
    ledger.hw = {}
    const before = seen.length
    clock.advance(6 * MIN)
    expect(seen.length - before).toBeLessThan(10)
    expect(svc.status().reason).toBeNull()
  })
})

describe('STM-07 in-game-only definitions', () => {
  it('queues and sends only STREAK_100 while STREAK_1500 is in-game only, then both once the cap lifts', () => {
    const a = setup()
    a.ledger.add('STREAK_1500', 10)
    a.ledger.add('STREAK_100', 20)
    a.adapter.seedUnlocked('STREAK_1500') // would be found if asked: it must not be asked
    a.svc.start()
    expect(a.svc.status().pendingUnlocks).toBe(1)
    a.clock.advance(10 * S)
    expect(unlockCalls(a.adapter)).toEqual(['unlock:STREAK_100'])
    expect(a.adapter.calls).not.toContain('isUnlocked:STREAK_1500')
    expect(a.ledger.records.get('STREAK_1500')?.steamSyncedAt).toBeNull()
    expect(a.ledger.records.get('STREAK_1500')?.unlockedAt).toBe(10)
    expect(a.svc.status().pendingUnlocks).toBe(0)

    const wide: Rules = { ...RULES, steamStreakMaxDays: 10000, steamAchievementCap: 200 }
    const b = setup({}, wide)
    b.ledger.add('STREAK_1500', 10)
    b.svc.start()
    expect(b.svc.status().pendingUnlocks).toBe(1)
    b.clock.advance(10 * S)
    expect(unlockCalls(b.adapter)).toEqual(['unlock:STREAK_1500'])
    expect(b.ledger.marked).toEqual(['STREAK_1500'])
    expect(b.ledger.records.get('STREAK_1500')?.unlockedAt).toBe(10)
    b.clock.advance(10 * MIN)
    expect(unlockCalls(b.adapter)).toHaveLength(1)
  })

  it('counts pendingUnlocks only for onSteam keys', () => {
    const { ledger, svc } = setup({ failures: { unavailable: true } })
    ledger.add('HOURS_10', 1)
    ledger.add('STREAK_2000', 2)
    svc.start()
    expect(svc.status().pendingUnlocks).toBe(1)
  })
})
