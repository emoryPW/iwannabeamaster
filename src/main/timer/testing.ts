// Test-only harness: fake clock, power, scheduler, notifications and an in-memory file system.
import { createFakeClock } from '@core/timer/testing'
import { createSeqIds } from '@shared/ids'
import { err, ok, type Result } from '@shared/result'
import type { CommittedSegment, TimerGuard } from '@shared/contract'
import { MemFs } from '../platform/memFs'
import type { CommitInfo, PowerPort, Scheduler, TimerHooks, TimerNotification } from './ports'
import { TimerService } from './service'

export const TIMER_PATH = '/ud/timer.json'

export function createHarness() {
  const clock = createFakeClock()
  const fs = new MemFs()
  const commits: { seg: CommittedSegment; info: CommitInfo }[] = []
  const notes: TimerNotification[] = []
  const notices: string[] = []
  const logs: string[] = []
  const titles: (string | null)[] = []
  const badges: string[] = []
  const suspendCbs = new Set<() => void>()
  const resumeCbs = new Set<() => void>()
  let blockers = 0
  const intervals = new Set<() => void>()
  const slow = new Set<() => void>()
  const flags = { skewed: false, archived: new Set<string>() }
  const power: PowerPort = {
    onSuspend: (cb) => (suspendCbs.add(cb), () => suspendCbs.delete(cb)),
    onResume: (cb) => (resumeCbs.add(cb), () => resumeCbs.delete(cb)),
    preventSuspension() {
      blockers++
      return () => {
        blockers--
      }
    }
  }
  const scheduler: Scheduler = {
    every(fn, ms) {
      const set = ms === 1000 ? intervals : slow
      set.add(fn)
      return () => set.delete(fn)
    }
  }
  const guard: TimerGuard = {
    canStart: (id) => (flags.archived.has(id) ? err('NODE_ARCHIVED') : ok(undefined))
  }
  const hooks: TimerHooks = {
    setTitle: (t) => titles.push(t),
    setBadge: (b) => badges.push(b),
    onNotice: (k) => notices.push(k)
  }
  let commitImpl: (seg: CommittedSegment, info: CommitInfo) => Promise<Result<void>> = () =>
    Promise.resolve(ok(undefined))
  const ids = createSeqIds('id-')
  const make = (): TimerService =>
    new TimerService({
      fs,
      timerPath: TIMER_PATH,
      clock,
      power,
      notifications: { notify: (n) => notes.push(n) },
      commitSegment: (seg, info) => {
        commits.push({ seg, info })
        return commitImpl(seg, info)
      },
      skew: { clockSkewed: () => flags.skewed },
      guard,
      newId: ids,
      tzOffsetMin: () => 60,
      scheduler,
      logger: {
        debug() {},
        info() {},
        warn: (m, d) => logs.push(m + String(d)),
        error: (m, d) => logs.push(m + String(d))
      },
      hooks
    })
  const svc = make()
  return {
    clock,
    fs,
    commits,
    notes,
    notices,
    logs,
    titles,
    badges,
    flags,
    hooks,
    setCommit(f: typeof commitImpl): void {
      commitImpl = f
    },
    svc,
    make,
    get intervals() {
      return intervals.size
    },
    get blockers() {
      return blockers
    },
    suspend: () => suspendCbs.forEach((f) => f()),
    resume: () => resumeCbs.forEach((f) => f()),
    get retryLoops() {
      return slow.size
    },
    retryTick: () => [...slow].forEach((f) => f()),
    tickN(sec: number): void {
      for (let i = 0; i < sec; i++) {
        clock.advance(1000)
        for (const f of [...intervals]) f()
      }
    }
  }
}
