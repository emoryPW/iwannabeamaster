// Falling sakura petals and gold leaf: positions seeded (never Math.random), CSS keyframes that run once
// (finite, CEL-04). With `animate` off they rest in place as a static scatter.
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
  gold: boolean
}

/** Deterministic flecks: `petals` sakura petals then `leaves` gold leaves, spread over the stage width. */
export function flecksFor(seed: number, petals: number, leaves: number): Fleck[] {
  const rng = createRng(seed * 7919 + 13)
  const out: Fleck[] = []
  const total = petals + leaves
  for (let i = 0; i < total; i++) {
    const gold = i >= petals
    out.push({
      x: Math.round(rng() * 960) / 10,
      y: Math.round(rng() * 900) / 10,
      delay: Math.round(rng() * 1400),
      dur: 2600 + Math.round(rng() * 1800),
      dx: Math.round((rng() - 0.4) * 110),
      rot: Math.round((rng() - 0.5) * 900),
      size: gold ? 5 + Math.round(rng() * 3) : 8 + Math.round(rng() * 5),
      gold
    })
  }
  return out
}

/** Resting petals lie on the road (bottom of the stage), clear of the seals and the art. */
export const restY = (y: number): number => 84 + (y / 100) * 13

export function Petals({
  seed,
  petals,
  leaves,
  animate
}: {
  seed: number
  petals: number
  leaves: number
  animate: boolean
}): React.JSX.Element {
  const flecks = useMemo(() => flecksFor(seed, petals, leaves), [seed, petals, leaves])
  return (
    <div className="uk-cel-flecks" aria-hidden="true" data-testid="celebration-flecks">
      {flecks.map((f, i) => (
        <span
          key={i}
          className={`${f.gold ? 'uk-leaf' : 'uk-petal'}${animate ? ' uk-fall' : ''}`}
          style={
            {
              left: `${f.x}%`,
              top: animate ? 0 : `${restY(f.y)}%`,
              width: f.size,
              height: f.size,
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
