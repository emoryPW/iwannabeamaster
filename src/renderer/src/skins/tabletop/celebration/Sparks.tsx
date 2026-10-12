// Sparks and parchment scraps: positions seeded (never Math.random), CSS keyframes that run once (finite, CEL-04).
// Sparks fly up from the foot of the card and die out, scraps drift down. With `animate` off they rest in place.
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
  scrap: boolean
}

/** Deterministic flecks: `sparks` sparks then `scraps` parchment scraps, spread over the stage width. */
export function flecksFor(seed: number, sparks: number, scraps: number): Fleck[] {
  const rng = createRng(seed * 7919 + 13)
  const out: Fleck[] = []
  const total = sparks + scraps
  for (let i = 0; i < total; i++) {
    const scrap = i >= sparks
    out.push({
      x: Math.round(rng() * 960) / 10,
      y: Math.round(rng() * 900) / 10,
      delay: Math.round(rng() * 1400),
      dur: 1800 + Math.round(rng() * 1600),
      dx: Math.round((rng() - 0.5) * 90),
      rot: Math.round((rng() - 0.5) * 700),
      size: scrap ? 8 + Math.round(rng() * 5) : 4 + Math.round(rng() * 4),
      scrap
    })
  }
  return out
}

/** Resting scraps lie at the foot of the stage, resting sparks glint over the upper two thirds. */
export const restY = (y: number, scrap: boolean): number =>
  scrap ? 84 + (y / 100) * 13 : 6 + (y / 100) * 60

export function Sparks({
  seed,
  sparks,
  scraps,
  animate
}: {
  seed: number
  sparks: number
  scraps: number
  animate: boolean
}): React.JSX.Element {
  const flecks = useMemo(() => flecksFor(seed, sparks, scraps), [seed, sparks, scraps])
  return (
    <div className="tt-cel-flecks" aria-hidden="true" data-testid="celebration-flecks">
      {flecks.map((f, i) => (
        <span
          key={i}
          className={`${f.scrap ? 'tt-scrap' : 'tt-spark'}${animate ? (f.scrap ? ' tt-fall' : ' tt-rise') : ''}`}
          style={
            {
              left: `${f.x}%`,
              top: animate ? (f.scrap ? 0 : '92%') : `${restY(f.y, f.scrap)}%`,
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
