// Transports for dev and demo (PLAN 4.7): the demo world, or an empty document. main.tsx imports this module
// dynamically and only when `!__RELEASE__`, so release bundles drop it and everything it pulls in.
import { createDemoWorld } from '@core/demo'
import { createStore } from '@core/store'
import { hostTzOffsetMin } from '@core/time'
import { RULES } from '@shared/constants'
import { getEdition } from '@shared/buildInfo'
import { emptyDocState } from '@shared/testing'
import type { Skin } from '@shared/skins'
import type { DevicePrefs, Lang } from '@shared/types'
import { createClockCtx, realClock, shiftedClock } from './clockCtx'
import { createMemoryTransport, type MemoryTransport } from './memoryTransport'

export interface DevTransportOptions {
  /** Seed the demo world (`demo=1`) instead of an empty document. */
  demo: boolean
  /** An empty document that skips onboarding (`empty=1`, shot tool). */
  firstRunDone?: boolean
  lang?: Lang
  theme?: DevicePrefs['theme']
  /** Language preference stored in the prefs ('auto' when the hash named none). */
  language?: DevicePrefs['language']
  /** Skin to write into the dev prefs. */
  skin?: Skin
  /** Readable text mode for the dev prefs. */
  readableText?: boolean
  /** Flashy outlines for the dev prefs. */
  flashyOutline?: boolean
  /** ISO timestamp for the demo clock start (e.g. `2026-10-05T14:20:00Z`). */
  now?: string
  /** Timezone offset in minutes east of UTC. */
  tz?: number
}

export function createDevTransport(o: DevTransportOptions): MemoryTransport {
  // Build the clock: use a shifted clock when `now` is provided, else the real clock.
  const base = realClock()
  const clock = o.now != null ? shiftedClock(base, new Date(o.now).getTime()) : base
  const now = clock.wallNow()
  const tzOffsetMin = o.tz != null ? o.tz : hostTzOffsetMin(now)
  const world = o.demo
    ? createDemoWorld({
        lang: o.lang ?? 'en',
        now,
        scale: 'normal',
        tzOffsetMin
      })
    : emptyDocState({ deviceId: 'dev-local', clock: now })
  if (o.firstRunDone && !o.demo) world.marks.firstRunDone = now
  const ctx = createClockCtx(clock, {
    deviceId: world.deviceId,
    tzOffsetMin: o.tz != null ? o.tz : hostTzOffsetMin,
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
      ...(o.skin ? { skin: o.skin } : {}),
      ...(o.readableText != null ? { readableText: o.readableText } : {}),
      ...(o.flashyOutline != null ? { flashyOutline: o.flashyOutline } : {}),
      deviceName: o.demo ? 'Demo' : 'Dev'
    },
    autoTickMs: 1000
  })
}
