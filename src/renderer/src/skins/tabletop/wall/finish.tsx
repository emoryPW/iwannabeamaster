// Tabletop material finishes (task S4): the 11 materials of the badge ladder as tabletop treasures, each lying on a round
// medallion (silver coin, gold coin, cut gem, obsidian shard with ember cracks, crystal geode, star chart, red-gold
// master seal, winged grand-master crest, phoenix feather, jade dragon figurine, prismatic astrolabe). Every colour
// is a per-material token `--mat-<id>-<n>` (materials.css), used through `stop-color`, `fill` and `stroke`, so the
// finishes follow the tokens. Decorative: the badge names itself (aria-label).
import type { MaterialArtId } from '../../types'
import { INK, Ticks } from './ticks'

export type Stop = [offset: number, token: string]

export interface Finish {
  /** The rim ring, a linear gradient along the diagonal. */
  rim: Stop[]
  /** The face: a linear or radial gradient. */
  face: { kind: 'linear' | 'radial'; stops: Stop[] }
  /** The treasure drawn over the face (receives the token helper: m(n) = var(--mat-<art>-<n>)). */
  deco: () => React.ReactNode
}

const BRASS: Stop[] = [
  [0, 'var(--brass-lt, #e3bf68)'],
  [0.5, 'var(--brass, #c79a3a)'],
  [1, 'var(--leather, #6b4428)']
]
const DARK_FACE: Finish['face'] = {
  kind: 'radial',
  stops: [
    [0, 'var(--leather, #6b4428)'],
    [1, 'var(--leather-dk, #3b2616)']
  ]
}

export const FINISH: Record<MaterialArtId, Finish> = {
  // silver coin
  silver: {
    rim: [
      [0, 'var(--mat-silver-2)'],
      [0.5, 'var(--mat-silver-4)'],
      [1, 'var(--mat-silver-1)']
    ],
    face: {
      kind: 'linear',
      stops: [
        [0, 'var(--mat-silver-4)'],
        [0.5, 'var(--mat-silver-3)'],
        [1, 'var(--mat-silver-2)']
      ]
    },
    deco: () => (
      <>
        <Ticks r={35} n={28} len={4} stroke="var(--mat-silver-1)" />
        <g fill="none" stroke={INK} strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M50 26 L72 34 V52 C72 64 62 72 50 77 C38 72 28 64 28 52 V34 Z" />
          <path d="M50 26 V77 M28 50 H72" strokeWidth="1.4" />
        </g>
      </>
    )
  },
  // gold coin
  gold: {
    rim: [
      [0, 'var(--mat-gold-3)'],
      [0.45, 'var(--mat-gold-2)'],
      [0.7, 'var(--mat-gold-1)'],
      [1, 'var(--mat-gold-3)']
    ],
    face: {
      kind: 'linear',
      stops: [
        [0, 'var(--mat-gold-4)'],
        [0.5, 'var(--mat-gold-3)'],
        [1, 'var(--mat-gold-2)']
      ]
    },
    deco: () => (
      <>
        <Ticks r={35} n={28} len={4} stroke="var(--mat-gold-1)" />
        <g fill="none" stroke={INK} strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M30 66 L28 38 L40 50 L50 32 L60 50 L72 38 L70 66 Z" fill="var(--mat-gold-2)" />
          <path d="M31 72 H69" />
        </g>
        <circle cx="28" cy="36" r="2.4" fill={INK} />
        <circle cx="50" cy="30" r="2.4" fill={INK} />
        <circle cx="72" cy="36" r="2.4" fill={INK} />
      </>
    )
  },
  // cut gem (the diamond slot)
  diamond: {
    rim: BRASS,
    face: DARK_FACE,
    deco: () => (
      <g strokeLinejoin="round" stroke="var(--mat-diamond-1)" strokeWidth="1">
        <path d="M30 40 L40 28 H60 L70 40 L50 78 Z" fill="var(--mat-diamond-2)" />
        <path d="M30 40 H70 L50 78 Z" fill="var(--mat-diamond-3)" />
        <path d="M40 28 L36 40 L50 78 L50 40 Z" fill="var(--mat-diamond-4)" opacity=".85" />
        <path d="M60 28 L64 40 L50 78 L50 40 Z" fill="var(--mat-diamond-5)" opacity=".7" />
        <path d="M40 28 L50 40 L60 28 Z" fill="var(--mat-diamond-4)" />
        <path d="M30 40 H70" fill="none" />
      </g>
    )
  },
  // obsidian shard with ember cracks
  obsidian: {
    rim: [
      [0, 'var(--mat-obsidian-3)'],
      [0.5, 'var(--brass, #c79a3a)'],
      [1, 'var(--mat-obsidian-1)']
    ],
    face: {
      kind: 'radial',
      stops: [
        [0, 'var(--leather, #6b4428)'],
        [1, 'var(--leather-dk, #3b2616)']
      ]
    },
    deco: () => (
      <>
        <circle cx="50" cy="52" r="26" fill="var(--mat-obsidian-crack-1)" opacity=".18" />
        <path
          d="M52 16 L66 36 L62 52 L72 70 L52 82 L36 74 L30 54 L40 34 Z"
          fill="var(--mat-obsidian-3)"
          stroke={INK}
          strokeWidth="1.6"
          strokeLinejoin="round"
        />
        <path d="M52 16 L40 34 L50 50 Z" fill="var(--mat-obsidian-2)" />
        <path d="M66 36 L62 52 L50 50 Z" fill="var(--mat-obsidian-1)" opacity=".7" />
        <g fill="none" strokeLinecap="round" strokeLinejoin="round">
          <path
            d="M50 24 L47 40 L56 52 L48 64 L54 76"
            stroke="var(--mat-obsidian-crack-1)"
            strokeWidth="2.2"
          />
          <path
            d="M47 40 L38 48 M56 52 L66 58"
            stroke="var(--mat-obsidian-crack-1)"
            strokeWidth="1.4"
          />
          <path
            d="M50 24 L47 40 L56 52 L48 64"
            stroke="var(--mat-obsidian-crack-2)"
            strokeWidth=".8"
          />
        </g>
      </>
    )
  },
  // crystal geode
  crystal: {
    rim: [
      [0, 'var(--leather, #6b4428)'],
      [0.5, 'var(--brass-lt, #e3bf68)'],
      [1, 'var(--leather-dk, #3b2616)']
    ],
    face: {
      kind: 'radial',
      stops: [
        [0, 'var(--mat-crystal-1)'],
        [1, 'var(--leather-dk, #3b2616)']
      ]
    },
    deco: () => (
      <>
        <path
          d="M50 17 C70 17 83 32 83 50 C83 70 68 83 50 83 C31 83 17 70 17 50 C17 31 31 17 50 17Z"
          fill="var(--leather, #6b4428)"
          stroke={INK}
          strokeWidth="1.6"
        />
        <path
          d="M50 25 C65 25 75 36 75 50 C75 65 64 75 50 75 C36 75 25 65 25 50 C25 36 36 25 50 25Z"
          fill="var(--mat-crystal-1)"
        />
        <g strokeLinejoin="round" stroke={INK} strokeWidth=".9">
          <path d="M50 74 L44 46 L50 30 L56 46 Z" fill="var(--mat-crystal-3)" />
          <path d="M34 70 L32 52 L38 42 L44 52 L42 70 Z" fill="var(--mat-crystal-2)" />
          <path d="M66 70 L68 52 L62 42 L56 52 L58 70 Z" fill="var(--mat-crystal-2)" />
          <path d="M50 30 L56 46 L50 74 Z" fill="var(--mat-crystal-4)" opacity=".8" />
        </g>
      </>
    )
  },
  // star chart (starlight)
  starlight: {
    rim: BRASS,
    face: {
      kind: 'radial',
      stops: [
        [0, 'var(--mat-starlight-3)'],
        [0.6, 'var(--mat-starlight-2)'],
        [1, 'var(--mat-starlight-1)']
      ]
    },
    deco: () => (
      <>
        <g fill="none" stroke="var(--mat-starlight-4)" strokeWidth=".8" opacity=".6">
          <circle cx="50" cy="50" r="30" />
          <circle cx="50" cy="50" r="18" strokeDasharray="2 3" />
          <path d="M50 18 V82 M18 50 H82" />
        </g>
        <path
          d="M30 62 L42 44 L56 52 L68 32 L74 56"
          fill="none"
          stroke="var(--mat-starlight-4)"
          strokeWidth="1.2"
          strokeLinejoin="round"
        />
        <g fill="var(--mat-starlight-5)">
          {[
            [30, 62, 2.4],
            [42, 44, 2.8],
            [56, 52, 2],
            [68, 32, 3.2],
            [74, 56, 2.2],
            [36, 30, 1.2],
            [60, 72, 1.4]
          ].map(([x, y, r]) => (
            <circle key={`${x}${y}`} cx={x} cy={y} r={r} />
          ))}
        </g>
      </>
    )
  },
  // red-gold master seal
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
        <circle
          cx="50"
          cy="50"
          r="30"
          fill="none"
          stroke="var(--mat-master-4)"
          strokeWidth="1.6"
          strokeDasharray="2 3"
        />
        <path
          d="M50 28 L56 43 L72 44 L60 54 L64 70 L50 61 L36 70 L40 54 L28 44 L44 43 Z"
          fill="var(--mat-master-4)"
          stroke="var(--mat-master-1)"
          strokeWidth="1.2"
          strokeLinejoin="round"
        />
        <path
          d="M28 38 Q36 24 54 22"
          fill="none"
          stroke="#fff"
          strokeWidth="2.2"
          strokeLinecap="round"
          opacity=".4"
        />
      </>
    )
  },
  // winged grand-master crest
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
        <g
          fill="var(--mat-grandmaster-4)"
          stroke="var(--mat-grandmaster-1)"
          strokeWidth="1.2"
          strokeLinejoin="round"
        >
          <path d="M44 40 C34 30 22 32 14 38 C22 38 26 42 28 46 C22 46 20 50 18 54 C24 52 28 54 30 58 C28 60 28 64 30 68 C36 62 40 60 46 60 Z" />
          <path d="M56 40 C66 30 78 32 86 38 C78 38 74 42 72 46 C78 46 80 50 82 54 C76 52 72 54 70 58 C72 60 72 64 70 68 C64 62 60 60 54 60 Z" />
        </g>
        <g fill="none" stroke="var(--mat-grandmaster-1)" strokeWidth=".8" opacity=".7">
          <path d="M42 44 C34 40 28 42 24 46 M42 50 C34 48 30 50 27 54 M42 56 C36 56 33 58 31 62" />
          <path d="M58 44 C66 40 72 42 76 46 M58 50 C66 48 70 50 73 54 M58 56 C64 56 67 58 69 62" />
        </g>
        <path
          d="M50 30 L64 36 V52 C64 62 58 70 50 74 C42 70 36 62 36 52 V36 Z"
          fill="var(--oxblood, #7e1f1f)"
          stroke="var(--mat-grandmaster-1)"
          strokeWidth="1.8"
          strokeLinejoin="round"
        />
        <path
          d="M50 40 L53 47 L60 48 L55 53 L56 60 L50 56 L44 60 L45 53 L40 48 L47 47 Z"
          fill="var(--mat-grandmaster-4)"
        />
      </>
    )
  },
  // phoenix feather (legend)
  legend: {
    rim: [
      [0, 'var(--mat-legend-5)'],
      [0.5, 'var(--mat-legend-4)'],
      [1, 'var(--mat-legend-3)']
    ],
    face: {
      kind: 'radial',
      stops: [
        [0, 'var(--mat-legend-2)'],
        [0.6, 'var(--mat-legend-1)'],
        [1, 'var(--leather-dk, #3b2616)']
      ]
    },
    deco: () => (
      <g strokeLinejoin="round" strokeLinecap="round">
        <path
          d="M72 18 C50 22 34 40 32 62 C31 70 33 76 35 80 C37 70 42 60 52 52 C44 62 40 72 40 82 C58 80 72 62 74 42 C75 34 74 26 72 18Z"
          fill="var(--mat-legend-3)"
          stroke="var(--mat-legend-5)"
          strokeWidth="1.2"
        />
        <path
          d="M70 24 C58 28 46 40 40 58 C46 46 56 36 68 30Z"
          fill="var(--mat-legend-5)"
          opacity=".8"
        />
        <path
          d="M72 26 C60 42 48 58 36 82"
          fill="none"
          stroke="var(--mat-legend-4)"
          strokeWidth="1.8"
        />
        <path
          d="M58 52 C66 50 70 44 72 40 M52 62 C60 60 66 54 68 50"
          fill="none"
          stroke="var(--mat-legend-5)"
          strokeWidth="1"
          opacity=".7"
        />
      </g>
    )
  },
  // jade dragon figurine (myth)
  myth: {
    rim: [
      [0, 'var(--mat-myth-5)'],
      [0.5, 'var(--mat-myth-3)'],
      [1, 'var(--mat-myth-5)']
    ],
    face: {
      kind: 'radial',
      stops: [
        [0, 'var(--mat-myth-1)'],
        [1, 'var(--leather-dk, #3b2616)']
      ]
    },
    deco: () => (
      <>
        <ellipse cx="50" cy="76" rx="22" ry="4.5" fill="var(--mat-myth-5)" opacity=".85" />
        <path
          d="M24 66 C20 52 32 46 40 52 C48 58 44 44 38 38 C34 30 40 22 50 22 C60 22 64 30 62 36 L72 34 L66 42 C70 48 66 56 60 56 C52 56 56 66 62 68 C68 70 74 66 76 62 C76 72 68 76 60 74 C50 72 44 62 38 62 C32 62 28 68 24 66Z"
          fill="var(--mat-myth-2)"
          stroke="var(--mat-myth-4)"
          strokeWidth="1.2"
          strokeLinejoin="round"
        />
        <path
          d="M30 56 C36 54 44 62 48 66 M44 44 C48 48 56 50 58 46"
          fill="none"
          stroke="var(--mat-myth-3)"
          strokeWidth="1.6"
          strokeLinecap="round"
        />
        <circle cx="52" cy="30" r="2" fill="var(--mat-myth-5)" />
        <path
          d="M44 24 L40 16 M54 22 L58 15"
          stroke="var(--mat-myth-5)"
          strokeWidth="2"
          strokeLinecap="round"
        />
      </>
    )
  },
  // prismatic astrolabe (eternal)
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
        [1, 'var(--mat-eternal-1)']
      ]
    },
    deco: () => (
      <>
        <Ticks r={33} n={36} len={4} stroke={INK} width={1} />
        <g fill="none" stroke={INK} strokeWidth="1.4">
          <circle cx="50" cy="50" r="24" />
          <circle cx="50" cy="50" r="13" strokeDasharray="2 2.5" />
          <ellipse cx="50" cy="56" rx="24" ry="14" />
        </g>
        <path
          d="M50 22 L56 50 L50 78 L44 50 Z"
          fill="var(--mat-eternal-5)"
          stroke={INK}
          strokeWidth="1.4"
          strokeLinejoin="round"
          opacity=".9"
        />
        <path
          d="M22 50 L50 44 L78 50 L50 56 Z"
          fill="var(--mat-eternal-2)"
          stroke={INK}
          strokeWidth="1.2"
          strokeLinejoin="round"
          opacity=".85"
        />
        <circle cx="50" cy="50" r="3.4" fill={INK} />
      </>
    )
  }
}
