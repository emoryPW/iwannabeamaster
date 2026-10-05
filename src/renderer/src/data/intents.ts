// UI intent bus: a feature asks another feature's dialog host to open (for example the timer bar opens manual entry).
import { useEffect, useRef } from 'react'
import type { DayKey, Id } from '@shared/types'

export interface IntentMap {
  manualEntry: { nodeId?: Id }
  baselineEntry: { nodeId?: Id }
  benchmarkEditor: { nodeId?: Id; benchmarkId?: Id }
  newMastery: Record<string, never>
  planEditor: { blockId?: Id; nodeId?: Id; day?: DayKey }
}
export type IntentName = keyof IntentMap
export type IntentHandler<K extends IntentName> = (payload: IntentMap[K]) => void

type Registry = { [K in IntentName]?: Set<IntentHandler<K>> }
const registry: Registry = {}

function handlers<K extends IntentName>(name: K): Set<IntentHandler<K>> {
  const set = (registry[name] ??= new Set<IntentHandler<K>>() as Registry[K])
  return set as Set<IntentHandler<K>>
}

/** Calls every registered host; returns how many handled it (0 means no host is mounted). */
export function emitIntent<K extends IntentName>(
  name: K,
  ...payload: IntentMap[K] extends Record<string, never> ? [] : [IntentMap[K]]
): number {
  const set = handlers(name)
  const body: IntentMap[K] = payload[0] ?? {}
  for (const h of [...set]) h(body)
  return set.size
}

/** Registers `handler` while the component is mounted. */
export function useIntent<K extends IntentName>(name: K, handler: IntentHandler<K>): void {
  const ref = useRef(handler)
  useEffect(() => {
    ref.current = handler
  })
  useEffect(() => {
    const set = handlers(name)
    const h: IntentHandler<K> = (p) => ref.current(p)
    set.add(h)
    return () => {
      set.delete(h)
    }
  }, [name])
}
