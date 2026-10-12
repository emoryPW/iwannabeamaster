// Geometry of the atlas plate (path data and placements, in the 700 x 360 sheet): pure and seeded, no react.
import { contour, inkRng, type Point } from '../../_kit/ink'
import { broadleaf, hamlet, pine, type Tree } from './terrain'

export const f = (n: number): string => String(Math.round(n * 10) / 10)

// ---- coast: seeded wobble over hand-placed control points; land is everything right of it ----
export const COAST_PTS: Point[] = [
  { x: 214, y: -6 },
  { x: 196, y: 34 },
  { x: 220, y: 58 },
  { x: 206, y: 84 },
  { x: 176, y: 98 },
  { x: 152, y: 124 },
  { x: 160, y: 150 },
  { x: 190, y: 170 },
  { x: 206, y: 196 },
  { x: 238, y: 210 },
  { x: 272, y: 232 },
  { x: 286, y: 262 },
  { x: 270, y: 296 },
  { x: 284, y: 326 },
  { x: 322, y: 366 }
]
export const COAST = contour(COAST_PTS, { wobble: 1.7, step: 7, seed: 12 })
export const COAST_FINE = contour(COAST_PTS, { wobble: 0.9, step: 4, seed: 19 })
export const LAND = `${COAST}L710 366L710 -6Z`
export const SEA_CLIP = `M-6 -6H710V366H-6Z${LAND}`

export const blob = (
  cx: number,
  cy: number,
  rx: number,
  ry: number,
  seed: number,
  n = 9
): string => {
  const rnd = inkRng(seed)
  const pts: Point[] = Array.from({ length: n + 1 }, (_, i) => {
    const a = ((i % n) / n) * Math.PI * 2
    const k = 0.78 + rnd() * 0.4
    return { x: cx + Math.cos(a) * rx * k, y: cy + Math.sin(a) * ry * k }
  })
  return contour(pts, { wobble: 0.9, step: 5, seed: seed + 3 })
}
export const ISLES = [
  blob(84, 84, 22, 12, 41),
  blob(118, 98, 9, 6, 43),
  blob(52, 176, 16, 9, 45),
  blob(132, 196, 7, 5, 47)
]

// ---- terrain ----
export const ring = (cx: number, cy: number, rx: number, ry: number, seed: number): string => {
  const rnd = inkRng(seed)
  const n = 12
  const pts: Point[] = Array.from({ length: n + 1 }, (_, i) => {
    const a = ((i % n) / n) * Math.PI * 2
    const k = 0.84 + rnd() * 0.32
    return { x: cx + Math.cos(a) * rx * k, y: cy + Math.sin(a) * ry * k }
  })
  return contour(pts, { wobble: 1.1, step: 9, seed: seed + 1 })
}
// Graded contour rings round the range: wide and faint outside, tight and dark near the summits.
export const CONTOURS = [
  { d: ring(520, 84, 150, 62, 51), w: 0.45, o: 0.38 },
  { d: ring(520, 82, 122, 50, 52), w: 0.5, o: 0.45 },
  { d: ring(518, 80, 96, 40, 53), w: 0.6, o: 0.55 },
  { d: ring(516, 78, 70, 30, 54), w: 0.7, o: 0.65 },
  { d: ring(514, 76, 46, 20, 55), w: 0.85, o: 0.78 },
  { d: ring(512, 74, 24, 10, 56), w: 1, o: 0.9 }
]
export const HIGHLAND = ring(342, 130, 52, 40, 61)
export const HIGHLAND_CONTOURS = [
  { d: ring(342, 130, 38, 28, 62), w: 0.5, o: 0.5 },
  { d: ring(344, 128, 24, 17, 63), w: 0.65, o: 0.65 },
  { d: ring(344, 128, 11, 8, 64), w: 0.8, o: 0.8 }
]
export const SOUTH_HILLS = ring(440, 318, 70, 28, 65)

export function peak(
  x: number,
  y: number,
  h: number,
  seed: number
): { fill: string; hach: string; edge: string } {
  const rnd = inkRng(seed)
  const w = h * (0.72 + rnd() * 0.2)
  const apex = x + (rnd() - 0.5) * 3
  const edge = `M${f(x - w)} ${f(y)}L${f(apex)} ${f(y - h)}L${f(x + w * 0.9)} ${f(y)}`
  const fill = `${edge}Z`
  // hachures on the shadowed (right) face, running down from the ridge, longer toward the foot
  let hach = ''
  const rows = Math.max(3, Math.round(h / 2.6))
  for (let i = 1; i <= rows; i++) {
    const t = i / (rows + 1)
    const sx = apex + (x + w * 0.9 - apex) * t
    const sy = y - h + h * t
    const len = (y - sy) * (0.45 + rnd() * 0.5)
    hach += `M${f(sx - 0.5)} ${f(sy + 0.8)}L${f(sx - len * 0.34)} ${f(sy + len)}`
  }
  // a stroke down the lit face's crest line
  hach += `M${f(apex - 0.4)} ${f(y - h + 1.5)}L${f(x - w * 0.18)} ${f(y - h * 0.38)}`
  return { fill, hach, edge }
}

export const RANGE: { x: number; y: number; h: number }[] = []
{
  const rnd = inkRng(71)
  const spots: [number, number, number][] = [
    [412, 50, 15],
    [438, 66, 18],
    [470, 46, 22],
    [504, 62, 26],
    [534, 44, 24],
    [566, 64, 21],
    [600, 52, 17],
    [630, 74, 14],
    [452, 92, 14],
    [488, 100, 18],
    [524, 96, 20],
    [556, 104, 16],
    [592, 98, 14],
    [420, 82, 10],
    [648, 40, 12]
  ]
  for (const [x, y, h] of spots)
    RANGE.push({ x: x + (rnd() - 0.5) * 4, y: y + (rnd() - 0.5) * 3, h: h * (0.92 + rnd() * 0.16) })
  RANGE.sort((a, b) => a.y - b.y)
}
export const PEAKS = RANGE.map((p, i) => peak(p.x, p.y + 18, p.h, 80 + i))

// foothill humps: low arcs with a few hachures, scattered along the south of the range and the highland
export const hump = (
  x: number,
  y: number,
  w: number,
  seed: number
): { edge: string; hach: string } => {
  const rnd = inkRng(seed)
  const h = w * 0.42
  const edge = `M${f(x - w)} ${f(y)}Q${f(x - w * 0.4)} ${f(y - h * 1.5)} ${f(x + w * 0.1)} ${f(y - h)}Q${f(x + w * 0.6)} ${f(y - h * 0.7)} ${f(x + w)} ${f(y)}`
  let hach = ''
  for (let i = 0; i < 4; i++) {
    const hx = x + w * (0.1 + i * 0.2)
    hach += `M${f(hx)} ${f(y - h * (0.7 - i * 0.12))}l${f(-1.6 - rnd())} ${f(h * (0.55 + rnd() * 0.2))}`
  }
  return { edge, hach }
}
export const HUMPS = [
  [380, 156, 14],
  [404, 166, 10],
  [470, 150, 12],
  [496, 158, 16],
  [540, 160, 11],
  [598, 150, 13],
  [626, 140, 10],
  [650, 124, 12],
  [330, 172, 8],
  [356, 100, 9],
  [320, 112, 8],
  [300, 90, 10],
  [262, 76, 8]
].map(([x, y, w], i) => hump(x, y, w, 140 + i))

// ---- water ----
export const RIVER_A = contour(
  [
    { x: 468, y: 110 },
    { x: 440, y: 128 },
    { x: 410, y: 126 },
    { x: 374, y: 146 },
    { x: 332, y: 142 },
    { x: 294, y: 162 },
    { x: 252, y: 158 },
    { x: 216, y: 166 },
    { x: 184, y: 162 },
    { x: 160, y: 152 }
  ],
  { wobble: 1.4, step: 9, seed: 91 }
)
export const RIVER_A2 = contour(
  [
    { x: 334, y: 140 },
    { x: 312, y: 120 },
    { x: 286, y: 118 },
    { x: 262, y: 100 },
    { x: 244, y: 104 }
  ],
  { wobble: 1.2, step: 9, seed: 93 }
)
export const RIVER_B = contour(
  [
    { x: 566, y: 116 },
    { x: 582, y: 150 },
    { x: 558, y: 180 },
    { x: 544, y: 210 },
    { x: 530, y: 224 }
  ],
  { wobble: 1.3, step: 9, seed: 95 }
)
export const RIVER_B2 = contour(
  [
    { x: 508, y: 250 },
    { x: 488, y: 284 },
    { x: 472, y: 320 },
    { x: 478, y: 368 }
  ],
  { wobble: 1.3, step: 9, seed: 97 }
)
export const LAKE = blob(524, 238, 24, 13, 99)

// ---- roads and places ----
export const ROAD_1 = contour(
  [
    { x: 224, y: 184 },
    { x: 262, y: 196 },
    { x: 300, y: 214 },
    { x: 344, y: 222 },
    { x: 386, y: 236 }
  ],
  { wobble: 1.5, step: 12, seed: 101 }
)
export const ROAD_2 = contour(
  [
    { x: 404, y: 224 },
    { x: 412, y: 192 },
    { x: 432, y: 164 },
    { x: 440, y: 128 },
    { x: 462, y: 110 }
  ],
  { wobble: 1.4, step: 12, seed: 103 }
)
export const ROAD_3 = contour(
  [
    { x: 424, y: 242 },
    { x: 468, y: 256 },
    { x: 508, y: 248 },
    { x: 556, y: 264 },
    { x: 590, y: 232 }
  ],
  { wobble: 1.4, step: 12, seed: 105 }
)
export const ROAD_4 = contour(
  [
    { x: 396, y: 250 },
    { x: 380, y: 286 },
    { x: 340, y: 306 },
    { x: 322, y: 340 }
  ],
  { wobble: 1.3, step: 12, seed: 107 }
)

export const PLACES = [
  hamlet(226, 184, 0.62),
  hamlet(404, 244, 0.9),
  hamlet(594, 232, 0.42),
  hamlet(332, 306, 0.4)
]

// patchwork fields around the capital, each hatched at its own angle
export const FIELDS: {
  box: { x: number; y: number; w: number; h: number }
  angle: number
  gap: number
}[] = [
  { box: { x: 346, y: 258, w: 30, h: 22 }, angle: 12, gap: 2.6 },
  { box: { x: 380, y: 262, w: 24, h: 24 }, angle: 96, gap: 2.4 },
  { box: { x: 410, y: 262, w: 32, h: 20 }, angle: 40, gap: 2.8 },
  { box: { x: 448, y: 268, w: 26, h: 24 }, angle: 0, gap: 2.4 },
  { box: { x: 352, y: 284, w: 28, h: 20 }, angle: 60, gap: 2.6 },
  { box: { x: 446, y: 296, w: 30, h: 18 }, angle: 130, gap: 2.8 }
]

// ---- groves ----
export function grove(
  cx: number,
  cy: number,
  rx: number,
  ry: number,
  n: number,
  seed: number
): Tree[] {
  const rnd = inkRng(seed)
  const out: { y: number; t: Tree }[] = []
  for (let i = 0; i < n; i++) {
    const a = rnd() * Math.PI * 2
    const r = Math.sqrt(rnd())
    const x = cx + Math.cos(a) * rx * r
    const y = cy + Math.sin(a) * ry * r
    const h = 8 + rnd() * 5
    out.push({ y, t: rnd() < 0.62 ? pine(x, y, h, seed + i) : broadleaf(x, y, h, seed + 50 + i) })
  }
  return out.sort((p, q) => p.y - q.y).map((o) => o.t)
}
export const GROVES: Tree[][] = [
  grove(300, 262, 20, 12, 18, 201),
  grove(250, 124, 18, 10, 14, 203),
  grove(268, 52, 20, 14, 16, 205),
  grove(626, 190, 22, 14, 18, 207),
  grove(596, 308, 26, 14, 20, 209),
  grove(366, 52, 18, 10, 12, 211),
  grove(470, 206, 16, 9, 11, 213)
]

export const RHUMB = Array.from({ length: 16 }, (_, i) => {
  const a = (i / 16) * Math.PI * 2 + 0.05
  return `M604 292L${f(604 + Math.cos(a) * 520)} ${f(292 + Math.sin(a) * 520)}`
}).join('')

export const WAVES = (() => {
  const rnd = inkRng(301)
  let d = ''
  for (let i = 0; i < 90; i++) {
    const x = 14 + rnd() * 250
    const y = 16 + rnd() * 330
    const w = 6 + rnd() * 10
    d += `M${f(x)} ${f(y)}q${f(w * 0.25)} -2.2 ${f(w * 0.5)} 0t${f(w * 0.5)} 0`
  }
  return d
})()

export const GRATICULE = (() => {
  let d = ''
  for (let x = 28; x < 692; x += 24) d += `M${x} 8v4M${x} 348v4`
  for (let y = 28; y < 352; y += 24) d += `M8 ${y}h4M688 ${y}h4`
  return d
})()
export const SCALE = Array.from({ length: 6 }, (_, i) => i)
export const COAST_LINES = [
  [-5, 0.5, 0.55],
  [-10, 0.45, 0.42],
  [-16, 0.4, 0.32],
  [-23, 0.35, 0.24],
  [-31, 0.3, 0.16]
] as const
