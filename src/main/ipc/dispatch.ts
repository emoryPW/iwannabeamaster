// core:dispatch and core:snapshot (PLAN 4.4): routing, durable flush before the reply, backups before cascades.
import type { CommitSegmentPort } from '../timer/ports'
import { isStoreCommand, mergePatch, type StoreChange } from '@core/store'
import type { Applied, Command, DispatchReply, Snapshot, TimerView } from '@shared/contract'
import { err, ok, type Result } from '@shared/result'
import { parseCommand } from '@shared/schema'
import { safely } from './guard'
import type { Hub, IpcDeps } from './types'

const reply = (applied: Applied | null, timer: TimerView | null = null): DispatchReply =>
  ok({ applied, timer })

/** One Applied from several (a timer commit plus whatever a port committed during the call). */
export function combine(list: readonly Applied[]): Applied | null {
  if (list.length === 0) return null
  const out: Applied = { patch: {}, events: [], durable: false }
  for (const a of list) {
    out.patch = mergePatch(out.patch, a.patch)
    out.events = [...out.events, ...a.events]
    out.durable = out.durable || a.durable
    if (a.summary) out.summary = a.summary
    if (a.undo) out.undo = a.undo
  }
  return out
}

/** Durable results reach the disk before the reply; the rest is scheduled. */
async function persist(hub: Hub, applied: Applied | null): Promise<Result<null>> {
  if (applied === null) return ok(null)
  const { repo, store } = hub.deps
  if (applied.durable) return repo.flushSync(store.toSaveData())
  repo.schedule(store.toSaveData())
  return ok(null)
}

async function dispatchTimer(hub: Hub, cmd: Extract<Command, { t: `timer.${string}` }>) {
  const { store, timer, logger, repo } = hub.deps
  if (cmd.t === 'timer.start' && repo.isReadonly) return err('READONLY')
  const changes: Applied[] = []
  const unsub = store.subscribe((c: StoreChange) => changes.push(c.applied))
  try {
    const r = await timer.handle(cmd, {
      promptAfterSec: store.state().settings.promptAfterHours * 3600
    })
    if (!r.ok) return r
    for (const seg of r.value.committed) {
      const c = store.commitTimerSegment(seg)
      if (!c.ok && c.code !== 'TOO_SHORT') logger.warn('commitTimerSegment failed', c.code)
    }
  } finally {
    unsub()
  }
  const applied = combine(changes)
  const saved = await persist(hub, applied)
  if (!saved.ok) return saved
  const view = timer.view()
  hub.deps.window.send('timer:view', view)
  return reply(applied, view)
}

async function dispatchCommand(hub: Hub, cmd: Command): Promise<DispatchReply> {
  const { store, timer, steam, repo, window } = hub.deps
  if (isStoreCommand(cmd)) {
    if (repo.isReadonly) return err('READONLY')
    if (cmd.t === 'node.delete' && cmd.mode === 'cascade') {
      // Only back up a delete the Store will not reject up front (same checks as its delete handler).
      const n = store.state().nodes.get(cmd.id)
      if (!n || n.deletedAt !== null) return err('NODE_DELETED', { id: cmd.id })
      if (n.parentId === null && (cmd.confirmTitle ?? '').trim() !== n.title)
        return err('CONFIRM_MISMATCH')
      const b = await repo.preDestructiveBackup()
      if (!b.ok) return b
    }
    const reserved = timer.reservedInterval()
    const r = store.execute(cmd, reserved === null ? {} : { timer: reserved })
    if (!r.ok) return r
    const saved = await persist(hub, r.value)
    if (!saved.ok) return saved
    return reply(r.value)
  }
  switch (cmd.t) {
    case 'steam.retry':
      steam.retry()
      window.send('steam:status', steam.status())
      return reply(null)
    case 'prefs.update': {
      const r = await repo.updatePrefs(cmd.patch)
      if (!r.ok) return r
      window.send('core:change', {
        version: store.version(),
        patch: {},
        events: [],
        prefs: r.value
      })
      return reply(null)
    }
    default:
      return dispatchTimer(hub, cmd)
  }
}

/** Runs tasks one at a time: dispatches, imports, restores and exports never interleave. */
export type Serial = <T>(fn: () => Promise<T>) => Promise<T>

export function createSerial(): Serial {
  let tail: Promise<unknown> = Promise.resolve()
  return (fn) => {
    const run = tail.then(fn)
    tail = run.catch(() => undefined)
    return run
  }
}

/** Dispatches run one at a time so a timer commit and the flush that follows it never interleave. */
export function createDispatcher(
  hub: Hub,
  serial: Serial = createSerial()
): (raw: unknown) => Promise<DispatchReply> {
  return (raw) => {
    const parsed = parseCommand(raw)
    if (!parsed.ok) return Promise.resolve(parsed)
    return serial(() => safely(hub.deps, 'core:dispatch', () => dispatchCommand(hub, parsed.value)))
  }
}

/**
 * Counts running data:import / data:restoreBackup tasks. Those never await the timer, so a commit
 * that waits here cannot deadlock; commits made inside a dispatch never wait (heavy is 0 then).
 */
export interface CommitGate {
  run<T>(fn: () => Promise<T>): Promise<T>
  idle(): Promise<void>
}

export function createCommitGate(): CommitGate {
  let heavy = 0
  let waiters: (() => void)[] = []
  return {
    async run(fn) {
      heavy++
      try {
        return await fn()
      } finally {
        if (--heavy === 0) {
          const w = waiters
          waiters = []
          for (const f of w) f()
        }
      }
    },
    async idle() {
      while (heavy > 0) await new Promise<void>((res) => waiters.push(res))
    }
  }
}

/**
 * The TimerService commit hook: commits to the Store and writes the save to disk before the
 * hook resolves, so `timer.json` is only rewritten once the segment is durable and a failed
 * write drives the service's retry (PLAN 6.2).
 */
export function createCommitPort(
  deps: Pick<IpcDeps, 'store' | 'repo'>,
  gate?: CommitGate
): CommitSegmentPort {
  return async (seg) => {
    // Out-of-band commits wait for a running import or restore so they cannot overwrite its doc.
    if (gate) await gate.idle()
    const c = deps.store.commitTimerSegment(seg)
    if (!c.ok) return c.code === 'TOO_SHORT' ? ok(undefined) : c
    const saved = await deps.repo.flushSync(deps.store.toSaveData())
    return saved.ok ? ok(undefined) : saved
  }
}

export function snapshot(hub: Hub): Snapshot {
  const { store, repo, timer, steam, edition } = hub.deps
  return {
    version: store.version(),
    doc: store.toSaveData(),
    prefs: repo.getPrefs(),
    timer: timer.view(),
    steam: steam.status(),
    notices: hub.notices,
    readonly: repo.isReadonly,
    edition
  }
}
