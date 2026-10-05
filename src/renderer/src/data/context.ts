import { createContext, useContext } from 'react'
import type { Core } from './core'

export const CoreContext = createContext<Core | null>(null)

/** The core of the nearest CoreProvider. */
export function useCore(): Core {
  const core = useContext(CoreContext)
  if (!core) throw new Error('useCore needs a CoreProvider')
  return core
}
