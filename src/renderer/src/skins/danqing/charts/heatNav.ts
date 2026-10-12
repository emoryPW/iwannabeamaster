// Keyboard navigation of the wash grid (one tab stop, arrows move the active day): pure.

/** Next cell index for a key, or null when the key is not a garden key. Cells run in day order. */
export function heatKey(key: string, i: number, count: number): number | null {
  const step: Record<string, number> = {
    ArrowLeft: -7,
    ArrowRight: 7,
    ArrowUp: -1,
    ArrowDown: 1,
    PageUp: -28,
    PageDown: 28
  }
  if (count <= 0) return null
  if (key === 'Home') return 0
  if (key === 'End') return count - 1
  const d = step[key]
  return d === undefined ? null : Math.max(0, Math.min(count - 1, i + d))
}

/** The scrollLeft that brings [left, left + width) fully into a strip of `view` px, moving as little as possible. */
export function scrollTarget(scroll: number, view: number, left: number, width: number): number {
  if (left < scroll) return Math.max(0, left - width)
  if (left + width > scroll + view) return left + width * 2 - view
  return scroll
}
