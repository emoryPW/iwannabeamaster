// Transports for dev and demo (PLAN 4.7): the demo world, or an empty document. main.tsx imports this module
// dynamically and only when `!__RELEASE__`, so release bundles drop it and everything it pulls in.
import { createDemoWorld } from '@core/demo'
import { createStore } from '@core/store'
import { hostTzOffsetMin } from '@core/time'
import { RULES } from '@shared/constants'
import { getEdition } from '@shared/buildInfo'
import { emptyDocState } from '@shared/testing'
import type { DevicePrefs, Lang } from '@shared/types'
import { createClockCtx, realClock } from './clockCtx'
import { createMemoryTransport, type MemoryTransport } from './memoryTransport'

export interface DevTransportOptions {
  /** Seed the demo world (`demo=1`) instead of an empty document. */
  demo: boolean
  lang?: Lang
  theme?: DevicePrefs['theme']
  /** Language preference stored in the prefs ('auto' when the hash named none). */
  language?: DevicePrefs['language']
}

export function createDevTransport(o: DevTransportOptions): MemoryTransport {
  const clock = realClock()
  const now = clock.wallNow()
  const world = o.demo
    ? createDemoWorld({
        lang: o.lang ?? 'en',
        now,
        scale: 'normal',
        tzOffsetMin: hostTzOffsetMin(now)
      })
    : emptyDocState({ deviceId: 'dev-local', clock: now })
  const ctx = createClockCtx(clock, {
    deviceId: world.deviceId,
    tzOffsetMin: hostTzOffsetMin,
    idPrefix: o.demo ? 'demo-live-' : 'local-'
  })
  const store = createStore(world, ctx, RULES, { edition: getEdition() })
  store.reconcileDerived()
  return createMemoryTransport({
    store,
    clock,
    ctx,
    edition: getEdition(),
    prefs: {
      ...(o.language ? { language: o.language } : {}),
      ...(o.theme ? { theme: o.theme } : {}),
      deviceName: o.demo ? 'Demo' : 'Dev'
    },
    autoTickMs: 1000
  })
}
