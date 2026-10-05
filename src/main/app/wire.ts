// Wires Repository, Store, TimerService, SteamService and IPC (PLAN 4.1, 7.2). Every Electron or OS
// object arrives through `WireDeps`, so the boot, the selftest and the tests run the same code.
import { createStore, type Store } from '@core/store'
import type { Clock } from '@core/timer'
import { RULES } from '@shared/constants'
import { resolveLanguage } from '@shared/i18n/resolveLanguage'
import type { AppNotice } from '@shared/contract'
import type { Logger } from '@shared/result'
import type { SteamAdapter } from '@shared/steam'
import type { Ctx, DocState, Edition, EpochMs, Id } from '@shared/types'
import {
  createCommitGate,
  createCommitPort,
  registerIpc,
  type DialogPort,
  type IpcHandle,
  type IpcMainLike,
  type ShellPort,
  type StagePort,
  type WindowPort
} from '../ipc'
import type { FsPort } from '../platform/fsPort'
import { joinPath } from '../platform/atomic'
import type { Dirs } from '../platform/paths'
import { Repository } from '../persistence'
import { SteamService, type TimerPort as SteamTimers } from '../steam'
import { TimerService, realScheduler, type PowerPort, type Scheduler } from '../timer'
import { createNotificationPort, type MainI18n } from './i18n'

export interface WireDeps {
  fs: FsPort
  dirs: Dirs
  clock: Clock
  adapter: SteamAdapter
  appId: number
  edition: Edition
  deviceName: string
  /** `Intl` locale of the OS, for the language fallback. */
  systemLocale: string
  logger: Logger
  /** Shared with the dialogs; the language is kept current by `refreshLang`. */
  i18n: MainI18n
  ipc: IpcMainLike
  dialogs: DialogPort
  shell: ShellPort
  stage: StagePort
  window: WindowPort
  power: PowerPort
  /** Native notification. */
  showNotification(title: string, body: string): void
  setTitle(title: string | null): void
  setBadge(text: string): void
  isAppUrl(url: string): boolean
  /** `createDemoWorld` output (IWBAM_DEMO, unpackaged only; imported dynamically by index.ts, never here). */
  demoWorld?: DocState
  newId?: () => Id
  scheduler?: Scheduler
  steamTimers?: SteamTimers
  tzOffsetMin?: (at: EpochMs) => number
}

export interface WiredApp {
  store: Store
  repo: Repository
  timer: TimerService
  steam: SteamService
  ipc: IpcHandle
  i18n: MainI18n
  ctx: Ctx
  notices: AppNotice[]
  /** Re-resolves the main-process language from the prefs, Steam and the OS. */
  refreshLang(): void
  /** Timer and save to disk, steam stats: what every quit does. */
  flushAll(): Promise<void>
  dispose(): Promise<void>
}

const hostTz = (at: EpochMs): number => -new Date(at).getTimezoneOffset()

export async function wire(d: WireDeps): Promise<WiredApp> {
  const newId = d.newId ?? ((): Id => crypto.randomUUID())
  const now = (): EpochMs => d.clock.wallNow()
  const tz = d.tzOffsetMin ?? hostTz
  const { repo, loaded } = await Repository.open(d.dirs, { deviceName: d.deviceName }, d.logger, {
    fs: d.fs,
    now,
    newId
  })
  let steamRef: SteamService | null = null
  let ipcRef: IpcHandle | null = null
  let lastStamp = 0
  const world = d.demoWorld ?? null
  const ctx: Ctx = {
    now,
    newId,
    deviceId: world ? world.deviceId : loaded.prefs.deviceId,
    stamp: () => (lastStamp = Math.max(now(), lastStamp + 1)),
    clockSkewed: () => steamRef?.clockSkewed() ?? false,
    tzOffsetMin: tz
  }
  const store = createStore(world ?? loaded.doc, ctx, RULES, { edition: d.edition })

  const { i18n } = d
  const refreshLang = (): void =>
    i18n.setLang(resolveLanguage(repo.getPrefs().language, d.adapter.language(), d.systemLocale))

  const notices: AppNotice[] = [...loaded.notices]
  const notice = (kind: AppNotice['kind'], params: Record<string, string | number>): void => {
    if (ipcRef) ipcRef.publishNotice(kind, params)
    else notices.push({ id: newId(), at: now(), kind, params })
  }

  // A foreign file folded in at write time: the Store adopts it and derives what it implies.
  repo.handlers.onMerged = (doc) => {
    store.adopt(doc)
    store.reconcileDerived()
  }
  repo.handlers.onStorageError = (e) => notice('storage', { message: e.message })
  repo.handlers.onReadonly = (reason) => notice('readonly', { reason })

  store.reconcileDerived()
  if (world) await repo.flushSync(store.toSaveData())
  else repo.schedule(store.toSaveData())
  // Anything that changes the document without a dispatch (Steam reconcile, folds) still gets saved.
  store.subscribe(({ applied }) => {
    if (applied.patch.unlocks?.length || applied.patch.highWater) steamRef?.kick()
    repo.schedule(store.toSaveData())
  })

  const gate = createCommitGate()
  const timer = new TimerService({
    fs: d.fs,
    timerPath: joinPath(d.dirs.userData, 'timer.json'),
    clock: d.clock,
    power: d.power,
    notifications: createNotificationPort({
      i18n,
      refresh: refreshLang,
      show: (title, body) => d.showNotification(title, body),
      nodeTitle: (id) => store.state().nodes.get(id)?.title ?? null,
      muted: () => repo.getPrefs().quiet
    }),
    commitSegment: createCommitPort({ store, repo }, gate),
    skew: { clockSkewed: () => steamRef?.clockSkewed() ?? false },
    guard: store.timerGuard(),
    newId,
    tzOffsetMin: tz,
    scheduler: d.scheduler ?? realScheduler,
    logger: d.logger,
    hooks: {
      onView: (v) => ipcRef?.publishTimerView(v),
      setTitle: (t) => d.setTitle(t),
      setBadge: (t) => d.setBadge(t),
      onNotice: notice
    }
  })

  const steam = new SteamService({
    adapter: d.adapter,
    ledger: store.ledger(),
    now,
    appId: d.appId,
    ...(d.steamTimers ? { timers: d.steamTimers } : {}),
    onChange: (s) => ipcRef?.publishSteamStatus(s)
  })
  steamRef = steam

  const ipc = registerIpc({
    ipc: d.ipc,
    store,
    timer,
    steam,
    repo,
    dialogs: d.dialogs,
    shell: d.shell,
    window: d.window,
    stage: d.stage,
    logger: d.logger,
    ctx,
    now,
    newId,
    edition: d.edition,
    isAppUrl: (u) => d.isAppUrl(u),
    paths: { data: d.dirs.userData, logs: d.dirs.logs, backups: d.dirs.backups },
    commitGate: gate,
    initialNotices: notices
  })
  ipcRef = ipc

  steam.start()
  refreshLang()
  await timer.recover()

  return {
    store,
    repo,
    timer,
    steam,
    ipc,
    i18n,
    ctx,
    notices,
    refreshLang,
    async flushAll() {
      await timer.flush()
      await gate.idle()
      const saved = await repo.flushSync(store.toSaveData())
      if (!saved.ok) d.logger.error('final save failed', saved.code)
      steam.shutdown()
    },
    async dispose() {
      ipc.dispose()
      await timer.dispose()
      steam.shutdown()
    }
  }
}
