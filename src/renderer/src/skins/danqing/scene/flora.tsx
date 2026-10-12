// Small plant and sky pieces of the painting: a cloud, a pine with needle fans, a bamboo stalk.
import { needles } from './paint'
import { EARTH_DEEP, GREEN, INK, JADE_DEEP, OCHRE, OCHRE_DEEP, WOOD } from './palette'

export function Cloud({
  x,
  y,
  s,
  o
}: {
  x: number
  y: number
  s: number
  o: number
}): React.JSX.Element {
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`} opacity={o} fill="none" strokeLinecap="round">
      <path
        d="M4 22Q-4 20 0 13Q4 6 12 10Q14 0 25 3Q34 -3 41 6Q52 3 54 12Q62 14 58 21Q64 24 58 28H12Q4 28 4 22Z"
        fill="#f8f0dc"
        stroke={OCHRE}
        strokeWidth="0.9"
      />
      <path d="M16 18Q20 12 26 16T34 15M38 20Q42 14 47 18" stroke={OCHRE_DEEP} strokeWidth="0.6" />
      <path d="M-10 31H18M44 33H78M8 36H34" stroke={OCHRE} strokeWidth="0.7" opacity="0.75" />
    </g>
  )
}

/** A pine in its own box: feet at (0,0), about 60 tall at scale 1. Trunk with bark lines, needle fans on the limbs. */
export function Pine({
  x,
  y,
  s,
  seed
}: {
  x: number
  y: number
  s: number
  seed: number
}): React.JSX.Element {
  const limbs: readonly (readonly [number, number, number, number])[] = [
    [-2, -20, -24, -26],
    [1, -32, 22, -38],
    [-1, -44, -18, -52],
    [0, -54, 14, -62]
  ]
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <path
        d="M-3 0Q-5 -22 -1 -38Q2 -52 0 -66L2 -66Q4 -50 3 -38Q1 -22 3 0Z"
        fill={WOOD}
        stroke={INK}
        strokeWidth="0.5"
      />
      <path
        d="M-1 -4Q0 -14 -1 -24M1 -30Q2 -40 1 -52"
        fill="none"
        stroke={EARTH_DEEP}
        strokeWidth="0.4"
      />
      {limbs.map(([x0, y0, x1, y1], i) => (
        <g key={i}>
          <path
            d={`M${x0} ${y0}Q${(x0 + x1) / 2} ${y0 - 6} ${x1} ${y1}`}
            fill="none"
            stroke={WOOD}
            strokeWidth="1.1"
            strokeLinecap="round"
          />
          <ellipse cx={x1} cy={y1 + 1} rx="14" ry="5.5" fill={JADE_DEEP} opacity="0.22" />
          <path
            d={needles(x1, y1 + 2, 15, 20, seed + i * 7, 220)}
            fill="none"
            stroke={JADE_DEEP}
            strokeWidth="0.55"
            strokeLinecap="round"
          />
        </g>
      ))}
      <path
        d={needles(0, -66, 13, 16, seed + 90, 240)}
        fill="none"
        stroke={JADE_DEEP}
        strokeWidth="0.55"
        strokeLinecap="round"
      />
    </g>
  )
}

/** A bamboo stalk with nodes and a few leaf blades. */
export function Bamboo({
  x,
  y,
  h,
  lean,
  seed
}: {
  x: number
  y: number
  h: number
  lean: number
  seed: number
}): React.JSX.Element {
  const nodes = Math.floor(h / 15)
  return (
    <g fill="none" strokeLinecap="round">
      <path
        d={`M${x} ${y}Q${x + lean * 0.4} ${y - h / 2} ${x + lean} ${y - h}`}
        stroke={GREEN[3]}
        strokeWidth="2.4"
      />
      <path
        d={`M${x} ${y}Q${x + lean * 0.4} ${y - h / 2} ${x + lean} ${y - h}`}
        stroke={INK}
        strokeWidth="0.5"
        opacity="0.5"
      />
      {Array.from({ length: nodes }, (_, i) => {
        const t = (i + 1) / (nodes + 1)
        const nx = x + lean * t
        const ny = y - h * t
        return <path key={i} d={`M${nx - 1.8} ${ny}h3.6`} stroke={INK} strokeWidth="0.6" />
      })}
      <path
        d={`M${x + lean} ${y - h}l-14 6M${x + lean} ${y - h}l12 8M${x + lean} ${y - h + 8}l-12 8M${x + lean * 0.7} ${y - h * 0.7}l11 5`}
        stroke={JADE_DEEP}
        strokeWidth="1.3"
        opacity={0.5 + (seed % 3) * 0.1}
      />
    </g>
  )
}
