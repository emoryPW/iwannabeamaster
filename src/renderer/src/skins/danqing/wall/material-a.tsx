// Danqing material finishes 1/2: silver ingot, gold bars, diamond, obsidian, purple crystal, star map.
import type { MaterialArtId } from '../../types'
import { INK, Spark, type Finish } from './material-kit'

/** One gold bar: a front face and a narrower top face. */
function Bar({
  x,
  y,
  w,
  g
}: {
  x: number
  y: number
  w: number
  g: (n: string) => string
}): React.JSX.Element {
  const h = 15
  return (
    <g strokeLinejoin="round" stroke="var(--mat-gold-1)" strokeWidth="1.2">
      <path d={`M${x + 6} ${y - 9}H${x + w - 6}L${x + w} ${y}H${x}Z`} fill="var(--mat-gold-4)" />
      <rect x={x} y={y} width={w} height={h} rx="1.5" fill={g('bar')} />
      <path
        d={`M${x + 5} ${y + 4}H${x + w - 5}`}
        stroke="var(--mat-gold-4)"
        strokeWidth="1.4"
        opacity=".7"
      />
    </g>
  )
}

/** One prism of a crystal cluster: base centre at (0, 0), half width w, height h. */
function Prism({ w, h }: { w: number; h: number }): React.JSX.Element {
  const hb = h * 0.72
  const m = hb - w * 0.5
  return (
    <g strokeLinejoin="round" stroke="var(--mat-crystal-1)" strokeWidth=".9">
      <path d={`M${-w} 0V${-hb}L0 ${-m}V0Z`} fill="var(--mat-crystal-2)" />
      <path d={`M0 0V${-m}L${w} ${-hb}V0Z`} fill="var(--mat-crystal-1)" />
      <path d={`M${-w} ${-hb}L0 ${-h}L0 ${-m}Z`} fill="var(--mat-crystal-3)" />
      <path d={`M0 ${-h}L${w} ${-hb}L0 ${-m}Z`} fill="var(--mat-crystal-4)" />
    </g>
  )
}

const CONSTELLATION: ReadonlyArray<readonly [number, number]> = [
  [29, 38],
  [41, 29],
  [55, 36],
  [64, 50],
  [54, 63],
  [38, 60]
]

export const FINISH_A: Partial<Record<MaterialArtId, Finish>> = {
  // silver ingot (yuanbao)
  silver: {
    grads: [
      {
        name: 'body',
        stops: [
          [0, 'var(--mat-silver-4)'],
          [0.5, 'var(--mat-silver-3)'],
          [1, 'var(--mat-silver-1)']
        ]
      },
      {
        name: 'dome',
        kind: 'v',
        stops: [
          [0, 'var(--mat-silver-4)'],
          [1, 'var(--mat-silver-2)']
        ]
      }
    ],
    draw: (g) => (
      <g transform="translate(0 -2)" strokeLinejoin="round">
        <path
          d="M10 44C8 33 21 29 29 38C40 31 60 31 71 38C79 29 92 33 90 44C88 59 73 72 61 73H39C27 72 12 59 10 44Z"
          fill={g('body')}
          stroke={INK}
          strokeWidth="2"
        />
        <path
          d="M29 44C29 33 71 33 71 44C71 54 29 54 29 44Z"
          fill={g('dome')}
          stroke="var(--mat-silver-1)"
          strokeWidth="1.2"
        />
        <path
          d="M35 42Q50 36 65 42"
          fill="none"
          stroke="var(--mat-silver-4)"
          strokeWidth="1.8"
          strokeLinecap="round"
        />
        <path
          d="M18 46Q20 56 30 64M82 46Q80 56 70 64"
          fill="none"
          stroke="var(--mat-silver-1)"
          strokeWidth="1.1"
          opacity=".6"
        />
      </g>
    )
  },
  // gold bars, stacked
  gold: {
    grads: [
      {
        name: 'bar',
        kind: 'v',
        stops: [
          [0, 'var(--mat-gold-4)'],
          [0.45, 'var(--mat-gold-3)'],
          [1, 'var(--mat-gold-1)']
        ]
      }
    ],
    draw: (g) => (
      <g transform="translate(0 -3)">
        <Bar x={10} y={64} w={38} g={g} />
        <Bar x={52} y={64} w={38} g={g} />
        <Bar x={31} y={44} w={38} g={g} />
        <Spark x={78} y={30} r={7} fill="var(--mat-gold-4)" />
      </g>
    )
  },
  // diamond-cut crystal
  diamond: {
    grads: [],
    draw: () => (
      <g strokeLinejoin="round" stroke="var(--mat-diamond-1)" strokeWidth="1">
        <path d="M34 24H66L58 40H42Z" fill="var(--mat-diamond-4)" />
        <path d="M18 40L34 24L42 40Z" fill="var(--mat-diamond-3)" />
        <path d="M82 40L66 24L58 40Z" fill="var(--mat-diamond-2)" />
        <path d="M18 40H42L50 80Z" fill="var(--mat-diamond-2)" />
        <path d="M42 40H58L50 80Z" fill="var(--mat-diamond-3)" />
        <path d="M58 40H82L50 80Z" fill="var(--mat-diamond-1)" />
        <path d="M34 24L42 40M66 24L58 40" fill="none" />
        <Spark x={72} y={20} r={9} fill="var(--mat-diamond-5)" />
        <Spark x={26} y={64} r={5} fill="var(--mat-diamond-5)" />
      </g>
    )
  },
  // obsidian lacquer slab with red cracks and a gilt hairline
  obsidian: {
    grads: [
      {
        name: 'slab',
        kind: 'r',
        stops: [
          [0, 'var(--mat-obsidian-3)'],
          [0.55, 'var(--mat-obsidian-2)'],
          [1, 'var(--mat-obsidian-1)']
        ]
      }
    ],
    draw: (g) => (
      <g strokeLinecap="round" strokeLinejoin="round">
        <path
          d="M30 18L68 14L85 46L71 83L32 81L15 49Z"
          fill={g('slab')}
          stroke="var(--mat-obsidian-3)"
          strokeWidth="2.5"
        />
        <path d="M30 18L68 14L56 33L40 36Z" fill="var(--mat-obsidian-3)" opacity=".7" />
        <path
          d="M36 27L63 24L76 47L65 74L38 72L26 49Z"
          fill="none"
          stroke="var(--gilt, #d9b45a)"
          strokeWidth="1"
          strokeDasharray="3 3"
          opacity=".7"
        />
        <path
          d="M40 36L46 52L38 62L50 78M46 52L62 48L70 36M62 48L66 64L78 70"
          fill="none"
          stroke="var(--mat-obsidian-crack-1)"
          strokeWidth="2.4"
        />
        <path
          d="M40 36L46 52L38 62M62 48L70 36M66 64L78 70"
          fill="none"
          stroke="var(--mat-obsidian-crack-2)"
          strokeWidth=".9"
        />
      </g>
    )
  },
  // purple crystal cluster
  crystal: {
    grads: [],
    draw: () => (
      <g transform="translate(0 -2)">
        <g transform="translate(26 84) rotate(-16)">
          <Prism w={8} h={38} />
        </g>
        <g transform="translate(74 84) rotate(15)">
          <Prism w={8} h={32} />
        </g>
        <g transform="translate(50 86)">
          <Prism w={12} h={66} />
        </g>
        <Spark x={72} y={26} r={6} fill="var(--mat-crystal-4)" />
      </g>
    )
  },
  // star map: a night disc with a gilt ring, ticks and a constellation
  starlight: {
    grads: [
      {
        name: 'sky',
        kind: 'r',
        stops: [
          [0, '#3a2c66'],
          [1, '#130d26']
        ]
      }
    ],
    draw: (g) => (
      <g>
        <circle
          cx="50"
          cy="50"
          r="41"
          fill={g('sky')}
          stroke="var(--mat-starlight-2)"
          strokeWidth="3"
        />
        <circle
          cx="50"
          cy="50"
          r="33"
          fill="none"
          stroke="var(--mat-starlight-1)"
          strokeWidth=".9"
          strokeDasharray="1.5 3"
        />
        <path
          d="M50 9V15M50 85V91M9 50H15M85 50H91M21 21L25 25M75 75L79 79M79 21L75 25M25 75L21 79"
          stroke="var(--mat-starlight-3)"
          strokeWidth="1.6"
          strokeLinecap="round"
        />
        <path
          d={`M${CONSTELLATION.map((p) => p.join(' ')).join('L')}`}
          fill="none"
          stroke="var(--mat-starlight-3)"
          strokeWidth=".9"
          opacity=".75"
        />
        <path
          d="M64 50L72 36"
          fill="none"
          stroke="var(--mat-starlight-3)"
          strokeWidth=".9"
          opacity=".75"
        />
        {CONSTELLATION.map(([x, y], i) => (
          <Spark key={`${x}${y}`} x={x} y={y} r={i % 2 ? 4 : 5.5} fill="var(--mat-starlight-4)" />
        ))}
        <Spark x={72} y={36} r={6} fill="var(--mat-starlight-5)" />
        <circle cx="30" cy="70" r="1.2" fill="var(--mat-starlight-3)" />
        <circle cx="70" cy="68" r="1.2" fill="var(--mat-starlight-3)" />
        <circle cx="22" cy="48" r="1" fill="var(--mat-starlight-3)" />
      </g>
    )
  }
}
