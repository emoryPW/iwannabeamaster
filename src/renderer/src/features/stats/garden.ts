// Layout of the pixel garden (scr/stats 2): pure.
import type { DayKey, Lang } from '@shared/types'
import type { StatsView } from '@shared/views'
import { heatReadings } from '@renderer/skins'

export interface GardenCell {
  i: number
  col: number
  row: number
  day: DayKey
  sec: number
  /** Legacy tier of the core view; kept for compatibility, never drawn. */
  level: 0 | 1 | 2 | 3 | 4
  /** Relative heat 0..1 from the raw seconds. */
  intensity: number
  clipped: boolean
  referenceSec: number
}

export interface GardenLayout {
  cols: number
  cells: GardenCell[]
  months: { col: number; label: string }[]
  best: { day: DayKey; sec: number } | null
}

const MIN_LABEL_GAP = 4

export function gardenLayout(heatmap: StatsView['heatmap'], lang: Lang): GardenLayout {
  const first = heatmap[0]
  const offset = first ? first.weekday - 1 : 0
  const fmt = new Intl.DateTimeFormat(lang, { month: 'short', timeZone: 'UTC' })
  const cells: GardenCell[] = []
  const months: { col: number; label: string }[] = []
  let best: { day: DayKey; sec: number } | null = null
  let lastMonth = ''
  let lastCol = -Infinity
  const heat = heatReadings(heatmap.map((h) => h.sec))
  heatmap.forEach((h, i) => {
    const col = Math.floor((i + offset) / 7)
    const r = heat[i] ?? { intensity: 0, clipped: false, referenceSec: 1800 }
    cells.push({ i, col, row: h.weekday - 1, day: h.day, sec: h.sec, level: h.level, ...r })
    const month = h.day.slice(0, 7)
    if (month !== lastMonth) {
      lastMonth = month
      if (col - lastCol >= MIN_LABEL_GAP) {
        const [y, m] = h.day.split('-').map(Number)
        months.push({ col, label: fmt.format(Date.UTC(y ?? 1970, (m ?? 1) - 1, 1)) })
        lastCol = col
      }
    }
    if (h.sec > 0 && (best === null || h.sec > best.sec)) best = { day: h.day, sec: h.sec }
  })
  const last = cells[cells.length - 1]
  return { cols: last ? last.col + 1 : 0, cells, months, best }
}
