// Ukiyo-e material art (task S4): the 11 materials of the badge ladder as seals and lacquer finishes, drawn as one
// round seal in SVG. Every colour is a per-material token `--mat-<id>-<n>` (materials.css), used through
// `stop-color` and `fill` so the finishes follow the tokens. Decorative: the badge names itself (aria-label).
import { useId } from 'react'
import type { MaterialArtId } from '../../types'
import { BadgeSubject, badgeSubjectId } from './badgeSubjects'

type Stop = [offset: number, token: string]

interface Finish {
  /** The rim ring, a linear gradient along the diagonal. */
  rim: Stop[]
  /** The face: a linear or radial gradient. */
  face: { kind: 'linear' | 'radial'; stops: Stop[] }
  /** Decoration drawn over the face (a render function receiving the token prefix). */
  deco: (m: (n: number) => string) => React.ReactNode
}

const INK = 'var(--sumi, #242b34)'

/** Small gold-leaf flecks scattered over a face, in a fixed pattern. */
const FLECKS = [
  [33, 36, 1.6],
  [62, 30, 1.2],
  [70, 55, 1.8],
  [40, 66, 1.3],
  [55, 72, 1.1],
  [28, 54, 1.2]
] as const

function Flecks({ fill }: { fill: string }): React.JSX.Element {
  return (
    <g fill={fill} opacity=".8">
      {FLECKS.map(([x, y, r]) => (
        <rect
          key={`${x}${y}`}
          x={x}
          y={y}
          width={r * 2}
          height={r * 1.4}
          transform={`rotate(25 ${x} ${y})`}
        />
      ))}
    </g>
  )
}

const FINISH: Record<MaterialArtId, Finish> = {
  // silver leaf
  silver: {
    rim: [
      [0, 'var(--mat-silver-2)'],
      [0.5, 'var(--mat-silver-4)'],
      [1, 'var(--mat-silver-1)']
    ],
    face: {
      kind: 'linear',
      stops: [
        [0, 'var(--mat-silver-3)'],
        [0.45, 'var(--mat-silver-4)'],
        [1, 'var(--mat-silver-2)']
      ]
    },
    deco: () => (
      <>
        <path d="M24 60 L52 28" stroke="var(--mat-silver-1)" strokeWidth=".9" opacity=".35" />
        <path d="M34 70 L70 34" stroke="var(--mat-silver-1)" strokeWidth=".9" opacity=".25" />
        <Flecks fill="var(--mat-silver-4)" />
      </>
    )
  },
  // gold leaf
  gold: {
    rim: [
      [0, 'var(--mat-gold-1)'],
      [0.3, 'var(--mat-gold-3)'],
      [0.5, 'var(--mat-gold-4)'],
      [0.7, 'var(--mat-gold-2)'],
      [1, 'var(--mat-gold-1)']
    ],
    face: {
      kind: 'linear',
      stops: [
        [0, 'var(--mat-gold-2)'],
        [0.35, 'var(--mat-gold-3)'],
        [0.5, 'var(--mat-gold-4)'],
        [0.75, 'var(--mat-gold-2)'],
        [1, 'var(--mat-gold-1)']
      ]
    },
    deco: () => <Flecks fill="var(--mat-gold-4)" />
  },
  // mother-of-pearl
  diamond: {
    rim: [
      [0, 'var(--mat-diamond-1)'],
      [0.5, 'var(--mat-diamond-4)'],
      [1, 'var(--mat-diamond-5)']
    ],
    face: {
      kind: 'linear',
      stops: [
        [0, 'var(--mat-diamond-4)'],
        [0.3, 'var(--mat-diamond-2)'],
        [0.6, 'var(--mat-diamond-3)'],
        [0.85, 'var(--mat-diamond-5)'],
        [1, 'var(--mat-diamond-2)']
      ]
    },
    deco: () => (
      <g fill="none" stroke="var(--mat-diamond-1)" strokeWidth="1" opacity=".4">
        <path d="M22 62 Q50 30 78 62" />
        <path d="M28 70 Q50 44 72 70" />
        <path d="M34 78 Q50 58 66 78" />
      </g>
    )
  },
  // black lacquer with red cracks
  obsidian: {
    rim: [
      [0, 'var(--mat-obsidian-3)'],
      [1, 'var(--mat-obsidian-1)']
    ],
    face: {
      kind: 'radial',
      stops: [
        [0, 'var(--mat-obsidian-3)'],
        [0.55, 'var(--mat-obsidian-2)'],
        [1, 'var(--mat-obsidian-1)']
      ]
    },
    deco: () => (
      <g fill="none" strokeLinecap="round" strokeLinejoin="round">
        <path
          d="M30 28 L42 44 L36 58 L48 72 M42 44 L58 40 L66 28 M58 40 L64 58 L76 64"
          stroke="var(--mat-obsidian-crack-1)"
          strokeWidth="1.8"
        />
        <path
          d="M30 28 L42 44 L36 58 M58 40 L66 28 M64 58 L76 64"
          stroke="var(--mat-obsidian-crack-2)"
          strokeWidth=".7"
        />
      </g>
    )
  },
  // purple crystal
  crystal: {
    rim: [
      [0, 'var(--mat-crystal-3)'],
      [1, 'var(--mat-crystal-1)']
    ],
    face: {
      kind: 'radial',
      stops: [
        [0, 'var(--mat-crystal-3)'],
        [1, 'var(--mat-crystal-1)']
      ]
    },
    deco: () => (
      <g strokeLinejoin="round" stroke="var(--mat-crystal-1)" strokeWidth=".8">
        <path d="M50 18 L66 36 L50 50Z" fill="var(--mat-crystal-4)" />
        <path d="M50 18 L34 36 L50 50Z" fill="var(--mat-crystal-3)" />
        <path d="M66 36 L74 56 L50 50Z" fill="var(--mat-crystal-2)" />
        <path d="M34 36 L26 56 L50 50Z" fill="var(--mat-crystal-2)" />
        <path d="M26 56 L50 82 L50 50Z" fill="var(--mat-crystal-1)" />
        <path d="M74 56 L50 82 L50 50Z" fill="var(--mat-crystal-3)" />
      </g>
    )
  },
  // starry indigo
  starlight: {
    rim: [
      [0, 'var(--mat-starlight-4)'],
      [0.5, 'var(--mat-starlight-3)'],
      [1, 'var(--mat-starlight-2)']
    ],
    face: {
      kind: 'radial',
      stops: [
        [0, 'var(--mat-starlight-3)'],
        [0.55, 'var(--mat-starlight-2)'],
        [1, 'var(--mat-starlight-1)']
      ]
    },
    deco: () => (
      <>
        <path d="M60 28a16 16 0 1 0 6 26a13 13 0 0 1-6-26z" fill="var(--mat-starlight-4)" />
        <g fill="var(--mat-starlight-5)">
          <path d="M30 34 l1.6 3.4 3.4 1.6 -3.4 1.6 -1.6 3.4 -1.6 -3.4 -3.4 -1.6 3.4 -1.6z" />
          <path d="M70 66 l1.2 2.6 2.6 1.2 -2.6 1.2 -1.2 2.6 -1.2 -2.6 -2.6 -1.2 2.6 -1.2z" />
          <circle cx="40" cy="70" r="1.2" />
          <circle cx="24" cy="56" r=".9" />
          <circle cx="76" cy="40" r=".9" />
        </g>
      </>
    )
  },
  // vermilion lacquer with a gold rim
  master: {
    rim: [
      [0, 'var(--mat-master-5)'],
      [0.5, 'var(--mat-master-4)'],
      [1, 'var(--mat-master-5)']
    ],
    face: {
      kind: 'radial',
      stops: [
        [0, 'var(--mat-master-3)'],
        [0.6, 'var(--mat-master-2)'],
        [1, 'var(--mat-master-1)']
      ]
    },
    deco: () => (
      <>
        <circle cx="50" cy="50" r="30" fill="none" stroke="var(--mat-master-4)" strokeWidth="1.4" />
        <path
          d="M28 40 Q36 24 54 22"
          fill="none"
          stroke="#fff"
          strokeWidth="2.2"
          strokeLinecap="round"
          opacity=".45"
        />
      </>
    )
  },
  // ivory and gold
  grandmaster: {
    rim: [
      [0, 'var(--mat-grandmaster-4)'],
      [0.5, 'var(--mat-grandmaster-5)'],
      [1, 'var(--mat-grandmaster-1)']
    ],
    face: {
      kind: 'linear',
      stops: [
        [0, 'var(--mat-grandmaster-3)'],
        [0.5, 'var(--mat-grandmaster-2)'],
        [1, 'var(--mat-grandmaster-3)']
      ]
    },
    deco: () => (
      <>
        <circle
          cx="50"
          cy="50"
          r="30"
          fill="none"
          stroke="var(--mat-grandmaster-4)"
          strokeWidth="2"
        />
        <path
          d="M26 56 q6 -10 14 -2 t14 -2 t14 2 t6 -4"
          fill="none"
          stroke="var(--mat-grandmaster-1)"
          strokeWidth="1"
          opacity=".5"
        />
      </>
    )
  },
  // phoenix red
  legend: {
    rim: [
      [0, 'var(--mat-legend-5)'],
      [0.5, 'var(--mat-legend-4)'],
      [1, 'var(--mat-legend-3)']
    ],
    face: {
      kind: 'radial',
      stops: [
        [0, 'var(--mat-legend-3)'],
        [0.6, 'var(--mat-legend-2)'],
        [1, 'var(--mat-legend-1)']
      ]
    },
    deco: () => (
      <g strokeLinejoin="round">
        <path
          d="M50 76 C34 70 26 56 34 40 C34 50 42 52 44 44 C44 34 50 28 56 20 C56 32 68 38 66 54 C64 66 58 74 50 76z"
          fill="var(--mat-legend-4)"
          stroke="var(--mat-legend-1)"
          strokeWidth="1"
        />
        <path
          d="M50 70 C42 64 42 56 48 50 C48 56 54 56 56 50 C60 58 58 66 50 70z"
          fill="var(--mat-legend-5)"
        />
      </g>
    )
  },
  // jade
  myth: {
    rim: [
      [0, 'var(--mat-myth-5)'],
      [0.5, 'var(--mat-myth-3)'],
      [1, 'var(--mat-myth-5)']
    ],
    face: {
      kind: 'radial',
      stops: [
        [0, 'var(--mat-myth-3)'],
        [0.6, 'var(--mat-myth-2)'],
        [1, 'var(--mat-myth-1)']
      ]
    },
    deco: () => (
      <>
        <path
          d="M30 40 Q38 28 50 36 T70 38 M30 62 Q42 52 52 62 T72 60"
          fill="none"
          stroke="var(--mat-myth-4)"
          strokeWidth="1.8"
          strokeLinecap="round"
          opacity=".75"
        />
        <path
          d="M32 34 Q40 24 52 24"
          fill="none"
          stroke="#fff"
          strokeWidth="2"
          strokeLinecap="round"
          opacity=".4"
        />
      </>
    )
  },
  // iridescent pearl
  eternal: {
    rim: [
      [0, 'var(--mat-eternal-2)'],
      [0.35, 'var(--mat-eternal-4)'],
      [0.65, 'var(--mat-eternal-3)'],
      [1, 'var(--mat-eternal-2)']
    ],
    face: {
      kind: 'linear',
      stops: [
        [0, 'var(--mat-eternal-2)'],
        [0.3, 'var(--mat-eternal-4)'],
        [0.62, 'var(--mat-eternal-3)'],
        [1, 'var(--mat-eternal-2)']
      ]
    },
    deco: () => (
      <g fill="var(--mat-eternal-5)">
        <path d="M34 34 l1.8 4 4 1.8 -4 1.8 -1.8 4 -1.8 -4 -4 -1.8 4 -1.8z" />
        <path d="M68 62 l1.3 3 3 1.3 -3 1.3 -1.3 3 -1.3 -3 -3 -1.3 3 -1.3z" />
        <circle cx="64" cy="34" r="1.4" />
      </g>
    )
  }
}

/** One engraved motif per material, drawn in the centre of the face (a subject, not a tint). */
const MOTIFS: Record<MaterialArtId, string> = {
  silver:
    'M30 66Q44 56 54 44T70 30M38 59l-3-3M47 52l-2-4M58 41l3-1M42 56a2.4 2.4 0 1 0 .1 0M54 44a2.4 2.4 0 1 0 .1 0M64 35a2.2 2.2 0 1 0 .1 0',
  gold: 'M50 70V44M37 62L50 51L63 62M40 54L50 45L60 54M43 47L50 39L57 47M44 70h12',
  diamond: 'M50 28V72M31 39L69 61M31 61L69 39M46 33L50 37L54 33M46 67L50 63L54 67',
  obsidian: 'M28 64Q38 44 52 49Q62 53 67 40Q70 51 62 60M32 68h34M44 55q4-4 8 0',
  crystal: 'M30 66L45 38L54 52L61 42L72 66ZM45 38L50 54L54 52M38 66L45 52',
  starlight:
    'M50 34l2 5 5 2-5 2-2 5-2-5-5-2 5-2zM37 56l1.4 3.4 3.4 1.4-3.4 1.4-1.4 3.4-1.4-3.4-3.4-1.4 3.4-1.4zM63 54l1.2 3 3 1.2-3 1.2-1.2 3-1.2-3-3-1.2 3-1.2z',
  master: 'M32 60Q48 52 66 34M50 47Q58 41 55 31M45 53L36 68M47 50L40 44',
  grandmaster: 'M34 68Q44 55 50 36Q56 55 66 68M50 48Q42 51 37 58M50 48Q58 51 63 58M50 56v12',
  legend: 'M50 68C37 62 39 48 49 38C49 47 54 49 57 43C64 52 63 62 50 68ZM50 62C45 58 46 53 50 49',
  myth: 'M50 52a3 3 0 1 1 3 3a7 7 0 1 1-7-7a12 12 0 1 1 12 12M36 66q6 4 12 0M54 36q4-4 9 0',
  eternal:
    'M50 68Q38 59 43 47Q50 54 50 44Q50 54 57 47Q62 59 50 68ZM34 62Q44 57 50 68M66 62Q56 57 50 68'
}

const RIM_TICKS = Array.from({ length: 60 }, (_, i) => {
  const a = (i / 60) * Math.PI * 2
  const c = Math.cos(a)
  const sn = Math.sin(a)
  return `M${(50 + c * 40.2).toFixed(1)} ${(50 + sn * 40.2).toFixed(1)}L${(50 + c * 43).toFixed(1)} ${(50 + sn * 43).toFixed(1)}`
}).join('')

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

/** One material as a round seal; `empty` draws the blind-embossed socket of a badge not earned yet. */
export function MaterialArt({
  art,
  emblem
}: {
  art: MaterialArtId
  emblem?: string | undefined
}): React.JSX.Element {
  const uid = useId().replace(/[^a-zA-Z0-9]/g, '')
  const rim = `uk-rim-${uid}`
  const face = `uk-face-${uid}`
  const f = FINISH[art]
  return (
    <svg
      className="uk-mat-art"
      data-material={art}
      viewBox="0 0 100 100"
      aria-hidden="true"
      focusable="false"
    >
      <defs>
        <Gradient id={rim} stops={f.rim} />
        <Gradient id={face} stops={f.face.stops} radial={f.face.kind === 'radial'} />
        <clipPath id={`uk-clip-${uid}`}>
          <circle cx="50" cy="50" r="36" />
        </clipPath>
      </defs>
      <circle cx="50" cy="50" r="45" fill={`url(#${rim})`} stroke={INK} strokeWidth="2.5" />
      <circle cx="50" cy="50" r="37" fill={`url(#${face})`} stroke={INK} strokeWidth="1.6" />
      <g clipPath={`url(#uk-clip-${uid})`}>{f.deco((n) => `var(--mat-${art}-${n})`)}</g>
      <path d={RIM_TICKS} stroke={INK} strokeWidth=".7" opacity=".38" fill="none" />
      <circle cx="50" cy="50" r="33" fill="none" stroke={INK} strokeWidth=".7" opacity=".4" />
      {badgeSubjectId(emblem) ? (
        <BadgeSubject emblem={emblem} />
      ) : (
        <>
          <path
            d={MOTIFS[art]}
            fill="none"
            stroke={INK}
            strokeWidth="2.6"
            strokeLinecap="round"
            strokeLinejoin="round"
            opacity=".16"
            transform="translate(.8 1)"
          />
          <path
            d={MOTIFS[art]}
            fill="none"
            stroke="#fff"
            strokeWidth="1.4"
            strokeLinecap="round"
            strokeLinejoin="round"
            opacity=".62"
          />
        </>
      )}
      <path
        d="M22 36A31 31 0 0 1 40 20"
        stroke="#fff"
        strokeWidth="2.2"
        strokeLinecap="round"
        opacity=".5"
        fill="none"
      />
    </svg>
  )
}

/** The empty socket: a blind-embossed (karazuri) round outline, no colour. */
export function MaterialSocket(): React.JSX.Element {
  return (
    <svg className="uk-mat-socket" viewBox="0 0 100 100" aria-hidden="true" focusable="false">
      <circle className="uk-mat-lit" cx="48.4" cy="48.4" r="40" />
      <circle className="uk-mat-shade" cx="51.6" cy="51.6" r="40" />
      <circle className="uk-mat-blind" cx="50" cy="50" r="40" />
    </svg>
  )
}
