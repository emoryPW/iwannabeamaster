// Hand-drawn SVG pieces of the danqing celebration stage, ported from the approved mockup (art.js): night sky,
// blue-green ridges with gilt outlines, 祥云 clouds, the paifang gate, the summit pavilion, lanterns, the scholar and
// the flying ribbons (飞天飘带). Colours are skin variables with the palette hex as fallback; all pieces are decorative.

const v = (name: string, hex: string): string => `var(--${name}, ${hex})`

export const K = {
  lacquer: v('lacquer', '#1a1210'),
  deep: v('lacquer-deep', '#150e0c'),
  panel: v('lacquer-panel', '#241713'),
  moon: v('moon', '#eae2cf'),
  mute: v('mute', '#b8ac94'),
  cinnabar: v('cinnabar', '#c2412d'),
  cinnabarFill: v('cinnabar-fill', '#a3301e'),
  jade: v('mineral', '#3e9c7a'),
  azurite: v('azurite', '#2f6f8f'),
  ochre: v('ochre', '#b8742e'),
  gilt: v('gilt', '#d9b45a'),
  giltDeep: v('gilt-deep', '#8a6a22'),
  giltLight: v('gilt-light', '#f6e3a0')
} as const

/** A flying ribbon path: a travelling wave from x0 to x1 around y. Points are rounded so the markup is stable. */
export function ribbonPath(
  x0: number,
  x1: number,
  y: number,
  amp: number,
  waves: number,
  phase = 0
): string {
  const steps = 24
  let d = ''
  for (let i = 0; i <= steps; i++) {
    const t = i / steps
    const x = x0 + (x1 - x0) * t
    const taper = 0.35 + 0.65 * Math.sin(Math.PI * t)
    const yy = y + Math.sin(t * Math.PI * 2 * waves + phase) * amp * taper
    d += `${i === 0 ? 'M' : 'L'}${x.toFixed(1)} ${yy.toFixed(1)}`
  }
  return d
}

/** One flying ribbon: a wide soft band and a thin bright core. `delay` is in seconds (CSS var --rd). */
export function Ribbon({
  d,
  color,
  core,
  width = 5,
  delay = 0
}: {
  d: string
  color: string
  core: string
  width?: number
  delay?: number
}): React.JSX.Element {
  const style = { '--rd': `${delay}s` } as React.CSSProperties
  return (
    <g data-testid="celebration-ribbon" className="dq-ribbon" style={style}>
      <path
        d={d}
        pathLength={1}
        fill="none"
        stroke={color}
        strokeWidth={width}
        strokeLinecap="round"
        strokeLinejoin="round"
        opacity=".85"
      />
      <path
        d={d}
        pathLength={1}
        fill="none"
        stroke={core}
        strokeWidth={Math.max(1, width / 4)}
        strokeLinecap="round"
        strokeLinejoin="round"
        opacity=".9"
      />
    </g>
  )
}

export function SkyDefs(): React.JSX.Element {
  return (
    <defs>
      <linearGradient id="dqc-sky" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#150e12" />
        <stop offset=".55" stopColor="#3b2120" />
        <stop offset="1" stopColor="#6a3a26" />
      </linearGradient>
      <linearGradient id="dqc-dawn" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#1d1320" />
        <stop offset=".45" stopColor="#5a2c2a" />
        <stop offset=".8" stopColor="#b8742e" />
        <stop offset="1" stopColor="#f0c878" />
      </linearGradient>
      <linearGradient id="dqc-far" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#3a82a3" />
        <stop offset="1" stopColor="#1e4a5e" />
      </linearGradient>
      <linearGradient id="dqc-mid" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#3e9c7a" />
        <stop offset="1" stopColor="#1f5a46" />
      </linearGradient>
      <linearGradient id="dqc-ter" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#7a4a26" />
        <stop offset="1" stopColor="#2a1a12" />
      </linearGradient>
      <radialGradient id="dqc-glow">
        <stop offset="0" stopColor="#ffb070" stopOpacity=".85" />
        <stop offset="1" stopColor="#ffb070" stopOpacity="0" />
      </radialGradient>
      <radialGradient id="dqc-halo">
        <stop offset="0" stopColor="#eae2cf" stopOpacity=".4" />
        <stop offset="1" stopColor="#eae2cf" stopOpacity="0" />
      </radialGradient>
      <radialGradient id="dqc-gold">
        <stop offset="0" stopColor="#f6e3a0" stopOpacity=".7" />
        <stop offset="1" stopColor="#d9b45a" stopOpacity="0" />
      </radialGradient>
    </defs>
  )
}

const STARS: readonly (readonly [number, number])[] = [
  [20, 18],
  [64, 40],
  [118, 14],
  [170, 30],
  [214, 12],
  [262, 36],
  [330, 14],
  [346, 60],
  [34, 76]
]

export function Sky({ dawn = false }: { dawn?: boolean }): React.JSX.Element {
  return (
    <>
      <rect width="360" height="200" fill={dawn ? 'url(#dqc-dawn)' : 'url(#dqc-sky)'} />
      {!dawn &&
        STARS.map(([x, y]) => (
          <circle key={`${x}-${y}`} cx={x} cy={y} r="1.2" fill={K.giltLight} />
        ))}
    </>
  )
}

export function Moon({ x, y, r = 16 }: { x: number; y: number; r?: number }): React.JSX.Element {
  return (
    <g data-testid="celebration-moon">
      <circle cx={x} cy={y} r={r * 2.6} fill="url(#dqc-halo)" />
      <circle cx={x} cy={y} r={r} fill={K.moon} />
      <circle cx={x - r * 0.3} cy={y - r * 0.25} r={r * 0.92} fill="#f3eddd" />
    </g>
  )
}

/** 祥云: a lacquer cloud with gilt line scrolls. */
export function Cloud({
  x,
  y,
  s = 1,
  o = 0.85
}: {
  x: number
  y: number
  s?: number
  o?: number
}): React.JSX.Element {
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`} opacity={o}>
      <path
        d="M0 26Q-2 14 10 14Q14 2 28 8Q40 0 50 12Q64 10 62 24Q70 28 64 36H6Q-4 34 0 26Z"
        fill="#2a1a1c"
        stroke={K.gilt}
        strokeWidth="1.6"
      />
      <path
        d="M20 22A6 6 0 1 1 26 28M44 24A5 5 0 1 1 49 29"
        fill="none"
        stroke={K.gilt}
        strokeWidth="1.4"
      />
    </g>
  )
}

const FAR =
  'M0 130L30 104L58 122L90 78L130 118L162 96L200 126L236 70L276 120L312 96L344 118L360 104'
const MID = 'M0 152L40 124L76 144L122 112L170 148L214 128L262 152L306 120L360 148'

/** Blue-green mountains in two ridges with gilt outlines, a mist band and the terrace below. */
export function Mountains({ dim = false }: { dim?: boolean }): React.JSX.Element {
  return (
    <g opacity={dim ? 0.55 : 1}>
      <path d={`${FAR}V170H0Z`} fill="url(#dqc-far)" />
      <path d="M90 78L99 94L82 94ZM236 70L246 88L226 88Z" fill={K.moon} opacity=".35" />
      <path d={FAR} fill="none" stroke={K.gilt} strokeWidth="1.2" opacity=".75" />
      <path d={`${MID}V176H0Z`} fill="url(#dqc-mid)" />
      <path d={MID} fill="none" stroke={K.gilt} strokeWidth="1.2" opacity=".7" />
      <ellipse cx="120" cy="150" rx="110" ry="6" fill={K.moon} opacity=".12" />
      <ellipse cx="270" cy="142" rx="90" ry="5" fill={K.moon} opacity=".1" />
    </g>
  )
}

/** The stone terrace: a bronze-brown ground with brick joints. */
export function Terrace(): React.JSX.Element {
  const joints: React.JSX.Element[] = []
  for (let r = 0; r < 2; r++) {
    const y = 176 + r * 12
    joints.push(
      <path key={`h${r}`} d={`M0 ${y}H360`} stroke={K.deep} strokeWidth="1" opacity=".7" />
    )
    for (let c = 0; c < 9; c++) {
      const x = c * 44 + (r % 2) * 22
      joints.push(
        <path key={`v${r}-${c}`} d={`M${x} ${y}v12`} stroke={K.deep} strokeWidth="1" opacity=".7" />
      )
    }
  }
  return (
    <g>
      <path d="M0 166Q90 156 180 164T360 162V200H0Z" fill="url(#dqc-ter)" />
      <path
        d="M0 166Q90 156 180 164T360 162"
        fill="none"
        stroke={K.gilt}
        strokeWidth="1"
        opacity=".6"
      />
      {joints}
    </g>
  )
}

export type GateState = 'past' | 'cur' | 'fut'

/** The paifang gate, 34 units wide, feet at y = 4. */
export function Gate({ state }: { state: GateState }): React.JSX.Element {
  const roof = state === 'cur' ? K.gilt : state === 'past' ? K.cinnabar : K.panel
  const pil = state === 'cur' ? K.cinnabar : state === 'past' ? K.cinnabarFill : K.panel
  const line = state === 'fut' ? K.mute : K.giltLight
  return (
    <g
      data-testid="celebration-gate"
      data-state={state}
      stroke={line}
      strokeWidth="1.2"
      strokeLinejoin="round"
      strokeDasharray={state === 'fut' ? '3 2' : undefined}
    >
      <rect x="-10" y="-8" width="3.5" height="12" fill={pil} />
      <rect x="6.5" y="-8" width="3.5" height="12" fill={pil} />
      <rect x="-11" y="-9" width="22" height="3.5" fill={pil} />
      <path d="M-17 -19Q-11 -14 -9 -15H9Q11 -14 17 -19L14 -10H-14Z" fill={roof} />
    </g>
  )
}

/** A hanging lantern: cap, body and glow. Origin at the hanging point. */
export function Lantern({
  lit,
  gold = false
}: {
  lit: boolean
  gold?: boolean
}): React.JSX.Element {
  return (
    <g data-testid="celebration-lantern" data-lit={lit || undefined}>
      {lit && <circle cx="0" cy="11" r="15" fill="url(#dqc-glow)" />}
      <path d="M0 0v3" stroke={K.gilt} strokeWidth="1.2" />
      <ellipse
        cx="0"
        cy="11"
        rx="5.5"
        ry="7.5"
        fill={lit ? (gold ? K.giltLight : '#e0553a') : K.panel}
        stroke={K.gilt}
        strokeWidth="1.2"
      />
      <path d="M-3 5h6M-3 17h6" stroke={K.gilt} strokeWidth="1" />
    </g>
  )
}

/** The summit pavilion (山亭), about 150 wide and 90 tall, feet at y = 0, centred on x = 0. */
export function Pavilion({ lit = true }: { lit?: boolean }): React.JSX.Element {
  return (
    <g data-testid="celebration-pavilion" transform="translate(-116 -240)">
      <rect x="58" y="232" width="116" height="8" fill="#2c2a30" stroke={K.gilt} />
      {[70, 96, 138, 162].map((x) => (
        <rect key={x} x={x} y="196" width="6" height="36" fill={K.cinnabar} />
      ))}
      <rect x="68" y="214" width="106" height="4" fill={K.cinnabarFill} />
      <path
        d="M40 198Q62 204 70 188L162 188Q172 204 192 198L174 208H58Z"
        fill="#2c2a30"
        stroke={K.gilt}
        strokeWidth="1.6"
      />
      <path
        d="M66 188Q92 184 100 170H132Q140 184 166 188Z"
        fill="#34323a"
        stroke={K.gilt}
        strokeWidth="1.6"
      />
      <path d="M116 170V154" stroke={K.gilt} strokeWidth="2" />
      <circle cx="116" cy="152" r="4" fill={K.cinnabar} stroke={K.gilt} />
      {lit && <circle cx="116" cy="212" r="22" fill="url(#dqc-glow)" />}
      <ellipse cx="116" cy="212" rx="6" ry="8" fill={lit ? '#e0553a' : K.panel} stroke={K.gilt} />
    </g>
  )
}

export function Pine(): React.JSX.Element {
  return (
    <g>
      <path d="M-3 0L-2 -44L2 -44L3 0Z" fill="#4a2a18" />
      {(
        [
          [-34, 18, 8.3],
          [-52, 14, 7.1],
          [-68, 10, 5.8]
        ] as const
      ).map(([cy, rx, ry]) => (
        <ellipse
          key={cy}
          cx="0"
          cy={cy}
          rx={rx}
          ry={ry}
          fill="#1f5a46"
          stroke={K.gilt}
          strokeWidth="1"
        />
      ))}
    </g>
  )
}

/** A signpost tablet on a post, feet at y = 0. */
export function Signpost(): React.JSX.Element {
  return (
    <g>
      <path d="M0 0V-46" stroke="#6a4224" strokeWidth="4" />
      <rect
        x="-16"
        y="-62"
        width="32"
        height="18"
        fill="#3a2a12"
        stroke={K.gilt}
        strokeWidth="1.4"
      />
      <path
        d="M-10 -56h20M-10 -50h14"
        stroke={K.giltLight}
        strokeWidth="1.4"
        strokeLinecap="round"
      />
    </g>
  )
}

/** The scholar with a lantern pole, feet at y = 0, about 100 units tall (the mockup hero, simplified). */
export function Scholar(): React.JSX.Element {
  return (
    <g data-testid="celebration-scholar">
      <ellipse cx="0" cy="2" rx="26" ry="6" fill="#000" opacity=".4" />
      <path d="M-12 -12V0H-3V-12ZM3 -12V0H12V-12Z" fill={K.deep} />
      <path d="M-15 -66L15 -66L24 -8H-24Z" fill={K.azurite} stroke={K.gilt} strokeWidth="1" />
      <path d="M-15 -66L0 -48L15 -66L10 -68L0 -56L-10 -68Z" fill={K.cinnabar} />
      <rect x="-18" y="-38" width="36" height="6" fill={K.gilt} />
      <path d="M27 -96V6" stroke="#6a4224" strokeWidth="3" />
      <circle cx="27" cy="-84" r="18" fill="url(#dqc-glow)" opacity=".8" />
      <ellipse cx="27" cy="-84" rx="7" ry="9" fill="#e0553a" stroke={K.gilt} strokeWidth="1.4" />
      <circle cx="0" cy="-77" r="12" fill="#e2b58c" />
      <path d="M-13 -78Q-13 -94 0 -94T13 -78Q10 -86 0 -86T-13 -78Z" fill={K.deep} />
      <circle cx="0" cy="-98" r="5.5" fill={K.deep} />
      <path d="M-8 -97H8" stroke={K.gilt} strokeWidth="2" />
      <circle cx="-4.5" cy="-76" r="1.4" fill={K.deep} />
      <circle cx="4.5" cy="-76" r="1.4" fill={K.deep} />
    </g>
  )
}

/** A square gilt-rimmed seal (印) with a short text, 28 units; scale it with a parent transform. */
export function SealPlate({
  text,
  gold = false
}: {
  text: string
  gold?: boolean
}): React.JSX.Element {
  return (
    <g data-testid="celebration-seal">
      <rect
        x="-14"
        y="-14"
        width="28"
        height="28"
        rx="3"
        fill={gold ? K.giltDeep : K.cinnabarFill}
        stroke={K.gilt}
        strokeWidth="2"
      />
      <rect
        x="-10.5"
        y="-10.5"
        width="21"
        height="21"
        rx="1.5"
        fill="none"
        stroke={K.gilt}
        strokeWidth=".8"
        opacity=".8"
      />
      <text
        x="0"
        y="6"
        textAnchor="middle"
        fontSize={text.length > 2 ? 11 : 15}
        fontWeight="700"
        fill={gold ? K.giltLight : K.moon}
        style={{ fontFamily: 'var(--font-num, serif)' }}
      >
        {text}
      </text>
    </g>
  )
}
