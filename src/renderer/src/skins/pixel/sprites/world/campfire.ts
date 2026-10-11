// Campfire art: logs, flame frames, embers and log layouts (DS 6.3, scr/home 1.1).
import { dotsOnCircle } from '../../../_kit/geometry'
import type { Grid } from '../../../_kit/sprite'

export interface LogRect {
  readonly x: number
  readonly y: number
  readonly w: number
  readonly h: number
  readonly angle: 0 | 45 | 90 | 135
}

export const LOG_W = 12
export const LOG_H = 4

/** A lit log, three tones (orange, red, plum) in a void outline. */
export const LOG_LIT: Grid = ['.KKKKKKKKKK.', 'KOOOOOOOOOOK', 'KRRRRRRRRRRK', '.KPPPPPPPPK.']

/** A ghost log: slate outline only, for days still missing. */
export const LOG_GHOST: Grid = ['.ZZZZZZZZZZ.', 'Z..........Z', 'Z..........Z', '.ZZZZZZZZZZ.']

/** Vertical (90 degree) variants, 4 x 12: the horizontal grids turned on their side. */
const turn = (g: Grid): Grid =>
  Array.from({ length: g[0].length }, (_, x) => g.map((r) => r[x]).join(''))
export const LOG_GHOST_V: Grid = turn(LOG_GHOST)
export const LOG_LIT_V: Grid = turn(LOG_LIT)

const DIAG = 8
function diag(mirror: boolean, lit: boolean): Grid {
  const rows: string[] = []
  for (let y = 0; y < DIAG; y++) {
    let row = ''
    for (let x = 0; x < DIAG; x++) {
      const d = (mirror ? DIAG - 1 - x : x) - y
      const a = Math.abs(d)
      if (a > 2) row += '.'
      else if (a === 2) row += lit ? 'K' : 'Z'
      else row += lit ? (d < 0 ? 'O' : d === 0 ? 'R' : 'P') : '.'
    }
    rows.push(row)
  }
  return rows
}
/** Diagonal 8 x 8 outlines: `\` is 45 degrees, `/` is 135 degrees. */
export const LOG_GHOST_D45: Grid = diag(false, false)
export const LOG_GHOST_D135: Grid = diag(true, false)
export const LOG_LIT_D45: Grid = diag(false, true)
export const LOG_LIT_D135: Grid = diag(true, true)

/** Ghost or lit grid for a log angle. */
export function logGrid(angle: LogRect['angle'], lit: boolean): Grid {
  if (angle === 0) return lit ? LOG_LIT : LOG_GHOST
  if (angle === 90) return lit ? LOG_LIT_V : LOG_GHOST_V
  if (angle === 45) return lit ? LOG_LIT_D45 : LOG_GHOST_D45
  return lit ? LOG_LIT_D135 : LOG_GHOST_D135
}

export const FLAME_W = 22
export const FLAME_H = 30

function flameFrame(f: number): Grid {
  const rows: string[] = []
  const cx = 10.5
  for (let y = 0; y < FLAME_H; y++) {
    const t = (y + (f === 1 ? 1 : 0)) / (FLAME_H - 1)
    // teardrop: narrow tip at the top, widest at 70 percent, round bottom
    const hw =
      t < 0.7
        ? 10 * Math.pow(t / 0.7, 1.35)
        : 10 * Math.sqrt(Math.max(0, 1 - Math.pow((t - 0.7) / 0.31, 2)))
    const sway = f === 0 ? 0 : (f === 1 ? 1 : -1) * Math.round((1 - t) * 2.2)
    const c = cx + sway
    const cells: string[] = []
    for (let x = 0; x < FLAME_W; x++) {
      const d = Math.abs(x - c)
      let ch = '.'
      if (hw >= 0.6 && d <= hw) {
        ch = y > FLAME_H - 3 ? 'R' : d > hw - 1.5 ? 'R' : d > hw * 0.62 || t < 0.3 ? 'O' : 'Y'
        if (t > 0.55 && d <= hw * 0.3 && ch === 'Y') ch = 'W'
      }
      cells.push(ch)
    }
    rows.push(cells.join(''))
  }
  return rows
}

/** Three flame frames; frame 1 (index 0) is also the static base. */
export const FLAME_FRAMES: readonly [Grid, Grid, Grid] = [
  flameFrame(0),
  flameFrame(1),
  flameFrame(2)
]
export const FLAME_BASE: Grid = FLAME_FRAMES[0]

/** Sparse embers around the pit (22 x 12). */
export const EMBERS: Grid = [
  '......Y.........O.....',
  '.O..........Y.........',
  '..........O......Y....',
  '....Y.......O.........',
  '.........Y............',
  '.....O.........O......',
  '......................',
  '..Y.........Y.........',
  '.........O............',
  '.................Y....',
  '......O...............',
  '...............O......'
]

const TIPI: readonly (readonly [number, number])[] = [
  [13, 20],
  [0, 20],
  [26, 20],
  [6, 15],
  [19, 15],
  [13, 10],
  [13, 5]
]

/** Positions (top left, in a 38 x 24 box) of up to 7 lit logs standing as a tipi. */
export function tipiLogs(n: number): readonly LogRect[] {
  const count = Math.max(0, Math.min(7, Math.floor(n)))
  return TIPI.slice(0, count).map(([x, y]) => ({ x, y, w: LOG_W, h: LOG_H, angle: 0 as const }))
}

/** Tangent angle of a slot at (x, y) around the origin, snapped to 0, 45, 90 or 135 degrees. */
export function snapAngle(x: number, y: number): LogRect['angle'] {
  const deg = (Math.atan2(y, x) * 180) / Math.PI + 90
  const k = ((Math.round(deg / 45) % 4) + 4) % 4
  return (k * 45) as LogRect['angle']
}

/** `n` log slots centred on a circle of `radius` around (0, 0); top left corners. */
export function logsOnArc(radius: number, n: number): readonly LogRect[] {
  return dotsOnCircle(radius, n).map((p) => {
    const angle = snapAngle(p.x, p.y)
    const w = angle === 0 ? LOG_W : angle === 90 ? LOG_H : DIAG
    const h = angle === 0 ? LOG_H : angle === 90 ? LOG_W : DIAG
    return { x: p.x - Math.floor(w / 2), y: p.y - Math.floor(h / 2), w, h, angle }
  })
}

/** All 30 ghost or lit slots: 24 on radius 54, then 6 on radius 66. */
export function arcSlots(): readonly LogRect[] {
  return [...logsOnArc(54, 24), ...logsOnArc(66, 6)]
}
