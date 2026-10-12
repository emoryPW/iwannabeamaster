// Scene backdrop pieces: dithered sky bands, stars, hills, pines and ground.
import { rng } from '../../../../visuals/svg'
import { ditherAt } from '../../../_kit/dither'
import { overlay, type Grid } from '../../../_kit/sprite'

const BANDS = ['K', 'N', 'B', 'P'] as const

/** Four sky bands over `h` rows; each border is three integer rows dithered at 25, 50 and 75 %. */
export function skyBands(w: number, h: number): Grid {
  const edge = (k: number): number => Math.round((k * h) / 4)
  const levels = [0.25, 0.5, 0.75]
  const rows: string[] = []
  for (let y = 0; y < h; y++) {
    let band = 0
    while (band < 3 && y >= edge(band + 1)) band++
    // border rows are the last three of a band, in rising dither level
    const fromEnd = band < 3 ? edge(band + 1) - y : 99
    const level = fromEnd <= 3 ? levels[3 - fromEnd] : 0
    let row = ''
    for (let x = 0; x < w; x++) {
      row += level > 0 && ditherAt(level, x, y) ? BANDS[band + 1] : BANDS[band]
    }
    rows.push(row)
  }
  return rows
}

export interface Star {
  readonly x: number
  readonly y: number
  readonly c: string
}

/** `n` distinct stars in the top 60 % of the sky. */
export function starPixels(seed: number, w: number, h: number, n: number): readonly Star[] {
  const r = rng(seed * 17 + 3)
  const seen = new Set<number>()
  const out: Star[] = []
  const maxY = Math.max(1, Math.floor(h * 0.6))
  let guard = 0
  while (out.length < n && guard++ < n * 20 + 100) {
    const x = Math.floor(r() * w)
    const y = Math.floor(r() * maxY)
    const k = y * w + x
    if (seen.has(k)) continue
    seen.add(k)
    const v = r()
    out.push({ x, y, c: v < 0.6 ? 'S' : v < 0.85 ? 'W' : 'Y' })
  }
  return out
}

/** Top edge of a hill range for each column, between y - 18 and y. */
export function hills(seed: number, w: number, y: number): readonly number[] {
  const r = rng(seed * 13 + 5)
  const p1 = r() * 6.28
  const p2 = r() * 6.28
  const out: number[] = []
  for (let x = 0; x < w; x++) {
    const v = 0.6 * Math.sin(x / 23 + p1) + 0.4 * Math.sin(x / 9 + p2)
    out.push(Math.round(y - 9 - 9 * v))
  }
  return out
}

/** A pine tree 12 x 16. */
export const pine: Grid = [
  '.....KK.....',
  '....KGGK....',
  '...KGGGGK...',
  '....KGGK....',
  '...KGLGGK...',
  '..KGGGGGGK..',
  '.KGGLGGGGGK.',
  '...KGGGGK...',
  '..KGGGLGGK..',
  '.KGGGGGGGGK.',
  'KGGLGGGGGGGK',
  '..KKKGGKKK..',
  '.....KPK....',
  '.....KPK....',
  '.....KPK....',
  '....KKPKK...'
]

/** Ground strip: green fading through teal into ink by dither. */
export function groundDither(w: number, h: number): Grid {
  const rows: string[] = []
  for (let y = 0; y < h; y++) {
    let row = ''
    for (let x = 0; x < w; x++) {
      const t = h <= 1 ? 0 : y / (h - 1)
      const base = t < 0.4 ? 'G' : t < 0.75 ? 'E' : 'I'
      const next = base === 'G' ? 'E' : 'I'
      const edge = (t % 0.35) / 0.35 > 0.5
      row += edge && ditherAt(0.5, x, y) ? next : base
    }
    rows.push(row)
  }
  return rows
}

/** The whole backdrop (sky, stars, hills, ground) as one grid. */
export function composeBackdrop(seed: number, w: number, h: number, stars = 40): Grid {
  // scr/home 1.1: sky 0..70, hills 70..100, ground 100..h
  const skyH = Math.min(70, h)
  const horizon = Math.min(100, h)
  // the sky runs down to the horizon so no transparent band shows behind the hills
  const sky = skyBands(w, horizon).map((row) => row.split(''))
  const rows: string[][] = [...sky]
  const tops = hills(seed, w, horizon).map((t) => Math.max(skyH, t))
  for (const s of starPixels(seed, w, skyH, stars)) rows[s.y][s.x] = s.c
  for (let x = 0; x < w; x++) {
    for (let y = tops[x]; y < horizon; y++) rows[y][x] = (x + y) % 5 === 0 ? 'E' : 'I'
  }
  // three pines standing on the hill line
  const r = rng(seed * 29 + 1)
  for (let k = 0; k < 3; k++) {
    const px = Math.floor(((k + 0.15 + r() * 0.7) * (w - 12)) / 3)
    const base = Math.min(horizon, tops[px + 6] + 3)
    for (let dy = 0; dy < pine.length; dy++)
      for (let dx = 0; dx < 12; dx++) {
        const ch = pine[dy][dx]
        const yy = base - pine.length + dy
        if (ch !== '.' && yy >= 0 && yy < rows.length) rows[yy][px + dx] = ch
      }
  }
  const ground = groundDither(w, h - horizon).map((g) => g.split(''))
  for (let y = horizon; y < h; y++) rows[y] = ground[y - horizon]
  return overlay([rows.map((q) => q.join(''))])
}
