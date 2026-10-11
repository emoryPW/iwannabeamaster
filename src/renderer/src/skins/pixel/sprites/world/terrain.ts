// Procedural terrain under the region landmarks: five biomes with dithered patches.
import { rng } from '../../../../visuals/svg'
import type { Grid } from '../../../_kit/sprite'

export const BIOME_NAMES = ['meadow', 'village', 'stone', 'lake', 'sky'] as const

/** base, second and accent letter per biome. */
const BIOME_LETTERS: readonly (readonly [string, string, string])[] = [
  ['G', 'L', 'E'],
  ['Y', 'O', 'S'],
  ['Z', 'S', 'I'],
  ['B', 'U', 'C'],
  ['U', 'C', 'W']
]

/** True when cell (dx, dy) lies in a patch disc of radius r; rounded so the four tips are 3 cells wide, not nubs. */
export const inDisc = (dx: number, dy: number, r: number): boolean => dx * dx + dy * dy <= r * r + r

/** A w x h grid for biome 0..4; same seed gives the same grid. */
export function terrainGrid(biome: number, seed: number, w = 36, h = 36): Grid {
  const b = BIOME_LETTERS[Math.max(0, Math.min(4, Math.floor(biome)))]
  const r = rng(seed * 31 + biome * 7 + 1)
  const rows: string[][] = Array.from({ length: h }, () => Array.from({ length: w }, () => b[0]))
  const patches = Math.max(4, Math.round((w * h) / 120))
  for (let i = 0; i < patches; i++) {
    const cx = Math.floor(r() * w)
    const cy = Math.floor(r() * h)
    const rad = 3 + Math.floor(r() * 4)
    const letter = r() < 0.6 ? b[1] : b[2]
    for (let y = cy - rad; y <= cy + rad; y++) {
      for (let x = cx - rad; x <= cx + rad; x++) {
        if (x < 0 || y < 0 || x >= w || y >= h) continue
        if (!inDisc(x - cx, y - cy, rad)) continue
        rows[y][x] = letter
      }
    }
  }
  // merge isolated pixels (no 4-neighbour of the same letter) into the left or upper neighbour
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const c = rows[y][x]
      const same = (dx: number, dy: number): boolean => rows[y + dy]?.[x + dx] === c
      if (same(-1, 0) || same(1, 0) || same(0, -1) || same(0, 1)) continue
      const alt = rows[y]?.[x - 1] ?? rows[y - 1]?.[x] ?? rows[y]?.[x + 1] ?? rows[y + 1]?.[x]
      if (alt) rows[y][x] = alt
    }
  }
  return rows.map((row) => row.join(''))
}
