// Candy confetti of the stage: dots, strips and little stars in the candy colours (gold foil from tier 3), falling
// once from the top edge. Positions are seeded (never Math.random) and every animation runs once (CEL-04). With
// `animate` off they rest in place on the felt as a static scatter along the bottom.
import { useMemo } from 'react'
import { createRng } from '@renderer/feel/rng'

export interface Fleck {
  x: number
  y: number
  delay: number
  dur: number
  dx: number
  rot: number
  size: number
  shape: 'dot' | 'strip' | 'star'
  color: string
}

const COLORS = ['coral', 'lemon', 'mint', 'lav', 'orange'] as const
const SHAPES = ['strip', 'dot', 'star'] as const

/** Deterministic flecks: `candy` candy pieces then `gold` gold-foil ones, spread over the stage width. */
export function flecksFor(seed: number, candy: number, gold: number): Fleck[] {
  const rng = createRng(seed * 7919 + 17)
  const out: Fleck[] = []
  const total = candy + gold
  for (let i = 0; i < total; i++) {
    const isGold = i >= candy
    out.push({
      x: Math.round(rng() * 960) / 10,
      y: Math.round(rng() * 900) / 10,
      delay: Math.round(rng() * 1400),
      dur: 2400 + Math.round(rng() * 1600),
      dx: Math.round((rng() - 0.5) * 90),
      rot: Math.round((rng() - 0.5) * 840),
      size: isGold ? 5 + Math.round(rng() * 3) : 6 + Math.round(rng() * 5),
      shape: SHAPES[i % 3],
      color: isGold ? 'gold' : COLORS[i % 5]
    })
  }
  return out
}

/** Resting pieces lie along the bottom of the stage, clear of the cards. */
export const restY = (y: number): number => 90 + (y / 100) * 7

export function Flecks({
  seed,
  candy,
  gold,
  animate
}: {
  seed: number
  candy: number
  gold: number
  animate: boolean
}): React.JSX.Element {
  const flecks = useMemo(() => flecksFor(seed, candy, gold), [seed, candy, gold])
  return (
    <div className="ca-cel-flecks" aria-hidden="true" data-testid="celebration-flecks">
      {flecks.map((f, i) => (
        <span
          key={i}
          className={`ca-fleck ca-fleck--${f.shape} ca-fleck--${f.color}${animate ? ' ca-fall' : ''}`}
          style={
            {
              left: `${f.x}%`,
              top: animate ? 0 : `${restY(f.y)}%`,
              width: f.shape === 'strip' ? f.size * 0.55 : f.size,
              height: f.shape === 'strip' ? f.size * 1.5 : f.size,
              '--d': `${f.delay}ms`,
              '--t': `${f.dur}ms`,
              '--dx': `${f.dx}px`,
              '--rot': `${f.rot}deg`
            } as React.CSSProperties
          }
        />
      ))}
    </div>
  )
}
