// Frame insets of the pixel shell (scr/shell 0.1, SK 6): published as CSS variables on <html> so
// toasts, the celebration host, ComboBox and Tooltip placement (all outside the stage) read them.
import { useEffect, useSyncExternalStore } from 'react'
import type { Tier } from '../../_kit/grain'

export interface FrameInsets {
  top: number
  right: number
  bottom: number
  left: number
}

/** Insets in art px per tier (scr/shell 0.1 and 1.3); `short` is the under-280-high flag. */
export function frameInsets(tier: Tier, short: boolean): FrameInsets {
  let top = 52
  let bottom = 52
  let left = 112
  if (tier === 'compact') left = 40
  if (tier === 'tight') {
    left = 0
    top = 56 // HUD 24 + the 20 art px icon row
    bottom = 36 // bar 28 + 4 + 4
  }
  if (short) {
    top = tier === 'tight' ? 56 : 44
    bottom = tier === 'tight' ? 36 : 40
  }
  return { top, right: 4, bottom, left }
}

const art = (n: number): string => `calc(${String(n)} * var(--px))`

/** Writes `--frame-*`, `--hud-h` and `--bar-h` on the root element; removes them on unmount. */
export function useFrameVars(tier: Tier, short: boolean): FrameInsets {
  const insets = frameInsets(tier, short)
  const { top, right, bottom, left } = insets
  useEffect(() => {
    const style = document.documentElement.style
    style.setProperty('--frame-top', art(top))
    style.setProperty('--frame-right', art(right))
    style.setProperty('--frame-bottom', art(bottom))
    style.setProperty('--frame-left', art(left))
    style.setProperty('--hud-h', art(top))
    style.setProperty('--bar-h', art(bottom))
  }, [top, right, bottom, left])
  useEffect(
    () => () => {
      const style = document.documentElement.style
      for (const k of ['top', 'right', 'bottom', 'left']) style.removeProperty(`--frame-${k}`)
      style.removeProperty('--hud-h')
      style.removeProperty('--bar-h')
    },
    []
  )
  return insets
}

export interface LayoutState {
  tier: Tier
  short: boolean
}

function subscribe(cb: () => void): () => void {
  const mo = new MutationObserver(cb)
  mo.observe(document.documentElement, {
    attributes: true,
    attributeFilter: ['data-tier', 'data-short']
  })
  return () => mo.disconnect()
}
const snapshot = (): string => {
  const d = document.documentElement.dataset
  return `${d.tier ?? ''}|${d.short === undefined ? '' : 's'}`
}

/** The tier the grain engine wrote on <html> (`full` when nothing is written, as in jsdom). */
export function useLayoutTier(): LayoutState {
  const raw = useSyncExternalStore(subscribe, snapshot, () => '|')
  const [t, s] = raw.split('|')
  const tier: Tier = t === 'medium' || t === 'compact' || t === 'tight' ? t : 'full'
  return { tier, short: s === 's' }
}
