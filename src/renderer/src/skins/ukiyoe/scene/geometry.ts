// Deterministic path data of the station print, computed once at module load.
import { inkRng, stipple } from '../../_kit/ink'
import {
  boardsV,
  battens,
  crest,
  pine,
  planks,
  ridge,
  ripples,
  slope,
  snowCaps,
  tiledRoof
} from './paint'

/** The farthest range, paler and in mist: uneven, off-centre lumps, none of them a lone cone. */
export const FAR2 = ridge({
  x0: -10,
  x1: 710,
  base: 170,
  amp: 14,
  bottom: 212,
  seed: 3,
  bumps: [
    { x: 70, h: 30, w: 70 },
    { x: 380, h: 38, w: 85 },
    { x: 540, h: 18, w: 36 }
  ]
})
/** The near range: a long shoulder to the left, a ragged crest to the right and a low saddle between; no centred cone. */
export const FAR = ridge({
  x0: -10,
  x1: 710,
  base: 180,
  amp: 22,
  bottom: 212,
  seed: 7,
  bumps: [
    { x: 135, h: 34, w: 92 },
    { x: 262, h: 16, w: 40 },
    { x: 585, h: 44, w: 46 },
    { x: 668, h: 22, w: 34 }
  ]
})
export const MID = ridge({
  x0: -10,
  x1: 710,
  base: 202,
  amp: 14,
  bottom: 218,
  seed: 19,
  bumps: [
    { x: 560, h: 16, w: 50 },
    { x: 40, h: 14, w: 60 }
  ],
  step: 22
})
export const SPIT = ridge({ x0: 500, x1: 710, base: 232, amp: 6, bottom: 246, seed: 31, step: 18 })
export const FAR_HATCH = slope({ x: 0, y: 90, w: 700, h: 124 }, 5, 72, 5.5)
export const MID_HATCH = slope({ x: 0, y: 180, w: 700, h: 40 }, 9, 64, 4)
export const SKY_FIBRE = stipple(
  { x: 0, y: -34, w: 700, h: 150 },
  { count: 150, r: [0.4, 0.8], seed: 4 }
)
export const FAR_PINES = stipple(
  { x: 0, y: 190, w: 700, h: 22 },
  { count: 220, r: [0.6, 1.2], seed: 12 }
)
export const SEA_SHIMMER = ripples({ x: 520, y: 210, w: 130, h: 60 }, 8, 7)
export const SEA_LIGHT = ripples({ x: 0, y: 206, w: 700, h: 84 }, 14, 9)
export const SEA_DARK = ripples({ x: 0, y: 300, w: 700, h: 40 }, 17, 4)
export const SNOW = snowCaps(FAR.pts, [
  { x: 585, w: 34, depth: 15 },
  { x: 135, w: 40, depth: 9 }
])
export const SNOW_STREAKS =
  'M571 112L566 128M585 106L588 130M598 112L606 126M118 126L114 138M140 124L144 136'
export const BIG_PINE = pine(128, 36, 3, 6)
export const SPIT_PINE_A = pine(34, 11, 8, 1)
export const SPIT_PINE_B = pine(26, 9, 9, -1)
export const ROOF = tiledRoof(84, 228, 202, 248, 18, 3)
export const DECK = planks(232, 542, 288, 322, 4, 6)
export const CLAD = boardsV({ x: 76, y: 268, w: 160, h: 14 }, 4, 2)
export const SAIL_A = battens([404, 209], [420, 211], [419, 241], [406, 241], 7)
export const SAIL_B = battens([468, 218], [478, 219], [477, 238], [469, 238], 5)
export const CRESTS = [
  { x: 552, y: 336, s: 0.8, seed: 1 },
  { x: 616, y: 328, s: 0.62, seed: 2 },
  { x: 662, y: 338, s: 0.9, seed: 3 },
  { x: 452, y: 337, s: 0.5, seed: 4 },
  { x: 286, y: 252, s: 0.34, seed: 5 },
  { x: 418, y: 262, s: 0.36, seed: 6 },
  { x: 206, y: 244, s: 0.3, seed: 7 },
  { x: 120, y: 255, s: 0.28, seed: 8 }
].map((c) => ({ ...c, ...crest(c.s, c.seed) }))
export const LOG_ENDS: readonly (readonly [number, number])[] = [
  [86, 292],
  [96, 292],
  [106, 292],
  [91, 285],
  [101, 285],
  [96, 278]
]
export const REEDS = (() => {
  const rnd = inkRng(21)
  let d = ''
  for (let i = 0; i < 26; i++) {
    const x = 6 + rnd() * 52 + (i > 13 ? 150 : 0)
    const y = 336 - rnd() * 6
    d += `M${x.toFixed(1)} ${y.toFixed(1)}q${(rnd() * 4 - 2).toFixed(1)} -8 ${(rnd() * 8 - 4).toFixed(1)} ${(-12 - rnd() * 8).toFixed(1)}`
  }
  return d
})()

export const lens = (x: number, y: number, w: number, h: number): string =>
  `M${x} ${y + h / 2}C${x + w * 0.18} ${y - h * 0.1} ${x + w * 0.82} ${y - h * 0.1} ${x + w} ${y + h / 2}C${x + w * 0.82} ${y + h * 1.1} ${x + w * 0.18} ${y + h * 1.1} ${x} ${y + h / 2}Z`
