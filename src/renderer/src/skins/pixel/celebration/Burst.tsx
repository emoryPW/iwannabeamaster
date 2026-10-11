// Rank-up and achievement lighting: each tier and rank band has its own recipe, coloured from the matching ramp.
// Finite step animations, no JS loop (CEL-04). Nothing here carries text.
import { STAGE_H, STAGE_W } from './campSetup'

/** 0 none, 1 high rank, 2 top ranks, 3 actual master. */
export function burstLevel(rank: number, master: boolean): 0 | 1 | 2 | 3 {
  if (master) return 3
  if (rank >= 9) return 2
  if (rank >= 6) return 1
  return 0
}

export interface Speck {
  x: number
  y: number
  delay: number
  rune: boolean
}

/** Art px boxes the rank-up specks stay out of: the hero, the emblem and the region tile. */
const RANK_AVOID: readonly (readonly [number, number, number, number])[] = [
  [78, 4, 132, 82],
  [162, 4, 202, 44],
  [6, 42, 46, 84]
]

/** Deterministic specks around the stage: the same rank always lights the same pixels. */
export function specksFor(rank: number, level: number): Speck[] {
  let s = (rank + 1) * 2654435761 + level * 40503
  const next = (): number => {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0
    return s / 4294967296
  }
  const count = level * 4 + 2
  const out: Speck[] = []
  for (let i = 0; i < count; i++) {
    let x = 0
    let y = 0
    // a speck never lands under the hero, the emblem or the tile: those would hide it
    for (let tries = 0; tries < 12; tries++) {
      x = 6 + Math.floor(next() * (STAGE_W - 14))
      y = 6 + Math.floor(next() * (STAGE_H - 30))
      if (!RANK_AVOID.some(([x0, y0, x1, y1]) => x >= x0 - 2 && x <= x1 && y >= y0 - 2 && y <= y1))
        break
    }
    out.push({ x, y, delay: i * 90, rune: i % 3 === 2 })
  }
  return out
}

/** Specks scattered on a ring around the medal, clear of its rim; seeded like specksFor. */
export function ringSpecks(seed: number, count: number, at: { x: number; y: number }): Speck[] {
  const out: Speck[] = []
  for (let i = 0; i < count; i++) {
    const deg = -105 + (i * 210) / Math.max(1, count - 1)
    // the frame's corner pips sit near +-45 degrees: go further out there
    const r = 31 + ((i * 7 + seed * 3) % 4) * 3 + (Math.abs(Math.abs(deg) - 45) < 12 ? 8 : 0)
    const a = (deg * Math.PI) / 180
    out.push({
      x: Math.round(at.x + Math.sin(a) * r) - 1,
      y: Math.min(60, Math.round(at.y - Math.cos(a) * r) - 1),
      delay: i * 80,
      rune: i % 3 === 2
    })
  }
  return out
}

export type RampName = 't1' | 't2' | 't3' | 't4'

export interface Ray {
  /** Degrees clockwise from straight up. */
  deg: number
  /** Art px from the focus to where the bar starts: outside the art that covers the focus. */
  r0: number
  len: number
  delay: number
}
/** A 4-point pixel twinkle centred on art pixel (x, y); `size` is odd, 5 to 7. */
export interface Glint {
  x: number
  y: number
  delay: number
  size: 5 | 7
}
/** A bronze chip: starts at (x, y), bursts out by (dx, dy), then falls `fall` art px. */
export interface Chip {
  x: number
  y: number
  dx: number
  dy: number
  fall: number
  w: 2
  h: 1 | 2
  delay: number
  /** 0 light, 1 base, 2 highlight of the ramp. */
  tone: 0 | 1 | 2
}
export interface Leaf {
  x: number
  y: number
  deg: number
  delay: number
  hi: boolean
}
export interface BurstRecipe {
  ramp: RampName
  shape: 'rays' | 'fan' | 'laurel' | 'chips' | 'sheen'
  glints: Glint[]
  rays: Ray[]
  chips: Chip[]
  leaves: Leaf[]
  specks: Speck[]
}

/** Art px centre of the hero's head on the rank-up stage (hero sprite at 81,8). */
export const HEAD = { x: 105, y: 24 } as const
/** Art px centre of the achievement medallion. */
export const MEDAL = { x: 105, y: 44 } as const

/** Where a ray's bar starts, in whole art px. */
export function rayStart(at: { x: number; y: number }, r: Ray): { x: number; y: number } {
  const a = (r.deg * Math.PI) / 180
  return { x: Math.round(at.x + Math.sin(a) * r.r0), y: Math.round(at.y - Math.cos(a) * r.r0) }
}

type RaySpec = readonly [deg: number, r0: number, len: number]

/** Rays from [deg, inner radius, length] triples; the middle ones light first. */
function raysOf(specs: readonly RaySpec[]): Ray[] {
  return specs.map(([deg, r0, len]) => ({ deg, r0, len, delay: Math.round(Math.abs(deg) * 1.2) }))
}
/** A symmetric glory: the straight-up ray plus mirrored pairs (the inner radius clears the art). */
function glory(up: RaySpec | null, pairs: readonly RaySpec[]): Ray[] {
  return raysOf([
    ...(up ? [up] : []),
    ...pairs.flatMap(([d, r, l]) => [[-d, r, l] as const, [d, r, l] as const])
  ])
}

const glints = (list: readonly (readonly [number, number, 5 | 7])[], step: number): Glint[] =>
  list.map(([x, y, size], i) => ({ x, y, size, delay: i * step }))

/**
 * Two mirrored arcs of faceted laurel leaves climbing both sides of the head: each starts level with the
 * chest line (a = 0.5 pi, 28 art px out) and rises, curling inward, to just above the head (a = 0.1 pi).
 * The last index lands exactly on the end angle, so every leaf is distinct and the arc keeps clear of the wings (under 4 % of the leaf area is covered).
 */
function laurel(count: number): Leaf[] {
  const out: Leaf[] = []
  for (const side of [-1, 1]) {
    for (let i = 0; i < count; i++) {
      const a = Math.PI * (0.5 - (i * 0.4) / Math.max(1, count - 1))
      out.push({
        x: Math.round(HEAD.x + side * Math.sin(a) * 28),
        y: Math.round(HEAD.y + 4 - Math.cos(a) * 25),
        deg: -side * Math.round((i * 75) / Math.max(1, count - 1)),
        delay: i * 70,
        hi: i % 2 === 0
      })
    }
  }
  return out
}

/**
 * Bronze chips around the round medal rim (r 27, outside its radius 24): each bursts outward by about
 * 6 art px and falls 6 or 9. All moves are even so the steps land on whole art pixels.
 */
function chipsAround(count: number): Chip[] {
  const spread = [-110, -85, -60, -35, -10, 10, 35, 60, 85, 110]
  return Array.from({ length: count }, (_, i) => {
    const a =
      (spread[Math.round((i * (spread.length - 1)) / Math.max(1, count - 1))] * Math.PI) / 180
    return {
      x: Math.round(MEDAL.x + Math.sin(a) * 27) - 1,
      y: Math.round(MEDAL.y - Math.cos(a) * 27),
      dx: 2 * Math.round(Math.sin(a) * 3),
      dy: 2 * Math.round(-Math.cos(a) * 3) - 2,
      fall: i % 2 === 0 ? 6 : 9,
      w: 2,
      h: 2,
      delay: (i % 5) * 40,
      tone: [0, 2, 0, 1][i % 4] as 0 | 1 | 2
    }
  })
}

/** The crown twinkle straight above the head, in the slot the straight-up ray used to take. */
const CROWN = [105, 3, 5] as const

/** The rank-up recipe: shape and colour follow the actual rank band and outfit ramp. */
export function rankRecipe(
  rank: number,
  master: boolean,
  outfit: 0 | 1 | 2 | 3
): BurstRecipe | null {
  const level = burstLevel(rank, master)
  if (level === 0) return null
  const specks = specksFor(rank, level)
  if (level === 3) {
    return {
      ramp: 't4',
      shape: 'laurel',
      glints: glints([[80, 10, 7], [130, 10, 7], [74, 38, 7], [136, 38, 7], CROWN], 70),
      rays: glory(null, [
        [46, 20.5, 8],
        [62, 19.5, 14],
        [78, 29, 15],
        [100, 29.5, 15],
        [118, 30, 15]
      ]),
      chips: [],
      leaves: laurel(7),
      specks
    }
  }
  const ramp = (['t1', 't2', 't3', 't4'] as const)[outfit]
  if (level === 2) {
    return {
      ramp,
      shape: 'rays',
      glints: glints([[80, 10, 5], [130, 10, 5], CROWN], 140),
      rays: glory(null, [
        [50, 20, 11],
        [68, 26, 11],
        [95, 29.5, 11]
      ]),
      chips: [],
      leaves: [],
      specks
    }
  }
  return {
    ramp,
    shape: 'fan',
    glints: glints([CROWN], 0),
    rays: glory(null, [
      [50, 20.5, 9],
      [75, 16, 9]
    ]),
    chips: [],
    leaves: [],
    specks
  }
}

/** The achievement recipe: bronze, silver, gold and red gold each light differently. */
export function tierRecipe(tier: 1 | 2 | 3 | 4): BurstRecipe {
  const ramp = (['t1', 't2', 't3', 't4'] as const)[tier - 1]
  const none = { glints: [], rays: [], chips: [], leaves: [] }
  if (tier === 1) {
    return { ramp, shape: 'chips', ...none, chips: chipsAround(10), specks: [] }
  }
  if (tier === 2) {
    return {
      ramp,
      shape: 'sheen',
      ...none,
      glints: glints(
        [
          [90, 15, 7],
          [120, 15, 7],
          [134, 44, 7]
        ],
        100
      ),
      specks: ringSpecks(2, 8, MEDAL)
    }
  }
  if (tier === 3) {
    return {
      ramp,
      shape: 'rays',
      ...none,
      glints: glints(
        [
          [75, 28, 7],
          [135, 28, 7]
        ],
        140
      ),
      rays: glory(
        [0, 29.5, 9],
        [
          [30, 33.5, 9],
          [75, 29.5, 9]
        ]
      ),
      specks: ringSpecks(3, 5, MEDAL)
    }
  }
  return {
    ramp,
    shape: 'rays',
    ...none,
    glints: glints(
      [
        [76, 16, 7],
        [134, 16, 7],
        [76, 46, 7],
        [134, 46, 7]
      ],
      90
    ),
    rays: glory(null, [
      [15, 26.5, 11],
      [32, 26.5, 11],
      [60, 26, 11],
      [82, 27.5, 11],
      [105, 26.5, 11]
    ]),
    specks: ringSpecks(4, 6, MEDAL)
  }
}

const px = (n: number): string => `calc(${n} * var(--px))`

function Lights({
  recipe,
  at,
  testId,
  level
}: {
  recipe: BurstRecipe
  at: { x: number; y: number }
  testId: string
  level: number
}): React.JSX.Element {
  return (
    <div
      data-testid={testId}
      data-level={level}
      data-shape={recipe.shape}
      data-ramp={recipe.ramp}
      aria-hidden="true"
      className="pq-cel-burst"
    >
      {recipe.rays.map((r, i) => {
        const o = rayStart(at, r)
        return (
          <span
            key={`r${i}`}
            className="pq-cel-ray"
            style={
              {
                left: px(o.x),
                top: px(o.y),
                height: px(r.len),
                '--a': `${r.deg}deg`,
                animationDelay: `${r.delay}ms`
              } as React.CSSProperties
            }
          />
        )
      })}
      {recipe.chips.map((c, i) => (
        <span
          key={`c${i}`}
          className="pq-cel-shard"
          data-tone={c.tone}
          style={
            {
              left: px(c.x),
              top: px(c.y),
              width: px(c.w),
              height: px(c.h),
              '--dx': c.dx,
              '--dy': c.dy,
              '--fall': c.fall,
              animationDelay: `${c.delay}ms`
            } as React.CSSProperties
          }
        />
      ))}
      {recipe.glints.map((g, i) => (
        <span
          key={`g${i}`}
          className="pq-cel-glint"
          style={{
            left: px(g.x - (g.size - 1) / 2),
            top: px(g.y - (g.size - 1) / 2),
            width: px(g.size),
            height: px(g.size),
            animationDelay: `${g.delay}ms`
          }}
        />
      ))}
      {recipe.leaves.map((l, i) => (
        <span
          key={`l${i}`}
          className="pq-cel-leaf"
          data-hi={l.hi || undefined}
          style={
            {
              left: px(l.x),
              top: px(l.y),
              '--a': `${l.deg}deg`,
              animationDelay: `${l.delay}ms`
            } as React.CSSProperties
          }
        />
      ))}
      {recipe.specks.map((p, i) => (
        <span
          key={`s${i}`}
          className={p.rune ? 'pq-cel-speck pq-cel-rune' : 'pq-cel-speck'}
          style={{ left: px(p.x), top: px(p.y), animationDelay: `${p.delay}ms` }}
        />
      ))}
    </div>
  )
}

export function Burst({
  rank,
  master,
  outfit
}: {
  rank: number
  master: boolean
  outfit?: 0 | 1 | 2 | 3
}): React.JSX.Element | null {
  const recipe = rankRecipe(
    rank,
    master,
    outfit ?? (Math.min(3, Math.floor(rank / 3)) as 0 | 1 | 2 | 3)
  )
  if (!recipe) return null
  return (
    <Lights recipe={recipe} at={HEAD} testId="celebration-burst" level={burstLevel(rank, master)} />
  )
}

export function TierBurst({ tier }: { tier: 1 | 2 | 3 | 4 }): React.JSX.Element {
  return (
    <Lights recipe={tierRecipe(tier)} at={MEDAL} testId="celebration-tier-burst" level={tier} />
  )
}
