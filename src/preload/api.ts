// The renderer-facing API (PLAN 4.4): exactly invoke, on and ping; nothing of Electron leaks through.
import {
  CHANNEL_NAMES,
  EVENT_NAMES,
  type ChannelName,
  type ChannelReq,
  type ChannelRes,
  type EventName,
  type EventPayload,
  type IwbamApi
} from '@shared/ipc'

/** The part of `ipcRenderer` that the API uses. */
export interface IpcRendererLike {
  invoke(channel: string, ...args: unknown[]): Promise<unknown>
  on(channel: string, listener: (event: unknown, payload: unknown) => void): unknown
  removeListener(channel: string, listener: (event: unknown, payload: unknown) => void): unknown
}

export const PING_CHANNEL = 'app:ping'

export function createApi(ipc: IpcRendererLike): IwbamApi {
  const channels = new Set<string>(CHANNEL_NAMES)
  const events = new Set<string>(EVENT_NAMES)
  return {
    invoke<K extends ChannelName>(ch: K, req: ChannelReq<K>): Promise<ChannelRes<K>> {
      if (!channels.has(ch)) return Promise.reject(new Error(`unknown channel: ${String(ch)}`))
      return ipc.invoke(ch, req) as Promise<ChannelRes<K>>
    },
    on<E extends EventName>(ev: E, cb: (p: EventPayload<E>) => void): () => void {
      if (!events.has(ev)) throw new Error(`unknown event: ${String(ev)}`)
      // The Electron event object never reaches the renderer.
      const listener = (_event: unknown, payload: unknown): void => cb(payload as EventPayload<E>)
      ipc.on(ev, listener)
      return () => void ipc.removeListener(ev, listener)
    },
    ping: () => ipc.invoke(PING_CHANNEL) as Promise<'pong'>
  }
}
