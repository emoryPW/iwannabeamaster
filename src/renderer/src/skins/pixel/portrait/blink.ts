// The blink driver: one shared slow timer sets `html[data-blink]` for a moment every few seconds.
// No CSS animation: an infinite keyframe animation keeps the renderer producing 60 Hz frames at idle.
import { useEffect } from 'react'

const PERIOD_MS = 6000
const CLOSED_MS = 150

let users = 0
let timer: ReturnType<typeof setTimeout> | null = null

function reduced(): boolean {
  const root = document.documentElement
  const s = root.dataset.reduceMotion
  if (s === 'on') return true
  if (s === 'off') return false
  return (
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches
  )
}

function schedule(closed: boolean): void {
  timer = setTimeout(
    () => {
      const root = document.documentElement
      if (closed || document.hidden || reduced()) delete root.dataset.blink
      else root.dataset.blink = ''
      schedule(!closed && 'blink' in root.dataset)
    },
    closed ? CLOSED_MS : PERIOD_MS - CLOSED_MS
  )
}

/** Mount once per blinking figure; the timer runs while any is mounted. */
export function useBlinkDriver(active: boolean): void {
  useEffect(() => {
    if (!active) return
    if (users++ === 0) schedule(false)
    return () => {
      if (--users === 0) {
        if (timer) clearTimeout(timer)
        timer = null
        delete document.documentElement.dataset.blink
      }
    }
  }, [active])
}
