// Card Album illustration subjects: the small original vignette on each collectible card of the achievement wall. Every
// stable achievement id gets its own subject: a traveller's kit for the hours ladder, water scenes for the total-hours
// ladder, ten light sources that cycle along the flame chain, and one drawing for each day, plan and special card.
// Each drawing (wall/subjectArt.ts) is a list of [path, colour code] on a 40 x 40 grid; the colours are CSS custom properties on `.ca-subj`
// (materials in achievements.css), so a locked card back can ghost the same drawing. Static, decorative, no text.

import { SUBJECTS } from './subjectArt'

/** The hours ladder (1 to 10 000 hours), in order. */
const HOURS_ORDER = [
  'boot',
  'pickaxe',
  'rope',
  'compass',
  'telescope',
  'scroll',
  'hammer',
  'lighthouse',
  'banner',
  'eagle',
  'summit',
  'crownstar'
] as const
/** The total-hours ladder, in order. */
const WATER_ORDER = [
  'droplet',
  'ripples',
  'stream',
  'lily',
  'waterfall',
  'river',
  'lakemoon',
  'boat',
  'wave',
  'whale',
  'shell',
  'seasun'
] as const
/** The ten lights, cycled along the flame chain by rung. */
const LIGHT_ORDER = [
  'candle',
  'matchbox',
  'torch',
  'lantern',
  'campfire',
  'brazier',
  'beacon',
  'hearth',
  'bonfire',
  'sunlamp'
] as const

const HOUR_N = [1, 10, 50, 100, 200, 300, 500, 1000, 2500, 5000, 7500, 10000]
const STREAK_N: readonly number[] = (() => {
  const out: number[] = []
  for (let n = 1; n <= 10; n++) out.push(n)
  for (let n = 15; n <= 100; n += 5) out.push(n)
  for (let n = 150; n <= 1000; n += 50) out.push(n)
  out.push(365)
  for (let n = 1500; n <= 10000; n += 500) out.push(n)
  return out.sort((a, b) => a - b)
})()

const BY_KEY: Readonly<Record<string, string>> = {
  DAYS_30: 'moons',
  DAYS_100: 'oak',
  DAYS_365: 'seasons',
  PLAN_FIRST: 'pencilcal',
  PLAN_DAY_KEPT: 'checklist',
  FIRST_WISH: 'wishstar',
  DAY_ONE: 'sunrise',
  DIVIDE_CONQUER: 'fork',
  TO_THE_MINUTE: 'stopwatch',
  NODE_CLEARED: 'flagnode',
  ALL_ACCOUNTED: 'ledger',
  OWN_YARDSTICK: 'ruler',
  BENCHMARK_BEATEN: 'trophy',
  MILESTONE_MAKER: 'signpost',
  DAILY_HOUR: 'sundial',
  DEEP_DIVE: 'anchor',
  REST_WELL: 'moonbed',
  SECRET_FINE_PRINT: 'magnifier',
  SECRET_ROOSTER: 'rooster',
  SECRET_COMEBACK: 'feather',
  SECRET_PIVOT: 'uturn',
  SECRET_WRONG_UNITS: 'scales'
}

function hash(key: string): number {
  let h = 7
  for (let i = 0; i < key.length; i++) h = (h * 31 + key.charCodeAt(i)) >>> 0
  return h
}

/** The subject id of an achievement key: a fixed picture per stable id; an unknown key is chosen by its hash. */
export function subjectOf(key: string): string {
  const fixed = BY_KEY[key]
  if (fixed) return fixed
  const m = /^(HOURS|TOTAL_HOURS|STREAK)_(\d+)$/.exec(key)
  if (m) {
    const n = Number(m[2])
    if (m[1] === 'HOURS') return HOURS_ORDER[Math.max(0, HOUR_N.indexOf(n)) % 12] ?? 'boot'
    if (m[1] === 'TOTAL_HOURS') return WATER_ORDER[Math.max(0, HOUR_N.indexOf(n)) % 12] ?? 'droplet'
    return LIGHT_ORDER[Math.max(0, STREAK_N.indexOf(n)) % LIGHT_ORDER.length] ?? 'candle'
  }
  const names = Object.keys(SUBJECTS)
  return names[hash(key) % names.length] ?? 'candle'
}

/** The card subject of each practice badge, by its emblem icon (no two alike). */
export function badgeSubject(emblem: string | undefined): string | null {
  switch (emblem) {
    case 'glyph.calendar':
      return 'pencilcal'
    case 'glyph.sun':
      return 'sundial'
    case 'glyph.hourglass':
      return 'hourglass'
    case 'ui.check':
      return 'checklist'
    case 'nav.benchmarks':
      return 'banner'
    case 'nav.achievements':
      return 'trophy'
    default:
      return null
  }
}

/** Every subject id (the tests walk them). */
export const SUBJECT_IDS: readonly string[] = Object.keys(SUBJECTS)

/** One subject drawn on its 40 x 40 grid. The colours are `var(--s-*)`; `l` marks are strokes only. */
export function Subject({ id }: { id: string }): React.JSX.Element {
  const marks = SUBJECTS[id] ?? SUBJECTS.candle ?? []
  return (
    <g className="ca-subj" data-subject={id}>
      {marks.map(([d, code], i) =>
        code === 'l' ? (
          <path key={i} d={d} className="ca-subj-line" />
        ) : (
          <path key={i} d={d} className={`ca-subj-fill ca-s-${code}`} />
        )
      )}
    </g>
  )
}
