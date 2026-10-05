// createStore (PLAN 4.2, 5.9): executes Store commands over a DocState and runs the pipeline after each.
import { getDefinitions } from '@shared/achievements'
import { LIMITS, RULES, type Rules } from '@shared/constants'
import type { Applied, CommittedSegment, DocPatch, StoreCommand } from '@shared/contract'
import { err, ok, type Result } from '@shared/result'
import type { LedgerPort } from '@shared/steam'
import type { Ctx, DocState, EpochMs, Metrics, SaveData, UnlockRecord } from '@shared/types'
import { computeMetrics } from '../progress/metrics'
import { assertNoLoss, mergeSaves, repair } from '../sync'
import { commitTimerSegment as commitSegment } from '../time/sessions'
import { timerGuard } from '../tree/timer'
import { diffPatch, fromSaveData, isDocState, isEmptyPatch, toSaveData } from './doc'
import { HANDLERS, type HCtx, type Planned } from './handlers'
import { runPipeline, type Mutation, type Piped } from './pipeline'
import type { Store, StoreChange, StoreEnv, StoreOptions } from './types'

type Handler = (c: StoreCommand, h: HCtx) => Result<Planned>
const METRICS_BUCKET_MS = 60_000

export function createStore(
  initial: SaveData | DocState,
  ctx: Ctx,
  rules: Rules = RULES,
  opts: StoreOptions = {}
): Store {
  let state: DocState = isDocState(initial) ? initial : fromSaveData(initial)
  let writeSeq = isDocState(initial) ? 0 : initial.writeSeq
  let version = 0
  let cache: { version: number; bucket: number; metrics: Metrics } | null = null
  const listeners = new Set<(c: StoreChange) => void>()
  const limits = LIMITS[opts.edition ?? 'full']
  const tree = { maxDepth: limits.depth, maxMasteries: limits.masteries }
  const defs = getDefinitions(rules)
  const onSteam = new Set(defs.filter((d) => d.onSteam).map((d) => d.key))
  const order = new Map(defs.map((d, i) => [d.key, i]))

  const emit = (applied: Applied): void => {
    version++
    for (const l of [...listeners]) l({ version, applied })
  }

  /** Install a pipeline result as the new document; a change that did nothing is not announced. */
  function install(p: Piped, force = false): Applied {
    if (!force && isEmptyPatch(p.applied.patch) && p.applied.events.length === 0) {
      return { ...p.applied, durable: false }
    }
    state = p.state
    emit(p.applied)
    cache = { version, bucket: Math.floor(ctx.now() / METRICS_BUCKET_MS), metrics: p.metrics }
    return p.applied
  }

  function apply(patch: DocPatch, m: Mutation): Applied {
    return install(runPipeline(state, patch, m, ctx, rules))
  }

  function patchOnly(patch: DocPatch): void {
    state = { ...state, unlocks: new Map(state.unlocks) }
    for (const u of patch.unlocks ?? []) state.unlocks.set(u.key, u)
    cache = null
    emit({ patch, events: [], durable: false })
  }

  const store: Store = {
    rules,
    state: () => state,
    version: () => version,

    execute(cmd: StoreCommand, env: StoreEnv = {}): Result<Applied> {
      if (!Object.hasOwn(HANDLERS, cmd.t)) return err('INVALID_INPUT', { field: 't' })
      const h = HANDLERS[cmd.t] as Handler
      const r = h(cmd, { state, ctx, rules, tree, env })
      if (!r.ok) return r
      const p = r.value
      return ok(
        apply(p.patch, {
          local: true,
          durable: p.durable ?? false,
          ...(p.silentRank ? { silentRank: true } : {}),
          ...(p.added ? { added: p.added } : {}),
          ...(p.summary ? { summary: true } : {}),
          ...(p.celebrate ? { celebrate: true } : {}),
          ...(p.undo ? { undo: p.undo } : {})
        })
      )
    },

    commitTimerSegment(seg: CommittedSegment): Result<Applied> {
      if (state.sessions.has(seg.segmentId)) return ok({ patch: {}, events: [], durable: false })
      const r = commitSegment(state, ctx, seg)
      if (!r.ok) return r
      return ok(
        apply(
          { sessions: [r.value] },
          { local: true, durable: true, added: [r.value.id], summary: true }
        )
      )
    },

    mergeIn(foreign: SaveData): Result<Applied> {
      const local = toSaveData(state, { writeSeq, savedAt: ctx.now() })
      const merged = repair(mergeSaves(local, foreign))
      const guard = assertNoLoss([local, foreign], merged)
      if (!guard.ok) return guard
      const next = fromSaveData(merged)
      const patch = diffPatch(state, next)
      const p = runPipeline(state, patch, { local: false, durable: true }, ctx, rules)
      const clock = Math.max(p.state.clock, merged.clock)
      const piped: Piped = clock === p.state.clock ? p : { ...p, state: { ...p.state, clock } }
      const changed = !isEmptyPatch(p.applied.patch) || clock !== state.clock
      const applied = install(piped, changed)
      return ok(changed ? applied : { ...applied, durable: false })
    },

    reconcileDerived(): Applied {
      return apply({}, { local: false, derivedOnly: true, durable: false })
    },

    adopt(data: SaveData): void {
      const next = fromSaveData(data)
      const patch = diffPatch(state, next)
      state = next
      writeSeq = data.writeSeq
      cache = null
      emit({ patch, events: [], durable: false })
    },

    getMetrics(): Metrics {
      const bucket = Math.floor(ctx.now() / METRICS_BUCKET_MS)
      if (cache && cache.version === version && cache.bucket === bucket) return cache.metrics
      const metrics = computeMetrics(state, ctx.now(), state.settings, rules)
      cache = { version, bucket, metrics }
      return metrics
    },

    ledger(): LedgerPort {
      return {
        pending: () =>
          [...state.unlocks.values()]
            .filter((u) => u.steamSyncedAt === null && onSteam.has(u.key))
            .map((u, i) => ({ u, i }))
            .sort(
              (a, b) =>
                a.u.unlockedAt - b.u.unlockedAt ||
                (order.get(a.u.key) ?? 0) - (order.get(b.u.key) ?? 0) ||
                a.i - b.i
            )
            .map((x) => x.u),
        markSynced: (key, at) => store.markSynced(key, at),
        addFromSteam: (key, at) => store.addFromSteam(key, at),
        highWater: () => ({ ...state.highWater })
      }
    },

    markSynced(key: string, at: EpochMs): void {
      const u = state.unlocks.get(key)
      if (!u || u.steamSyncedAt !== null) return
      patchOnly({ unlocks: [{ ...u, steamSyncedAt: at }] })
    },

    addFromSteam(key: string, at: EpochMs): void {
      const u = state.unlocks.get(key)
      if (u) {
        if (u.steamSyncedAt === null) patchOnly({ unlocks: [{ ...u, steamSyncedAt: at }] })
        return
      }
      const rec: UnlockRecord = {
        key,
        unlockedAt: at,
        metric: defs.find((d) => d.key === key)?.metric ?? '',
        value: 0,
        steamSyncedAt: at,
        origin: 'steam'
      }
      patchOnly({ unlocks: [rec] })
    },

    timerGuard: () => timerGuard(() => state),

    toSaveData(meta = {}): SaveData {
      return toSaveData(state, {
        writeSeq: meta.writeSeq ?? writeSeq,
        savedAt: meta.savedAt ?? ctx.now()
      })
    },

    subscribe(listener: (c: StoreChange) => void): () => void {
      listeners.add(listener)
      return () => {
        listeners.delete(listener)
      }
    }
  }
  return store
}
