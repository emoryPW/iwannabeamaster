import { useEffect, useState } from 'react'

const QUERY = '(prefers-reduced-motion: reduce)'

function systemPrefers(): boolean {
  try {
    return typeof window !== 'undefined' && window.matchMedia(QUERY).matches
  } catch {
    return false
  }
}

/** True when the player's setting (`pref`) or the OS asks for reduced motion. */
export function useReducedMotion(pref = false): boolean {
  const [system, setSystem] = useState(systemPrefers)
  useEffect(() => {
    let mql: MediaQueryList
    try {
      mql = window.matchMedia(QUERY)
    } catch {
      return undefined
    }
    const on = (): void => setSystem(mql.matches)
    on()
    mql.addEventListener('change', on)
    return () => mql.removeEventListener('change', on)
  }, [])
  return pref || system
}
