// The in-memory ApiTransport (PLAN 4.7): the real Store, an in-memory timer driver and stubs for files and Steam.
// It backs demos (`#/…?demo=1`), shots and every component test. Release builds never contain it (main.tsx).
import { isStoreCommand, type Store } from '@core/store'
import type { Clock } from '@core/timer'
import type { Command, DispatchReply, Snapshot } from '@shared/contract'
import type {
  ApiTransport,
  ChangePayload,
  ChannelName,
  ChannelReq,
  ChannelRes,
  EventMap,
  EventName
} from '@shared/ipc'
import { err, ok } from '@shared/result'
import type { SteamStatus } from '@shared/steam'
import type { AppNotice } from '@shared/contract'
import type { Ctx, DevicePrefs } from '@shared/types'
import { DEFAULT_PROMPT_AFTER_HOURS } from '@shared/constants'
import { DEFAULT_COSMETICS } from '@shared/cosmetics'
import { DEFAULT_SKIN } from '@shared/skins'
import { createTimerDriver, type TimerDriver } from './memoryTimer'

/** Release builds must not contain this string: `check:bundle` greps for it. */
export const MEMORY_TRANSPORT_SENTINEL = 'iwbam-sentinel:memory-transport'
const registry = globalThis as { __iwbamSentinels?: string[] }
const sentinels = (registry.__iwbamSentinels ??= [])
if (!sentinels.includes(MEMORY_TRANSPORT_SENTINEL)) sentinels.push(MEMORY_TRANSPORT_SENTINEL)

export function defaultMemoryPrefs(deviceId: string): DevicePrefs {
  return {
    deviceId,
    deviceName: 'Memory',
    language: 'auto',
    theme: 'system',
    uiScale: 1,
    reduceMotion: 'system',
    sound: false,
    volume: 0.8,
    quiet: false,
    resultsMode: 'events',
    lastNodeId: null,
    skin: DEFAULT_SKIN,
    readableText: false,
    flashyOutline: false,
    avatarFace: DEFAULT_COSMETICS.face,
    avatarHair: DEFAULT_COSMETICS.hair,
    avatarSkin: DEFAULT_COSMETICS.skin,
    avatarAccessory: DEFAULT_COSMETICS.accessory,
    avatarHeadwear: 'rank'
  }
}

export interface MemoryTransportOptions {
  store: Store
  clock: Clock
  ctx: Ctx
  prefs?: Partial<DevicePrefs>
  steam?: Partial<SteamStatus>
  edition?: 'full' | 'demo'
  /** Heartbeat of a running timer in ms (demos: 1000); 0 or absent means tests call `tick()`. */
  autoTickMs?: number
}

export interface MemoryTransport extends ApiTransport {
  readonly store: Store
  readonly timer: TimerDriver
  /** One timer heartbeat (tests advance the fake clock, then tick). */
  tick(): void
  prefs(): DevicePrefs
  /** Push an event to the subscribers as main would. */
  emit<E extends EventName>(ev: E, payload: EventMap[E]): void
  dispose(): void
}

const steamStatus = (over: Partial<SteamStatus> | undefined): SteamStatus => ({
  kind: 'mock',
  available: true,
  reason: null,
  appId: 480,
  pendingUnlocks: 0,
  lastSyncAt: null,
  language: null,
  cloud: null,
  ...over
})

export function createMemoryTransport(o: MemoryTransportOptions): MemoryTransport {
  const { store, clock, ctx } = o
  let prefs: DevicePrefs = { ...defaultMemoryPrefs(ctx.deviceId), ...o.prefs }
  let steam = steamStatus(o.steam)
  const notices: AppNotice[] = []
  const handlers: { [E in EventName]: Set<(p: EventMap[E]) => void> } = {
    'core:change': new Set(),
    'timer:view': new Set(),
    'steam:status': new Set(),
    'app:notice': new Set()
  }
  const emit = <E extends EventName>(ev: E, payload: EventMap[E]): void => {
    for (const h of [...handlers[ev]]) h(payload)
  }

  const unsubscribe = store.subscribe(({ version, applied }) => {
    const change: ChangePayload = { version, patch: applied.patch, events: applied.events }
    if (applied.summary) change.summary = applied.summary
    emit('core:change', change)
  })

  const emitPrefs = (): void =>
    emit('core:change', { version: store.version(), patch: {}, events: [], prefs })

  let noticeSeq = 0
  const driver = createTimerDriver({
    clock,
    cfg: () => ({
      promptAfterSec:
        (store.state().settings.promptAfterHours || DEFAULT_PROMPT_AFTER_HOURS) * 3600,
      tzOffsetMin: (at) => ctx.tzOffsetMin(at)
    }),
    newId: () => ctx.newId(),
    guard: store.timerGuard(),
    commit: (segment) => store.commitTimerSegment(segment),
    onView: (view) => emit('timer:view', view),
    onNotify: (kind, params) => {
      if (kind === 'chime') return
      const notice: AppNotice = { id: `n-${++noticeSeq}`, at: clock.wallNow(), kind, params }
      notices.push(notice)
      emit('app:notice', notice)
    }
  })

  let heartbeat: ReturnType<typeof setInterval> | null = null
  if (o.autoTickMs && o.autoTickMs > 0) heartbeat = setInterval(() => driver.tick(), o.autoTickMs)

  function dispatch(cmd: Command): DispatchReply {
    if (isStoreCommand(cmd)) {
      const r = store.execute(cmd, { timer: driver.reserved() ?? undefined })
      return r.ok ? ok({ applied: r.value, timer: null }) : r
    }
    if (cmd.t === 'prefs.update') {
      prefs = { ...prefs, ...cmd.patch }
      emitPrefs()
      return ok({ applied: null, timer: null })
    }
    if (cmd.t === 'steam.retry') {
      steam = { ...steam, lastSyncAt: clock.wallNow() }
      emit('steam:status', steam)
      return ok({ applied: null, timer: null })
    }
    const r = driver.handle(cmd)
    if (!r.ok) return r
    if (cmd.t === 'timer.start' && prefs.lastNodeId !== cmd.nodeId) {
      prefs = { ...prefs, lastNodeId: cmd.nodeId }
      emitPrefs()
    }
    return ok({ applied: r.value.applied, timer: r.value.timer })
  }

  function snapshot(): Snapshot {
    return {
      version: store.version(),
      doc: store.toSaveData(),
      prefs,
      timer: driver.view(),
      steam,
      notices: [...notices],
      readonly: false,
      edition: o.edition ?? 'full'
    }
  }

  return {
    store,
    timer: driver,
    tick: () => driver.tick(),
    prefs: () => prefs,
    emit,
    dispose() {
      unsubscribe()
      if (heartbeat !== null) clearInterval(heartbeat)
      for (const set of Object.values(handlers)) set.clear()
    },
    ping: () => Promise.resolve('pong' as const),
    on(ev, cb) {
      const set = handlers[ev] as Set<typeof cb>
      set.add(cb)
      return () => {
        set.delete(cb)
      }
    },
    invoke<K extends ChannelName>(ch: K, req: ChannelReq<K>): Promise<ChannelRes<K>> {
      return Promise.resolve(route(ch, req) as ChannelRes<K>)
    }
  }

  function route(ch: string, req: unknown): unknown {
    switch (ch) {
      case 'core:dispatch':
        return dispatch(req as Command)
      case 'core:snapshot':
        return snapshot()
      case 'data:export':
        return ok({ path: null })
      case 'data:import':
        return ok({ nodes: 0, sessions: 0, benchmarks: 0, planBlocks: 0 })
      case 'data:backups':
        return ok([])
      case 'data:verify':
        return ok({ checked: store.state().nodes.size + store.state().sessions.size, problems: [] })
      case 'data:restoreBackup':
      case 'system:openPath':
      case 'system:openExternal':
      case 'system:setZoom':
        return ok(null)
      default:
        return err('INTERNAL')
    }
  }
}
