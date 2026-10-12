// A Tokaido post station on a bay (vector master, deterministic): far ridges and kasumi, a bay with sails, a pagoda
// headland, pines and tiled roofs in the middle, and the teahouse, path, signpost and a moored boat in front. Also
// the lantern string (one lantern per chain log) and seeded sakura petals. Static: no animation, no filters.
import { useId } from 'react'
import { ArtSlot } from '../../_kit/ArtSlot'
import { ARTWORK } from '../assets/artwork'
import { LanternArt } from './Lantern'
import { VIEWBOX, SIGN } from './layout'
import { rng, type LanternState } from '../model'
import { Scenery } from './Scenery'
import { CEDAR, CEDAR_DEEP, INK, SAKURA, SHUD } from './palette'

export interface BackdropProps {
  seed: number
  lanterns: readonly LanternState[]
  flameLevel: 1 | 2 | 3 | 4
  /** The signpost post (absent for the empty camp). */
  post: boolean
}

/** Sakura petals at seeded places in the sky (7 to 9 of them). */
export function petals(seed: number): { x: number; y: number; r: number }[] {
  const rand = rng(seed + 11)
  const n = 7 + Math.floor(rand() * 3)
  return Array.from({ length: n }, () => ({
    x: Math.round(40 + rand() * 640),
    y: Math.round(-14 + rand() * 210),
    r: Math.round(rand() * 50 - 25)
  }))
}

/** Where lantern i hangs: along a sagging cord across the top of the sky. */
export function lanternSlots(n: number): { x: number; y: number; s: number; cordY: number }[] {
  if (n <= 0) return []
  const pitch = Math.min(26, 640 / n)
  const s = Math.min(0.62, (pitch * 0.76) / 34)
  const x0 = 24
  const span = pitch * n
  const sag = (x: number): number => {
    const t = (x - x0) / Math.max(1, span)
    return 6 + 14 * Math.sin(Math.PI * Math.min(1, Math.max(0, t)))
  }
  return Array.from({ length: n }, (_, i) => {
    const x = x0 + pitch * (i + 0.5)
    return { x, y: sag(x), s, cordY: sag(x) }
  })
}

export function Backdrop({ seed, lanterns, flameLevel, post }: BackdropProps): React.JSX.Element {
  const uid = useId().replace(/[^a-zA-Z0-9]/g, '')
  const slots = lanternSlots(lanterns.length)
  const cord =
    slots.length > 0
      ? `M16 ${slots[0].cordY - 1} ` +
        slots.map((p) => `L${p.x.toFixed(1)} ${p.cordY.toFixed(1)}`).join(' ') +
        ` L${(slots[slots.length - 1].x + 12).toFixed(1)} ${(slots[slots.length - 1].cordY - 1).toFixed(1)}`
      : ''
  return (
    <>
      <ArtSlot
        id="ukiyoe.home"
        src={ARTWORK.home}
        className="uk-scene-slot"
        fallback={<Scenery uid={uid} />}
      />
      <svg
        className="uk-scene-art uk-scene-over"
        viewBox={VIEWBOX}
        preserveAspectRatio="xMidYMid slice"
        aria-hidden="true"
        focusable="false"
      >
        {/* signpost post: the plate is HTML */}
        {post ? (
          <g transform={`translate(${SIGN.x} ${SIGN.foot})`}>
            <path d="M-12 0L-5 -22M12 0L5 -22" stroke={INK} strokeWidth="4" strokeLinecap="round" />
            <path
              d="M-12 0L-5 -22M12 0L5 -22"
              stroke={CEDAR}
              strokeWidth="2"
              strokeLinecap="round"
            />
            <rect
              x="-4.5"
              y="-76"
              width="9"
              height="76"
              fill={CEDAR}
              stroke={INK}
              strokeWidth="1.5"
            />
            <path d="M-1.5 -70V-6M1.5 -64V-14" stroke={CEDAR_DEEP} strokeWidth=".6" />
            <path d="M-7 0h14" stroke={INK} strokeWidth="2.6" strokeLinecap="round" />
          </g>
        ) : null}
        {/* sakura petals */}
        <g fill={SAKURA} stroke={SHUD} strokeWidth=".8">
          {petals(seed).map((p, i) => (
            <path
              key={i}
              d="M0 0q3-5 7-3q2 3-1 6q-4 1-6-3z"
              transform={`translate(${p.x} ${p.y}) rotate(${p.r})`}
            />
          ))}
        </g>
        {/* the lantern string: one per log of the chain */}
        {slots.length > 0 ? (
          <g data-testid="camp-lanterns" data-count={slots.length}>
            <path d={cord} fill="none" stroke={INK} strokeWidth="1.4" strokeLinejoin="round" />
            {slots.map((p, i) => (
              <g
                key={i}
                transform={`translate(${(p.x - 17 * p.s).toFixed(1)} ${p.y.toFixed(1)}) scale(${p.s.toFixed(3)})`}
              >
                <LanternArt state={lanterns[i]} level={flameLevel} />
              </g>
            ))}
          </g>
        ) : null}
      </svg>
    </>
  )
}
