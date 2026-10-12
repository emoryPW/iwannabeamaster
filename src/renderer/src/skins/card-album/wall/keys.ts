// Keyboard model and layout maths of the card-album wall (scr/achievements 1.3, 4); the pixel wall's model in CSS px
// instead of art px. Pure except the
// metrics hook at the end; no React state is read during render.
import { useEffect, useState, type RefObject } from 'react'
import type { AchievementSetView } from '@shared/questViews'

export const PAGE = 12
export const MAP_COLS = 20

export type WallTier = 'full' | 'medium' | 'compact' | 'tight'

export const pageCount = (total: number): number => Math.max(1, Math.ceil(total / PAGE))

/** True for the keys the slot grid handles (the caller calls preventDefault on them). */
export const isGridKey = (key: string): boolean =>
  ['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Home', 'End', 'PageUp', 'PageDown'].includes(
    key
  )

/**
 * Target slot index (within the set, not the page) for a key pressed on slot `i`, or null when the
 * key does not move. A move past either end of a page lands on the neighbouring page.
 */
export function gridTarget(
  key: string,
  ctrl: boolean,
  i: number,
  total: number,
  cols: number
): number | null {
  if (total <= 0) return null
  const start = Math.floor(i / PAGE) * PAGE
  const end = Math.min(total, start + PAGE) - 1
  let to: number
  switch (key) {
    case 'ArrowRight':
      to = i + 1
      break
    case 'ArrowLeft':
      to = i - 1
      break
    case 'ArrowDown':
      to = i + cols
      if (to > end) return null
      break
    case 'ArrowUp':
      to = i - cols
      if (to < start) return null
      break
    case 'Home':
      to = ctrl ? 0 : start + Math.floor((i - start) / cols) * cols
      break
    case 'End':
      to = ctrl
        ? total - 1
        : Math.min(end, start + Math.floor((i - start) / cols) * cols + cols - 1)
      break
    case 'PageDown':
      to = i + PAGE
      break
    case 'PageUp':
      to = i - PAGE
      break
    default:
      return null
  }
  to = Math.max(0, Math.min(total - 1, to))
  return to === i ? null : to
}

export interface MapCell {
  key: string
  setId: AchievementSetView['id']
  index: number
  row: number
  col: number
}

/** The collection map: every set starts a new row of `columns` tiles (derived, never hard coded). */
export function mapCells(sets: readonly AchievementSetView[], columns = MAP_COLS): MapCell[] {
  const cells: MapCell[] = []
  let row = 0
  for (const set of sets) {
    set.items.forEach((item, index) => {
      cells.push({
        key: item.key,
        setId: set.id,
        index,
        row: row + Math.floor(index / columns),
        col: index % columns
      })
    })
    row += Math.ceil(set.items.length / columns)
  }
  return cells
}

export const isMapKey = isGridKey

/** Next map cell (index into `cells`) for a key; missing cells are skipped to the nearest one. */
export function mapTarget(
  cells: readonly MapCell[],
  from: number,
  key: string,
  ctrl: boolean
): number | null {
  const cur = cells[from]
  if (!cur || cells.length === 0) return null
  const rows = (r: number): number[] => cells.flatMap((c, i) => (c.row === r ? [i] : []))
  const lastRow = cells[cells.length - 1]?.row ?? 0
  const vertical = (dir: 1 | -1): number | null => {
    for (let r = cur.row + dir; r >= 0 && r <= lastRow; r += dir) {
      const idx = rows(r)
      if (idx.length === 0) continue
      return idx.reduce((best, i) =>
        Math.abs((cells[i]?.col ?? 0) - cur.col) < Math.abs((cells[best]?.col ?? 0) - cur.col)
          ? i
          : best
      )
    }
    return null
  }
  let to: number | null
  switch (key) {
    case 'ArrowRight':
      to = from + 1
      break
    case 'ArrowLeft':
      to = from - 1
      break
    case 'ArrowDown':
      to = vertical(1)
      break
    case 'ArrowUp':
      to = vertical(-1)
      break
    case 'Home':
      to = ctrl ? 0 : (rows(cur.row)[0] ?? from)
      break
    case 'End':
      to = ctrl ? cells.length - 1 : (rows(cur.row).at(-1) ?? from)
      break
    case 'PageDown':
      to = vertical(1)
      break
    case 'PageUp':
      to = vertical(-1)
      break
    default:
      return null
  }
  if (to === null || to < 0 || to >= cells.length || to === from) return null
  return to
}

export interface WallMetrics {
  tier: WallTier
  /** Slot columns of the grid (6 at Full, fewer when the items window is narrower, never under 3). */
  cols: number
  /** The view used when nothing is stored: List under 320 CSS px, else Grid. */
  defaultView: 'grid' | 'list'
}

const FULL: WallMetrics = { tier: 'full', cols: 6, defaultView: 'grid' }

/** Slot width plus gap, in CSS px (the slot is 112 wide, the gap 8). */
const SLOT_STEP = 120
/** The side windows at Full: 224 wide plus the 12 gap. */
const SIDE = 236

/** Pure: the layout tier and the grid columns for a wall `width` CSS px wide. */
export function metricsFor(width: number): WallMetrics {
  if (!Number.isFinite(width) || width <= 0) return FULL
  const tier: WallTier =
    width >= 760 ? 'full' : width >= 520 ? 'medium' : width >= 380 ? 'compact' : 'tight'
  const items = tier === 'full' ? width - SIDE : width
  // the window body has about 40 CSS px of padding and key line
  const cols = Math.max(3, Math.min(6, Math.floor((items - 40 + 8) / SLOT_STEP)))
  return { tier, cols, defaultView: width < 320 ? 'list' : 'grid' }
}

/** Observes the wall's width (CSS px) and returns its layout metrics; Full without a ResizeObserver. */
export function useWallMetrics(ref: RefObject<HTMLElement | null>): WallMetrics {
  const [m, setM] = useState<WallMetrics>(FULL)
  useEffect(() => {
    const el = ref.current
    if (!el || typeof ResizeObserver === 'undefined') return
    const measure = (): void => {
      const next = metricsFor(el.getBoundingClientRect().width)
      setM((prev) =>
        prev.tier === next.tier && prev.cols === next.cols && prev.defaultView === next.defaultView
          ? prev
          : next
      )
    }
    const ro = new ResizeObserver(measure)
    ro.observe(el)
    measure()
    return () => ro.disconnect()
  }, [ref])
  return m
}
