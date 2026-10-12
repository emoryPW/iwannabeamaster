// Day text for the chart readouts.

export const DEFAULT_UNITS = { h: 'h', min: 'min' }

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
