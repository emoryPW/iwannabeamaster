// Heat tiles of the Stats garden (scr/stats 2): every day is the same recessed square. Only the fill
// changes, continuously, from the relative heat; a capped day also carries a dark notch.

export const DEFAULT_UNITS = { h: 'h', min: 'min' }

/** Symbol ids: the empty well, a heat tile, a heat tile with the cap notch. */
export type TileKind = 'zero' | 'heat' | 'cap'
export const tileId = (kind: TileKind, uid = ''): string => `pq-tile-${kind}${uid}`

export const tileKind = (c: { sec: number; clipped?: boolean }): TileKind =>
  !(c.sec > 0) ? 'zero' : c.clipped ? 'cap' : 'heat'

/** "Mon, Oct 5": weekday plus short date for a YYYY-MM-DD day, independent of the host zone. */
export function shortDay(lang: string, day: string): string {
  const [y, m, d] = day.split('-').map(Number)
  return new Intl.DateTimeFormat(lang, {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    timeZone: 'UTC'
  }).format(Date.UTC(y ?? 2000, (m ?? 1) - 1, d ?? 1))
}
