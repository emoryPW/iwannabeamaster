// Deterministic marks of the dusk camp painting: stars, ridges with their hatching, snow caps, lake lines, tree and grass rows.
import { hatch, stipple } from '../../_kit/ink'
import { ridge } from './geometry'

export const STARS: readonly (readonly [number, number, number])[] = [
  [60, 30, 1.6],
  [150, 58, 1.2],
  [260, 22, 1.8],
  [330, 52, 1],
  [420, 40, 1.3],
  [520, 20, 1.7],
  [640, 52, 1.3],
  [668, 22, 1.1],
  [590, 88, 1.1],
  [90, 96, 1.1],
  [210, 84, 1],
  [38, 74, 0.9],
  [470, 78, 1]
]

export const FAR = ridge(
  [
    { x: -10, y: 150 },
    { x: 46, y: 112 },
    { x: 92, y: 138 },
    { x: 150, y: 86 },
    { x: 208, y: 132 },
    { x: 262, y: 108 },
    { x: 330, y: 144 },
    { x: 396, y: 98 },
    { x: 452, y: 138 },
    { x: 520, y: 92 },
    { x: 590, y: 134 },
    { x: 650, y: 106 },
    { x: 712, y: 140 }
  ],
  190,
  11,
  5
)
export const NEAR = ridge(
  [
    { x: -10, y: 176 },
    { x: 70, y: 150 },
    { x: 150, y: 172 },
    { x: 240, y: 156 },
    { x: 340, y: 178 },
    { x: 440, y: 160 },
    { x: 540, y: 178 },
    { x: 620, y: 156 },
    { x: 712, y: 176 }
  ],
  210,
  23,
  3
)
export const FAR_SHADE = hatch(
  { x: 100, y: 90, w: 580, h: 90 },
  { angle: 62, gap: 5, breakup: 0.55, seed: 4 }
)
export const NEAR_SHADE = hatch(
  { x: 0, y: 156, w: 700, h: 50 },
  { angle: 70, gap: 4, breakup: 0.5, seed: 9 }
)
export const STARDUST = stipple(
  { x: 0, y: 0, w: 700, h: 110 },
  { count: 90, r: [0.3, 0.7], falloff: 0.3, seed: 5 }
)
export const SNOW =
  'M143 98l7-12 7 12-4-3-3 5-3-5zM388 108l8-11 8 11-4-3-4 5-4-5zM514 102l6-10 6 10-3-2-3 4-3-4z'
export const LAKE_LINES = Array.from({ length: 9 }, (_, i) => {
  const y = 203 + i * 3.4
  const w = 90 - i * 7
  return `M${300 - w} ${y}h${w * 0.8}M${300 + w * 0.15} ${y + 1}h${w * 0.7}`
}).join('')
export const FOREST_FAR = [
  [20, 8],
  [41, 10],
  [60, 9],
  [82, 11],
  [104, 8],
  [128, 10],
  [570, 9],
  [592, 11],
  [616, 8],
  [640, 10],
  [662, 9],
  [684, 11]
] as const
export const FOREST_MID = [
  [12, 24],
  [58, 28],
  [112, 22],
  [596, 26],
  [638, 30],
  [684, 24]
] as const
export const GRASS = [
  [24, 292],
  [96, 296],
  [168, 290],
  [262, 294],
  [352, 296],
  [430, 292],
  [520, 294],
  [606, 290],
  [676, 294]
] as const
