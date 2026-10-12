// Tabletop material art (task S4): one round medallion per material (the treasures are drawn in finish.tsx).
// Decorative: the badge names itself (aria-label).
import { useId } from 'react'
import type { MaterialArtId } from '../../types'
import { FINISH, type Stop } from './finish'
import { BadgeSubject } from './badgeSubjects'
import { INK } from './ticks'

function Gradient({
  id,
  stops,
  radial
}: {
  id: string
  stops: Stop[]
  radial?: boolean
}): React.JSX.Element {
  const body = stops.map(([o, c]) => <stop key={`${o}${c}`} offset={o} style={{ stopColor: c }} />)
  return radial ? (
    <radialGradient id={id} cx="0.38" cy="0.32" r="0.8">
      {body}
    </radialGradient>
  ) : (
    <linearGradient id={id} x1="0" y1="0" x2="1" y2="1">
      {body}
    </linearGradient>
  )
}

/** One material as a round medallion with its treasure. */
export function MaterialArt({
  art,
  emblem
}: {
  art: MaterialArtId
  emblem?: string | undefined
}): React.JSX.Element {
  const uid = useId().replace(/[^a-zA-Z0-9]/g, '')
  const rim = `tt-rim-${uid}`
  const face = `tt-face-${uid}`
  const f = FINISH[art]
  return (
    <svg
      className="tt-mat-art"
      data-material={art}
      viewBox="0 0 100 100"
      aria-hidden="true"
      focusable="false"
    >
      <defs>
        <Gradient id={rim} stops={f.rim} />
        <Gradient id={face} stops={f.face.stops} radial={f.face.kind === 'radial'} />
        <clipPath id={`tt-clip-${uid}`}>
          <circle cx="50" cy="50" r="36" />
        </clipPath>
      </defs>
      <circle cx="50" cy="50" r="45" fill={`url(#${rim})`} stroke={INK} strokeWidth="2.5" />
      <circle cx="50" cy="50" r="37" fill={`url(#${face})`} stroke={INK} strokeWidth="1.6" />
      <g clipPath={`url(#tt-clip-${uid})`}>{f.deco()}</g>
      <BadgeSubject emblem={emblem} />
    </svg>
  )
}

/** The empty socket: a blank parchment circle with a dashed edge, no colour. */
export function MaterialSocket(): React.JSX.Element {
  return (
    <svg className="tt-mat-socket" viewBox="0 0 100 100" aria-hidden="true" focusable="false">
      <circle className="tt-mat-lit" cx="48.4" cy="48.4" r="40" />
      <circle className="tt-mat-shade" cx="51.6" cy="51.6" r="40" />
      <circle className="tt-mat-blind" cx="50" cy="50" r="40" />
    </svg>
  )
}
