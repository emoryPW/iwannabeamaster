// Test-only harness: real Store, Repository (in-memory files) and TimerService behind fake Electron ports.
import { createStore } from '@core/store'
import type { Command, DispatchReply } from '@shared/contract'
import type { EventMap, EventName } from '@shared/ipc'
import { at, makeCtx } from '@shared/testing'
import { MemFs } from '../platform/memFs'
import { open, testLogger } from '../persistence/testkit'
import { createHarness } from '../timer/testing'
import { createCommitGate, createCommitPort, registerIpc, type IpcHandle } from './index'
import type { IpcDeps, IpcEventLike } from './types'

export const APP_URL = 'file:///app/renderer/index.html'
export const goodEvent: IpcEventLike = { senderFrame: { url: APP_URL } }

type Handler = (event: IpcEventLike, req: unknown) => unknown

export async function makeIpcRig(over: Partial<IpcDeps> = {}, opts: { idPrefix?: string } = {}) {
  const fs = new MemFs()
  const clock = { t: at('2026-03-01T10:00') }
  const { repo, loaded } = await open(fs, clock)
  const ctx = makeCtx({ now: clock.t, deviceId: 'dev-a', idPrefix: opts.idPrefix ?? 'ipc-' })
  const store = createStore(loaded.doc, ctx)
  const th = createHarness()
  const handlers = new Map<string, Handler>()
  const calls: string[] = []
  const sent: { ev: string; payload: unknown }[] = []
  const steamCalls: string[] = []
  const shellCalls: string[] = []
  const dialogAnswers = { target: '/exports/out' as string | null, confirm: true }
  const staged = new Map<string, string>()
  const logger = testLogger()
  const wrapped = {
    flushSync: (d?: Parameters<typeof repo.flushSync>[0]) => {
      calls.push('flush')
      return repo.flushSync(d)
    },
    schedule: (d: Parameters<typeof repo.schedule>[0]) => {
      calls.push('schedule')
      repo.schedule(d)
    },
    preDestructiveBackup: () => {
      calls.push('preDestructive')
      return repo.preDestructiveBackup()
    },
    updatePrefs: repo.updatePrefs.bind(repo),
    getPrefs: repo.getPrefs.bind(repo),
    listBackups: repo.listBackups.bind(repo),
    importJsonFile: repo.importJsonFile.bind(repo),
    restoreBackup: repo.restoreBackup.bind(repo),
    exportJson: repo.exportJson.bind(repo),
    exportCsv: repo.exportCsv.bind(repo),
    get isReadonly() {
      return repo.isReadonly
    }
  }
  const commitGate = createCommitGate()
  const port = createCommitPort({ store, repo: wrapped }, commitGate)
  th.setCommit(port)
  const deps: IpcDeps = {
    ipc: {
      handle: (ch, fn) => void handlers.set(ch, fn),
      removeHandler: (ch) => void handlers.delete(ch)
    },
    store,
    timer: th.svc,
    steam: {
      retry: () => void steamCalls.push('retry'),
      status: () => ({
        kind: 'offline',
        available: false,
        reason: null,
        appId: 480,
        pendingUnlocks: 0,
        lastSyncAt: null,
        language: null,
        cloud: null
      })
    },
    repo: wrapped,
    dialogs: {
      pickExportTarget: () => Promise.resolve(dialogAnswers.target),
      confirmDestructive: () => Promise.resolve(dialogAnswers.confirm)
    },
    shell: {
      openPath: (p) => (shellCalls.push(`path:${p}`), Promise.resolve('')),
      openExternal: (u) => (shellCalls.push(`url:${u}`), Promise.resolve())
    },
    window: {
      send: <E extends EventName>(ev: E, payload: EventMap[E]) => void sent.push({ ev, payload }),
      setZoom: (f) => void shellCalls.push(`zoom:${f}`)
    },
    stage: {
      write: (text) => {
        const p = `/tmp/stage-${staged.size}.json`
        staged.set(p, text)
        fs.seed(p, new TextEncoder().encode(text))
        return Promise.resolve(p)
      },
      remove: (p) => {
        staged.delete(p)
        return Promise.resolve()
      }
    },
    logger,
    ctx,
    now: () => clock.t,
    newId: (() => {
      let n = 0
      return () => `notice-${++n}`
    })(),
    edition: 'full',
    isAppUrl: (u) => u === APP_URL,
    paths: { data: '/ud', logs: '/ud/logs', backups: '/ud/backups' },
    commitGate,
    ...over
  }
  const handle: IpcHandle = registerIpc(deps)
  const invoke = (ch: string, req?: unknown, event: IpcEventLike = goodEvent): Promise<unknown> => {
    const h = handlers.get(ch)
    if (!h) throw new Error(`no handler ${ch}`)
    return Promise.resolve(h(event, req))
  }
  const dispatch = (cmd: unknown) => invoke('core:dispatch', cmd) as Promise<DispatchReply>
  const must = async (cmd: Command) => {
    const r = await dispatch(cmd)
    if (!r.ok) throw new Error(`dispatch ${cmd.t} failed: ${r.code}`)
    return r.value
  }
  return {
    fs,
    clock,
    repo,
    store,
    ctx,
    th,
    handlers,
    calls,
    sent,
    steamCalls,
    shellCalls,
    dialogAnswers,
    staged,
    logger,
    deps,
    port,
    handle,
    invoke,
    dispatch,
    must
  }
}

export type IpcRig = Awaited<ReturnType<typeof makeIpcRig>>
