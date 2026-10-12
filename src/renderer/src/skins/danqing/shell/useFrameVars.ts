// Frame metrics of the danqing shell (SKINS.md section 6): the layout tier from the window width in CSS px,
// and the `--frame-*` insets published on <html> so toasts, the celebration host and ComboBox placement
// (all outside the grid) never sit under the HUD, the menu column or the bottom bar.
import { useEffect, useSyncExternalStore } from 'react'

export type DqTier = 'full' | 'medium'

/** Windows narrower than this (CSS px) use the medium layout; the minimum window is 960 x 640. */
export const MEDIUM_BELOW = 1180
/** Windows shorter than this (CSS px) use tighter rows. */
export const SHORT_BELOW = 720

export interface DqMetrics {
  hud: number
  bar: number
  menu: number
  gap: number
  /** Height of the meander band along the bottom edge. */
  strip: number
}

/** Row and column sizes in CSS px per layout; `short` is the under-720-high flag. */
export function dqMetrics(tier: DqTier, short: boolean): DqMetrics {
  return {
    hud: short ? 66 : 74,
    bar: short ? 60 : 78,
    menu: tier === 'full' ? 196 : 168,
    gap: 10,
    strip: 8
  }
}

export interface DqInsets {
  top: number
  right: number
  bottom: number
  left: number
}

/** What the HUD row, the menu column and the bottom bar (with the strip) occupy at the window edges. */
export function dqInsets(tier: DqTier, short: boolean): DqInsets {
  const m = dqMetrics(tier, short)
  return {
    top: m.gap + m.hud + m.gap,
    right: m.gap,
    bottom: m.gap + m.bar + m.gap + m.strip,
    left: m.gap + m.menu + m.gap
  }
}

export interface DqLayout {
  tier: DqTier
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
export function useDqLayout(): DqLayout {
  const raw = useSyncExternalStore(subscribe, snapshot, () => 'full|')
  const [t, s] = raw.split('|')
  return { tier: t === 'medium' ? 'medium' : 'full', short: s === 's' }
}

const px = (n: number): string => `${String(n)}px`

/** Writes `--frame-*` and the grid sizes on the root element; removes them on unmount. */
export function useFrameVars(tier: DqTier, short: boolean): DqInsets {
  const insets = dqInsets(tier, short)
  const m = dqMetrics(tier, short)
  const { top, right, bottom, left } = insets
  const { hud, bar, menu } = m
  useEffect(() => {
    const style = document.documentElement.style
    style.setProperty('--frame-top', px(top))
    style.setProperty('--frame-right', px(right))
    style.setProperty('--frame-bottom', px(bottom))
    style.setProperty('--frame-left', px(left))
    style.setProperty('--hud-h', px(hud))
    style.setProperty('--bar-h', px(bar))
    style.setProperty('--dq-menu-w', px(menu))
  }, [top, right, bottom, left, hud, bar, menu])
  useEffect(
    () => () => {
      const style = document.documentElement.style
      for (const k of ['top', 'right', 'bottom', 'left']) style.removeProperty(`--frame-${k}`)
      for (const k of ['--hud-h', '--bar-h', '--dq-menu-w']) style.removeProperty(k)
    },
    []
  )
  return insets
}
