import { beforeEach, describe, expect, it, vi } from 'vitest'
import { createApi, type IpcRendererLike } from './api'

function fakeIpc() {
  const listeners = new Map<string, Set<(e: unknown, p: unknown) => void>>()
  const invoked: unknown[][] = []
  const ipc: IpcRendererLike = {
    invoke: (ch, ...args) => {
      invoked.push([ch, ...args])
      return Promise.resolve(ch === 'app:ping' ? 'pong' : { ok: true, value: null })
    },
    on: (ch, l) => void (listeners.get(ch) ?? listeners.set(ch, new Set()).get(ch))?.add(l),
    removeListener: (ch, l) => void listeners.get(ch)?.delete(l)
  }
  return { ipc, listeners, invoked }
}

describe('IPC-08 preload API', () => {
  it('exposes exactly invoke, on and ping', () => {
    const api = createApi(fakeIpc().ipc)
    expect(Object.keys(api).sort()).toEqual(['invoke', 'on', 'ping'])
  })

  it('invokes known channels and rejects unknown ones without reaching ipcRenderer', async () => {
    const f = fakeIpc()
    const api = createApi(f.ipc)
    await expect(api.invoke('data:verify', undefined)).resolves.toMatchObject({ ok: true })
    expect(f.invoked).toEqual([['data:verify', undefined]])
    await expect(
      (api.invoke as (c: string, r: unknown) => Promise<unknown>)('app:evil', 1)
    ).rejects.toThrow('unknown channel')
    expect(f.invoked).toHaveLength(1)
    await expect(api.ping()).resolves.toBe('pong')
  })

  it('subscribes with the payload only and unsubscribes', () => {
    const f = fakeIpc()
    const api = createApi(f.ipc)
    const seen: unknown[] = []
    const off = api.on('timer:view', (p) => seen.push(p))
    for (const l of f.listeners.get('timer:view') ?? []) l({ sender: 'secret' }, { kind: 'idle' })
    expect(seen).toEqual([{ kind: 'idle' }])
    off()
    expect(f.listeners.get('timer:view')?.size).toBe(0)
    expect(() =>
      (api.on as (e: string, c: () => void) => unknown)('nope', () => undefined)
    ).toThrow('unknown event')
  })
})

describe('IPC-09 preload entry', () => {
  beforeEach(() => vi.resetModules())
  it('exposes the API as window.iwbam through contextBridge', async () => {
    const exposeInMainWorld = vi.fn()
    vi.doMock('electron', () => ({
      contextBridge: { exposeInMainWorld },
      ipcRenderer: { invoke: vi.fn(), on: vi.fn(), removeListener: vi.fn() }
    }))
    await import('./index')
    expect(exposeInMainWorld).toHaveBeenCalledTimes(1)
    const [name, api] = exposeInMainWorld.mock.calls[0] as [string, object]
    expect(name).toBe('iwbam')
    expect(Object.keys(api).sort()).toEqual(['invoke', 'on', 'ping'])
  })
})
