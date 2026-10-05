// The renderer core: one transport, one mirror, one dispatch. Created by CoreProvider (app/providers.tsx).
import { err } from '@shared/result'
import type { ChangeSummary, Command, DispatchReply, DomainEvent, Snapshot } from '@shared/contract'
import type { ApiTransport, ChangePayload } from '@shared/ipc'
import type { Ctx, DayKey, EpochMs, Id } from '@shared/types'
import { dayKey, hostTzOffsetMin } from '@core/time'
import { MAX_NOTICES, applyChange, createMirror, snapshotState, type Mirror } from './mirror'
import { startDayRollover, type Rollover } from './rollover'

export interface ChangeBatch {
  version: number
  events: DomainEvent[]
  summary: ChangeSummary | undefined
}

export interface CoreOptions {
  transport: ApiTransport
  now?: () => EpochMs
  tzOffsetMin?: (at: EpochMs) => number
  newId?: () => Id
  setTimer?: (fn: () => void, ms: number) => unknown
  clearTimer?: (handle: unknown) => void
}

export interface Core {
  readonly mirror: Mirror
  readonly transport: ApiTransport
  /** The Ctx the view builders take: the injected clock, the host zone, the mirror's device id. */
  readonly ctx: Ctx
  /** Applies a snapshot synchronously (tests and the first paint); `load()` then skips the fetch. */
  hydrate(snap: Snapshot): void
  /** Subscribes, fetches the snapshot (unless hydrated), starts the day-rollover timer. Resolves when ready. */
  load(): Promise<void>
  /** Fetches a fresh snapshot (also what a version gap triggers). */
  resync(): Promise<void>
  dispatch(cmd: Command): Promise<DispatchReply>
  /** Domain events and the summary of every change that arrives (not those of a duplicate). */
  onChange(cb: (batch: ChangeBatch) => void): () => void
  dismissNotice(id: string): void
  dispose(): void
}

export function createCore(opts: CoreOptions): Core {
  const { transport } = opts
  const now = opts.now ?? ((): EpochMs => Date.now())
  const tz = opts.tzOffsetMin ?? hostTzOffsetMin
  const mirror = createMirror()
  const listeners = new Set<(b: ChangeBatch) => void>()
  const unsubs: (() => void)[] = []
  let rollover: Rollover | null = null
  let syncing: Promise<void> | null = null
  let buffer: ChangePayload[] = []
  let loaded = false
  let disposed = false
  let generation = 0
  let lastStamp = 0

  const ctx: Ctx = {
    now,
    newId: opts.newId ?? ((): Id => globalThis.crypto.randomUUID()),
    get deviceId() {
      return mirror.getState().doc.deviceId
    },
    stamp: () => {
      lastStamp = Math.max(now(), lastStamp + 1)
      return lastStamp
    },
    clockSkewed: () => false,
    tzOffsetMin: tz
  }

  const announce = (p: ChangePayload): void => {
    if (p.events.length === 0 && !p.summary) return
    const batch: ChangeBatch = { version: p.version, events: p.events, summary: p.summary }
    for (const l of [...listeners]) l(batch)
  }

  const handleChange = (p: ChangePayload): void => {
    if (disposed) return
    if (syncing || !loaded) {
      buffer.push(p)
      return
    }
    const outcome = applyChange(mirror, p)
    if (outcome === 'applied') {
      announce(p)
      // A day-start change moves the practice day.
      rollover?.refresh()
    } else if (outcome === 'gap') {
      announce(p)
      void resync()
    }
  }

  /** Replay what arrived while syncing; versions already inside the snapshot are skipped as stale. */
  const flush = (): void => {
    const queued = buffer
    buffer = []
    for (const c of queued) {
      if (applyChange(mirror, c) === 'applied') announce(c)
    }
  }

  const dayNow = (state: ReturnType<Mirror['getState']>): DayKey => {
    const t = now()
    return dayKey(t, tz(t), state.doc.settings.dayStartHour)
  }

  function resync(): Promise<void> {
    if (syncing) return syncing
    const run = async (): Promise<void> => {
      const snap = await transport.invoke('core:snapshot', undefined)
      if (disposed) return
      const prev = mirror.getState()
      mirror.setState({
        ...snapshotState(snap),
        today: dayNow({ ...prev, ...snapshotState(snap) }),
        // Notices that arrived as events and are not in the snapshot yet stay.
        notices: mergeNotices(snap.notices, prev.notices),
        epoch: prev.epoch + 1
      })
      loaded = true
      rollover?.refresh()
    }
    const p = run()
      .catch(() => undefined)
      .finally(() => {
        syncing = null
        flush()
      })
    syncing = p
    return p
  }

  return {
    mirror,
    transport,
    ctx,
    hydrate(snap) {
      const prev = mirror.getState()
      const next = snapshotState(snap)
      mirror.setState({ ...next, today: dayNow({ ...prev, ...next }), epoch: prev.epoch + 1 })
    },
    async load() {
      // Reloadable: React StrictMode runs mount, cleanup (dispose), mount again.
      const mine = ++generation
      disposed = false
      unsubs.push(
        transport.on('core:change', handleChange),
        transport.on('timer:view', (timer) => mirror.setState({ timer })),
        transport.on('steam:status', (steam) => mirror.setState({ steam })),
        transport.on('app:notice', (n) =>
          mirror.setState((s) => ({ notices: mergeNotices(s.notices, [n]) }))
        )
      )
      if (mirror.getState().ready) {
        loaded = true
        flush()
      } else await resync()
      if (disposed || mine !== generation) return
      const day = (): DayKey => rollover?.today() ?? mirror.getState().today
      rollover = startDayRollover({
        now,
        tzOffsetMin: tz,
        dayStartHour: () => mirror.getState().doc.settings.dayStartHour,
        onChange: (today) => mirror.setState({ today }),
        ...(opts.setTimer ? { setTimer: opts.setTimer } : {}),
        ...(opts.clearTimer ? { clearTimer: opts.clearTimer } : {})
      })
      mirror.setState({ today: day() })
      if (typeof document !== 'undefined') {
        const onVisible = (): void => {
          if (!document.hidden) rollover?.refresh()
        }
        document.addEventListener('visibilitychange', onVisible)
        unsubs.push(() => document.removeEventListener('visibilitychange', onVisible))
      }
      if (typeof window !== 'undefined') {
        // Timers pause while the machine sleeps; re-read the day on focus and when the network returns.
        const onWake = (): void => rollover?.refresh()
        window.addEventListener('focus', onWake)
        window.addEventListener('online', onWake)
        unsubs.push(() => {
          window.removeEventListener('focus', onWake)
          window.removeEventListener('online', onWake)
        })
      }
    },
    resync,
    async dispatch(cmd) {
      let reply: DispatchReply
      try {
        reply = await transport.invoke('core:dispatch', cmd)
      } catch {
        return err('INTERNAL')
      }
      if (reply.ok && reply.value.timer) mirror.setState({ timer: reply.value.timer })
      return reply
    },
    onChange(cb) {
      listeners.add(cb)
      return () => {
        listeners.delete(cb)
      }
    },
    dismissNotice(id) {
      mirror.setState((s) => ({ notices: s.notices.filter((n) => n.id !== id) }))
    },
    dispose() {
      disposed = true
      rollover?.stop()
      rollover = null
      for (const u of unsubs.splice(0)) u()
    }
  }
}

function mergeNotices<T extends { id: string }>(base: T[], extra: T[]): T[] {
  const seen = new Set(base.map((n) => n.id))
  return [...base, ...extra.filter((n) => !seen.has(n.id))].slice(-MAX_NOTICES)
}
