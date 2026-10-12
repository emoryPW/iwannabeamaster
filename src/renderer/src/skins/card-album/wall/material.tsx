// Card Album material art (task S4): the 11 materials of the badge ladder as foils on a mini trading card (silver foil,
// gold foil, diamond prism, obsidian black with red veins, crystal violet, starfield, red-gold master, ivory-gold
// grand master, phoenix flame, jade, holographic rainbow), drawn as one portrait card in SVG. Every colour is a
// per-material token `--mat-<id>-<n>` (materials.css), used through `stop-color` and `fill` so the foils follow the
// tokens. Decorative: the badge names itself (aria-label).
import { useId } from 'react'
import type { MaterialArtId } from '../../types'
import { Subject, badgeSubject } from './subjects'

type Stop = [offset: number, token: string]

interface Finish {
  /** The face: a linear or radial gradient. */
  face: { kind: 'linear' | 'radial'; stops: Stop[] }
  /** Decoration drawn over the face (a render function receiving the token prefix). */
  deco: (m: (n: number) => string) => React.ReactNode
}

const INK = 'var(--ink, #25201a)'

/** Small foil flecks scattered over a face, in a fixed pattern. */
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
  // silver foil
  silver: {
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
  // gold foil
  gold: {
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
  // diamond prism foil
  diamond: {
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
  // obsidian black foil with red veins
  obsidian: {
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
          stroke="var(--mat-obsidian-vein-1)"
          strokeWidth="1.8"
        />
        <path
          d="M30 28 L42 44 L36 58 M58 40 L66 28 M64 58 L76 64"
          stroke="var(--mat-obsidian-vein-2)"
          strokeWidth=".7"
        />
      </g>
    )
  },
  // crystal violet foil
  crystal: {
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
  // starfield foil
  starlight: {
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
  // red-gold master foil
  master: {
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
  // ivory-gold grand master foil
  grandmaster: {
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
  // phoenix flame foil
  legend: {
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
  // jade foil
  myth: {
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
  // holographic rainbow (eternal)
  eternal: {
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

/** The rim: the mockup's foil gradient (light, body, light) of the material. */
const RIM: Record<MaterialArtId, Stop[]> = Object.fromEntries(
  (
    [
      'silver',
      'gold',
      'diamond',
      'obsidian',
      'crystal',
      'starlight',
      'master',
      'grandmaster',
      'legend',
      'myth'
    ] as const
  ).map((id) => [
    id,
    [
      [0, `var(--mat-${id}-1)`],
      [0.5, `var(--mat-${id}-2)`],
      [1, `var(--mat-${id}-3)`]
    ] satisfies Stop[]
  ])
) as Record<MaterialArtId, Stop[]>
RIM.eternal = [
  [0, 'var(--mat-eternal-1)'],
  [0.22, 'var(--mat-eternal-2)'],
  [0.44, 'var(--mat-eternal-3)'],
  [0.66, 'var(--mat-eternal-4)'],
  [0.88, 'var(--mat-eternal-5)'],
  [1, 'var(--mat-eternal-6)']
]

/** One material as a mini card: a foil rim, a foil window with the material's decoration and a soft sheen. */
export function MaterialArt({
  art,
  emblem
}: {
  art: MaterialArtId
  emblem?: string | undefined
}): React.JSX.Element {
  const uid = useId().replace(/[^a-zA-Z0-9]/g, '')
  const rim = `ca-rim-${uid}`
  const face = `ca-face-${uid}`
  const f = FINISH[art]
  const subject = badgeSubject(emblem)
  return (
    <svg
      className="ca-mat-art"
      data-material={art}
      viewBox="0 0 80 100"
      aria-hidden="true"
      focusable="false"
    >
      <defs>
        <Gradient id={rim} stops={RIM[art]} />
        <Gradient id={face} stops={f.face.stops} radial={f.face.kind === 'radial'} />
        <clipPath id={`ca-clip-${uid}`}>
          <rect x="9" y="9" width="62" height="82" rx="5" />
        </clipPath>
      </defs>
      <rect
        x="2"
        y="2"
        width="76"
        height="96"
        rx="9"
        fill={`url(#${rim})`}
        stroke={INK}
        strokeWidth="1.2"
      />
      <rect
        x="5"
        y="5"
        width="70"
        height="90"
        rx="6.5"
        fill="none"
        stroke="#fff"
        strokeOpacity=".5"
        strokeWidth=".7"
      />
      <rect
        x="9"
        y="9"
        width="62"
        height="82"
        rx="5"
        fill={`url(#${face})`}
        stroke={INK}
        strokeOpacity=".7"
        strokeWidth=".9"
      />
      <g clipPath={`url(#ca-clip-${uid})`}>
        <g transform="translate(40 50) scale(.78) translate(-50 -50)">
          {f.deco((n) => `var(--mat-${art}-${n})`)}
        </g>
        <path d="M9 9h38L9 62z" fill="#fff" opacity=".16" />
        {subject ? (
          <g data-badge-subject={subject}>
            <circle cx="40" cy="48" r="21" fill="var(--paper-raised)" opacity=".92" />
            <circle
              cx="40"
              cy="48"
              r="21"
              fill="none"
              stroke={`var(--mat-${art}-2)`}
              strokeWidth="1.2"
            />
            <g transform="translate(22.500 30.500) scale(.88)">
              <Subject id={subject} />
            </g>
          </g>
        ) : null}
        <path d="M9 79h62v12H9z" fill="#000" opacity=".18" />
        <path d="M9 79h62" stroke="#fff" strokeOpacity=".45" strokeWidth=".7" />
      </g>
    </svg>
  )
}

/** The empty socket: a card back outline, dashed, no colour. */
export function MaterialSocket(): React.JSX.Element {
  return (
    <svg className="ca-mat-socket" viewBox="0 0 80 100" aria-hidden="true" focusable="false">
      <rect className="ca-mat-blind" x="3" y="3" width="74" height="94" rx="9" />
      <path className="ca-mat-lattice" d="M12 30L40 10L68 30L40 50L12 70L40 90L68 70L40 50Z" />
    </svg>
  )
}
