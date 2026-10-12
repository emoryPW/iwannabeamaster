// Falling gilt petals and ribbon flecks, and rising lanterns: positions seeded (never Math.random), CSS keyframes that
// run once (finite, CEL-04). With `animate` off they rest in place as a static scatter.
import { useMemo } from 'react'
import { createRng } from '@renderer/feel/rng'

export type FleckKind = 'petal' | 'ribbon' | 'lantern'

const CLASS: Record<FleckKind, string> = {
  petal: 'dq-petal',
  ribbon: 'dq-streamer',
  lantern: 'dq-lantern'
}

export interface Fleck {
  kind: FleckKind
  x: number
  y: number
  delay: number
  dur: number
  dx: number
  rot: number
  size: number
  alt: boolean
}

/** Deterministic flecks: petals first, then ribbon flecks, then lanterns; spread over the stage width. */
export function flecksFor(
  seed: number,
  petals: number,
  ribbons: number,
  lanterns: number
): Fleck[] {
  const rng = createRng(seed * 7919 + 13)
  const out: Fleck[] = []
  const kinds: [FleckKind, number][] = [
    ['petal', petals],
    ['ribbon', ribbons],
    ['lantern', lanterns]
  ]
  for (const [kind, n] of kinds) {
    for (let i = 0; i < n; i++) {
      out.push({
        kind,
        x: Math.round(rng() * 920) / 10 + 2,
        y: Math.round(rng() * 900) / 10,
        delay: Math.round(rng() * (kind === 'lantern' ? 1800 : 1400)),
        dur: kind === 'lantern' ? 3600 + Math.round(rng() * 1600) : 2600 + Math.round(rng() * 1800),
        dx: Math.round((rng() - 0.4) * (kind === 'lantern' ? 40 : 110)),
        rot: Math.round((rng() - 0.5) * 900),
        size:
          kind === 'petal'
            ? 7 + Math.round(rng() * 4)
            : kind === 'ribbon'
              ? 12 + Math.round(rng() * 6)
              : 9 + Math.round(rng() * 3),
        alt: rng() < 0.3
      })
    }
  }
  return out
}

/** Resting petals and ribbons lie on the terrace (bottom of the stage); resting lanterns hang in the sky. */
export const restY = (f: Pick<Fleck, 'kind' | 'y'>): number =>
  f.kind === 'lantern' ? 5 + (f.y / 100) * 22 : 86 + (f.y / 100) * 10

export function Flecks({
  seed,
  petals,
  ribbons,
  lanterns,
  animate
}: {
  seed: number
  petals: number
  ribbons: number
  lanterns: number
  animate: boolean
}): React.JSX.Element {
  const flecks = useMemo(
    () => flecksFor(seed, petals, ribbons, lanterns),
    [seed, petals, ribbons, lanterns]
  )
  return (
    <div className="dq-cel-flecks" aria-hidden="true" data-testid="celebration-flecks">
      {flecks.map((f, i) => {
        const w = f.kind === 'ribbon' ? Math.max(3, Math.round(f.size / 4)) : f.size
        const h = f.kind === 'lantern' ? Math.round(f.size * 1.3) : f.size
        return (
          <span
            key={i}
            className={`${CLASS[f.kind]}${f.alt ? ' dq-alt' : ''}${animate ? (f.kind === 'lantern' ? ' dq-rise' : ' dq-fall') : ''}`}
            style={
              {
                left: `${f.x}%`,
                top: animate ? (f.kind === 'lantern' ? '100%' : 0) : `${restY(f)}%`,
                width: w,
                height: h,
                '--d': `${f.delay}ms`,
                '--t': `${f.dur}ms`,
                '--dx': `${f.dx}px`,
                '--rot': `${f.rot}deg`
              } as React.CSSProperties
            }
          />
        )
      })}
    </div>
  )
}
