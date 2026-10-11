// Hero bust art: portrait 32 x 32 and road token 24 x 24, four outfit tiers.
// Built from one 32-space description (cell centres are scaled), so the face and hair stay the
// same across sizes and tiers; only cap, collar and shoulders change with the outfit.
import type { Grid } from '../../../_kit/sprite'
import type { HighRank } from '../hero/regalia'
import { paintRegalia } from './regalia'
import type { CosmeticsSelection } from '@shared/cosmetics'
import type { EyeFrame } from '../cosmetics'
import { paintLook } from './look'
import { headRole, underCap, BRIM_ROW, CAP_TOP_T3 } from './head'
import { normalizeLook, wearsHead } from '../cosmetics'

export type BustTier = 0 | 1 | 2 | 3

// Cloth is drawn with role letters first (c cap, k brim, B body, a body dither, T trim, N collar,
// n nasal bar) and shaded in one pass like the hero outfits: light on the left edge and the top
// row, shade on the right edge, `h` only as a small highlight at the upper left of the cap.
const CLOTH = 'ckBaTNn'
// Dither colour of the shoulders per tier: shade for cloth and mail, light for plate.
const ALT: readonly string[] = ['s', 's', 'l', 's']

const inEllipse = (x: number, y: number, cx: number, cy: number, rx: number, ry: number): boolean =>
  ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 <= 1

/** Turn the cloth roles into ramp letters: edges, top row, one small highlight, dither. */
function shade(cells: string[][], rows: number, n: number, alt: string): void {
  const role = cells.map((r) => r.slice())
  const cloth = (x: number, y: number): boolean => (CLOTH + 'pq').includes(role[y]?.[x] ?? '.')
  // Only the head's cap rows (above the neck, 20 of 32) set the highlight band; the shoulder brim row never
  // does, so taking the headwear off cannot turn a shoulder highlight into a light cell. No head cap: no band.
  const headRows = Math.round((rows * 20) / 32)
  const capRows = role.flatMap((r, y) =>
    y < headRows && r.some((c) => 'ck'.includes(c) && c !== '.') ? [y] : []
  )
  const hiLimit =
    capRows.length === 0 ? 0 : capRows[0] + Math.max(2, Math.round((capRows.length * 2) / 5))
  for (let y = 0; y < rows; y++)
    for (let x = 0; x < n; x++) {
      const c = role[y][x]
      if (!CLOTH.includes(c)) continue
      let out = 'b'
      if (c === 'k') out = 'l'
      else if (c === 'a') out = alt
      else if (c === 'N' || c === 'n') out = 'l'
      else if (c === 'T') out = 'l'
      const plain = c === 'c' || c === 'B' || c === 'a' || c === 'k' || c === 'T'
      if (plain) {
        if (!cloth(x - 1, y)) out = 'ck'.includes(c) && y < hiLimit && y > 0 ? 'h' : 'l'
        else if (!cloth(x + 1, y)) out = 's'
        else if (c === 'c' && !cloth(x, y - 1)) out = 'l'
      }
      cells[y][x] = out
    }
  // the plume cells carry their own letters
  for (let y = 0; y < rows; y++)
    for (let x = 0; x < n; x++) {
      if (role[y][x] === 'p') cells[y][x] = 'W'
      if (role[y][x] === 'q') cells[y][x] = 'R'
    }
}

/** Draw one bust at `n` x `n`. `shadow` adds a 1 px ground row (token). */
export function drawBust(
  n: number,
  tier: BustTier,
  shadow: boolean,
  rank: HighRank | null = null,
  look?: CosmeticsSelection,
  eyes?: EyeFrame
): Grid {
  const f = n / 32
  const human = look !== undefined
  const hat = look === undefined || wearsHead(normalizeLook(look))
  const cells: string[][] = Array.from({ length: n }, () => Array.from({ length: n }, () => '.'))
  const rows = shadow ? n - 1 : n
  for (let py = 0; py < rows; py++) {
    for (let px = 0; px < n; px++) {
      const x = (px + 0.5) / f
      const y = ((py + 0.5) * 32) / rows
      let c = '.'
      // cape behind the shoulders (tier 2)
      if (tier === 2 && y >= 22 && Math.abs(x - 16) <= 14.5 && Math.abs(x - 16) > 11) c = 'R'
      // shoulders
      if (
        y >= 22 &&
        Math.abs(x - 16) <= Math.min(8 + (y - 22) * 1.5, 14.5) - (tier === 2 ? 0.5 : 0)
      ) {
        c = (px + py) % 2 === 0 && y > (tier === 0 ? 26 : 24) ? 'a' : 'B'
        if (tier === 3 && Math.abs(x - 16) > 9.5) c = 'T'
        if (y < 23) c = 'k'
      }
      // neck
      if (y >= 19 && y < 24 && Math.abs(x - 16) <= 2.5) c = 'O'
      // collar
      if (y >= 22 && y < 25 && Math.abs(x - 16) <= 5 && Math.abs(x - 16) >= 2.5 - (y - 22) * 0.2)
        c = 'N'
      if (human) {
        // a looked figure: the complete human head first, then the cap, helm, plume or nothing
        const t3 = tier === 3
        const role = headRole(x, y)
        if (role !== null && !(t3 && hat && y < CAP_TOP_T3))
          c = role === 'hair' ? 'P' : x > 21 && y >= 12 ? 'O' : 'Y'
        if (hat && underCap(x, y, t3)) c = Math.floor(y) === BRIM_ROW ? 'k' : 'c'
        if (hat && tier === 1 && y < 9.5 && py >= 1 && Math.abs(x - 16) < 0.9) c = 'n'
        if (hat && tier === 2 && inEllipse(x, y, 16, 3, 2.2, 3.2)) c = x < 16 ? 'p' : 'q'
        cells[py][px] = c
        continue
      }
      // hair then face then cap
      // tier 3 draws a lower, rounder helm top so the halo has room above it
      const t3 = tier === 3
      if (
        inEllipse(x, y, 16, 11.5, 8, 9.5) &&
        !(t3 && y < 8.5 && !inEllipse(x, y, 16, 13, 9.2, 8.2))
      )
        c = 'P'
      if (inEllipse(x, y, 16, 12.5, 6.8, 8.2) && y > 8.5) c = x > 21 ? 'O' : 'Y'
      if (inEllipse(x, y, 16, t3 ? 13 : 11.5, t3 ? 9.2 : 8.8, t3 ? 8.2 : 10.2) && y < 8.5)
        c = y > 7.4 && !t3 ? 'k' : 'c'
      // nasal bar of the tier-1 helm
      if (tier === 1 && y < 8.5 && py >= 1 && Math.abs(x - 16) < 0.9) c = 'n'
      // plume (tier 2): white light side, red shade side; neither is in the t3 helm base/light
      if (tier === 2 && inEllipse(x, y, 16, 3, 2.2, 3.2)) c = x < 16 ? 'p' : 'q'
      cells[py][px] = c
    }
  }
  shade(cells, rows, n, ALT[tier])
  // eyes and mouth (or, with a look, the sculpted face, hair, skin and accessory)
  const dot = (x: number, y: number, w: number, h: number, ch: string): void => {
    for (let j = 0; j < h; j++)
      for (let i = 0; i < w; i++) {
        const px = Math.floor(x * f) + i
        const py = Math.floor((y * rows) / 32) + j
        if (py < rows && px < n) cells[py][px] = ch
      }
  }
  if (look) {
    paintLook(cells, n, rows, look, eyes, tier === 3 ? rank : null)
  } else {
    dot(12.5, 13, 1, Math.max(1, Math.round(2 * f)), 'K')
    dot(19, 13, 1, Math.max(1, Math.round(2 * f)), 'K')
    dot(15, 18, Math.max(2, Math.round(3 * f)), 1, 'R')
  }
  // regalia of ranks 9 to 11 (top outfit only), before the outline so it is outlined too
  if (tier === 3 && rank !== null) paintRegalia(cells, n, rows, rank, hat)
  // outline pass
  const base = cells.map((r) => r.slice())
  for (let py = 0; py < rows; py++)
    for (let px = 0; px < n; px++) {
      if (base[py][px] !== '.') continue
      const near = [
        [1, 0],
        [-1, 0],
        [0, 1],
        [0, -1]
      ].some(([dx, dy]) => (base[py + dy]?.[px + dx] ?? '.') !== '.' && py + dy < rows)
      if (near) cells[py][px] = 'K'
    }
  // halo (tier 3, worn with the helm only): a symmetric dithered cyan arc floating above the helm. The arc is a parabola
  // about the mirror axis x <-> n-1-x: the centre column sits two rows above the helm's top
  // outline (one empty row between), the ends drop 2 to 3 rows; every other column also gets a
  // cell on the row above (checkered), counted from the centre so both sides match.
  if (tier === 3 && hat) {
    const reach = Math.round(n * 0.22)
    const mid = Math.floor((n - 1) / 2)
    const top = cells.findIndex((r) => r[mid] !== '.')
    const c0 = top - 2
    const drop = 3 * (n / 32)
    for (let m = 0; m < reach; m++) {
      const dx = m + (n % 2 === 0 ? 0.5 : 0)
      const row = c0 + Math.round(drop * (dx / reach) ** 2)
      for (const px of n % 2 === 0 ? [mid - m, mid + 1 + m] : [mid - m, mid + m]) {
        const py = Math.min(row, cells.findIndex((r) => r[px] !== '.') - 2)
        if (py < 0) continue
        const prev = c0 + Math.round(drop * ((dx - 1) / reach) ** 2)
        for (let y = Math.max(0, prev + 1); y < py; y++) if (m > 0) cells[y][px] = 'C'
        cells[py][px] = 'C'
        if (m % 2 === 0 && py - 1 >= 0) cells[py - 1][px] = 'C'
      }
    }
  }
  if (shadow) {
    for (let px = 0; px < n; px++) {
      if (Math.abs(px + 0.5 - n / 2) <= n * 0.4 && cells[rows - 1][px] !== '.')
        cells[n - 1][px] = 'I'
    }
  }
  return cells.map((r) => r.join(''))
}
