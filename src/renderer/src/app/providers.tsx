// CoreProvider: owns the renderer core for one transport and renders its children once the snapshot is in.
import { useEffect, useMemo } from 'react'
import { useStore } from 'zustand'
import type { Snapshot } from '@shared/contract'
import type { ApiTransport } from '@shared/ipc'
import type { EpochMs } from '@shared/types'
import { CoreContext } from '@renderer/data/context'
import { createCore, type Core } from '@renderer/data/core'

export interface CoreProviderProps {
  transport: ApiTransport
  /** A snapshot to start from, so the first render is already ready (tests, demos). */
  initial?: Snapshot
  /** Shown until the first snapshot arrives. */
  fallback?: React.ReactNode
  /** Injected clock and zone (tests, demos); the real clock and host zone by default. */
  now?: () => EpochMs
  tzOffsetMin?: (at: EpochMs) => number
  children?: React.ReactNode
}

export function CoreProvider({
  transport,
  initial,
  fallback = null,
  now,
  tzOffsetMin,
  children
}: CoreProviderProps): React.JSX.Element {
  const core = useMemo<Core>(
    () => {
      const c = createCore({
        transport,
        ...(now ? { now } : {}),
        ...(tzOffsetMin ? { tzOffsetMin } : {})
      })
      if (initial) c.hydrate(initial)
      return c
    },
    // The clock, zone and initial snapshot are fixed for the life of a transport.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [transport]
  )
  const ready = useStore(core.mirror, (s) => s.ready)
  useEffect(() => {
    let cancelled = false
    // The first snapshot can fail (main not ready); retry with backoff until it lands.
    const attempt = async (n: number): Promise<void> => {
      await (n === 0 ? core.load() : core.resync())
      if (cancelled || core.mirror.getState().ready) return
      await new Promise((r) => setTimeout(r, Math.min(5000, 250 * 2 ** n)))
      if (!cancelled) await attempt(n + 1)
    }
    void attempt(0)
    return () => {
      cancelled = true
      core.dispose()
    }
  }, [core])
  return <CoreContext.Provider value={core}>{ready ? children : fallback}</CoreContext.Provider>
}
