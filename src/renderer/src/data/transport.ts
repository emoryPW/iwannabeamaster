// The real transport: the preload bridge `window.iwbam` (PLAN 4.4), exposed through contextBridge.
import type { ApiTransport, IwbamApi } from '@shared/ipc'

declare global {
  interface Window {
    iwbam?: Partial<IwbamApi>
  }
}

/** True when the preload bridge is present (its `invoke` is the marker). */
export function hasBridge(w: Window = window): boolean {
  return typeof w.iwbam?.invoke === 'function'
}

/** Wraps `window.iwbam`; throws when the bridge is missing, so callers check `hasBridge()` first. */
export function electronTransport(w: Window = window): ApiTransport {
  if (!hasBridge(w) || typeof w.iwbam?.on !== 'function') {
    throw new Error('window.iwbam is not available')
  }
  const bridge = w.iwbam as IwbamApi
  return {
    invoke: (ch, req) => bridge.invoke(ch, req),
    on: (ev, cb) => bridge.on(ev, cb),
    ping: () => bridge.ping()
  }
}
