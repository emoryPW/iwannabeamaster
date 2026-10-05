// IPC (T15a): registers the typed channels of PLAN 4.4 and broadcasts the events.
import type { AppNotice, TimerView } from '@shared/contract'
import { CHANNEL_NAMES, type ChannelName } from '@shared/ipc'
import type { SteamStatus } from '@shared/steam'
import { err } from '@shared/result'
import { z } from 'zod'
import { dataBackups, dataExport, dataImport, dataRestore, dataVerify } from './data'
import { createCommitGate, createDispatcher, createSerial, snapshot } from './dispatch'
import { badSender, safely, senderOk } from './guard'
import { openExternal, openPath, setZoom } from './system'
import type { Hub, IpcDeps, IpcEventLike } from './types'

export { appUrlMatcher } from './guard'
export { combine, createCommitGate, createCommitPort } from './dispatch'
export type { CommitGate } from './dispatch'
export { EXTERNAL_HOSTS, isAllowedExternal } from './system'
export type * from './types'

const MAX_NOTICES = 20

export interface IpcHandle {
  dispose(): void
  /** For the TimerService `onView` hook and the SteamService status emitter. */
  publishTimerView(view: TimerView): void
  publishSteamStatus(status: SteamStatus): void
  publishNotice(kind: AppNotice['kind'], params: Record<string, string | number>): void
}

export const PING_CHANNEL = 'app:ping'

export function registerIpc(deps: IpcDeps): IpcHandle {
  const notices: AppNotice[] = [...(deps.initialNotices ?? [])]
  const hub: Hub = {
    deps,
    notices,
    notice(kind, params) {
      const n: AppNotice = { id: deps.newId(), at: deps.now(), kind, params }
      notices.push(n)
      if (notices.length > MAX_NOTICES) notices.splice(0, notices.length - MAX_NOTICES)
      deps.window.send('app:notice', n)
    }
  }
  const serial = createSerial()
  const gate = deps.commitGate ?? createCommitGate()
  const dispatch = createDispatcher(hub, serial)
  const NoReq = z.undefined()
  const noReq = <T>(req: unknown, fn: () => T): T | ReturnType<typeof err> =>
    NoReq.safeParse(req).success ? fn() : err('INVALID_INPUT')

  const handlers: Record<ChannelName, (req: unknown) => unknown> = {
    'core:dispatch': (req) => dispatch(req),
    'core:snapshot': (req) =>
      NoReq.safeParse(req).success
        ? Promise.resolve(snapshot(hub))
        : Promise.reject(new Error('invalid snapshot request')),
    'data:export': (req) => serial(() => safely(deps, 'data:export', () => dataExport(hub, req))),
    'data:import': (req) =>
      serial(() => gate.run(() => safely(deps, 'data:import', () => dataImport(hub, req)))),
    'data:backups': (req) =>
      Promise.resolve(noReq(req, () => safely(deps, 'data:backups', () => dataBackups(hub)))),
    'data:restoreBackup': (req) =>
      serial(() => gate.run(() => safely(deps, 'data:restoreBackup', () => dataRestore(hub, req)))),
    'data:verify': (req) =>
      Promise.resolve(noReq(req, () => safely(deps, 'data:verify', () => dataVerify(hub)))),
    'system:openPath': (req) => safely(deps, 'system:openPath', () => openPath(hub, req)),
    'system:openExternal': (req) =>
      safely(deps, 'system:openExternal', () => openExternal(hub, req)),
    'system:setZoom': (req) => safely(deps, 'system:setZoom', () => setZoom(hub, req))
  }

  const guarded =
    (name: string, fn: (req: unknown) => unknown) =>
    (event: IpcEventLike, req: unknown): unknown => {
      if (!senderOk(event, deps)) {
        deps.logger.warn(`ipc ${name} rejected: untrusted sender`)
        if (name === 'core:snapshot' || name === PING_CHANNEL)
          return Promise.reject(new Error('untrusted sender'))
        return Promise.resolve(badSender())
      }
      return fn(req)
    }

  for (const ch of CHANNEL_NAMES) deps.ipc.handle(ch, guarded(ch, handlers[ch]))
  deps.ipc.handle(
    PING_CHANNEL,
    guarded(PING_CHANNEL, () => 'pong')
  )

  const unsubscribe = deps.store.subscribe(({ version, applied }) => {
    deps.window.send('core:change', {
      version,
      patch: applied.patch,
      events: applied.events,
      ...(applied.summary ? { summary: applied.summary } : {})
    })
  })

  return {
    dispose() {
      unsubscribe()
      for (const ch of [...CHANNEL_NAMES, PING_CHANNEL]) deps.ipc.removeHandler(ch)
    },
    publishTimerView: (v) => deps.window.send('timer:view', v),
    publishSteamStatus: (s) => deps.window.send('steam:status', s),
    publishNotice: (k, p) => hub.notice(k, p)
  }
}
