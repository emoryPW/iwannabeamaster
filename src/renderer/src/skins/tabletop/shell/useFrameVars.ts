// Frame metrics of the tabletop shell (SKINS.md section 6): the layout tier from the window width in CSS px,
// and the `--frame-*` insets published on <html> so toasts, the celebration host and ComboBox placement
// (all outside the grid) never sit under the HUD, the menu column or the bottom bar.
import { useEffect, useSyncExternalStore } from 'react'

export type TtTier = 'full' | 'medium'

/** Windows narrower than this (CSS px) use the medium layout; the minimum window is 960 x 640. */
export const MEDIUM_BELOW = 1180
/** Windows shorter than this (CSS px) use tighter rows. */
export const SHORT_BELOW = 720

export interface TtMetrics {
  hud: number
  bar: number
  menu: number
  gap: number
  /** Padding of the table around the book (the walnut rim). */
  pad: number
}

/** Row and column sizes in CSS px per layout; `short` is the under-720-high flag. */
export function ttMetrics(tier: TtTier, short: boolean): TtMetrics {
  return {
    hud: short ? 62 : 72,
    bar: short ? 54 : 64,
    menu: tier === 'full' ? 208 : 172,
    gap: short ? 8 : 10,
    pad: short ? 12 : 14
  }
}

export interface TtInsets {
  top: number
  right: number
  bottom: number
  left: number
}

/** What the HUD row, the menu column and the bottom bar occupy at the window edges. */
export function ttInsets(tier: TtTier, short: boolean): TtInsets {
  const m = ttMetrics(tier, short)
  return {
    top: m.pad + m.hud + m.gap,
    right: m.pad,
    bottom: m.pad + m.bar + m.gap,
    left: m.pad + m.menu + m.gap
  }
}

export interface TtLayout {
  tier: TtTier
  short: boolean
}

function subscribe(cb: () => void): () => void {
  window.addEventListener('resize', cb)
  return () => window.removeEventListener('resize', cb)
}
const snapshot = (): string => {
  const w = window.innerWidth
  const h = window.innerHeight
  // A document without a size (no layout engine) counts as the full layout.
  if (!w || !h) return 'full|'
  return `${w < MEDIUM_BELOW ? 'medium' : 'full'}|${h < SHORT_BELOW ? 's' : ''}`
}

/** The layout of the current window (CSS px, so Electron zoom already counts). */
export function useTtLayout(): TtLayout {
  const raw = useSyncExternalStore(subscribe, snapshot, () => 'full|')
  const [t, s] = raw.split('|')
  return { tier: t === 'medium' ? 'medium' : 'full', short: s === 's' }
}

const px = (n: number): string => `${String(n)}px`

/** Writes `--frame-*` and the grid sizes on the root element; removes them on unmount. */
export function useFrameVars(tier: TtTier, short: boolean): TtInsets {
  const insets = ttInsets(tier, short)
  const m = ttMetrics(tier, short)
  const { top, right, bottom, left } = insets
  const { hud, bar, menu, gap, pad } = m
  useEffect(() => {
    const style = document.documentElement.style
    style.setProperty('--frame-top', px(top))
    style.setProperty('--frame-right', px(right))
    style.setProperty('--frame-bottom', px(bottom))
    style.setProperty('--frame-left', px(left))
    style.setProperty('--hud-h', px(hud))
    style.setProperty('--bar-h', px(bar))
    style.setProperty('--tt-menu-w', px(menu))
    style.setProperty('--tt-gap', px(gap))
    style.setProperty('--tt-pad', px(pad))
  }, [top, right, bottom, left, hud, bar, menu, gap, pad])
  useEffect(
    () => () => {
      const style = document.documentElement.style
      for (const k of ['top', 'right', 'bottom', 'left']) style.removeProperty(`--frame-${k}`)
      for (const k of ['--hud-h', '--bar-h', '--tt-menu-w', '--tt-gap', '--tt-pad'])
        style.removeProperty(k)
    },
    []
  )
  return insets
}
