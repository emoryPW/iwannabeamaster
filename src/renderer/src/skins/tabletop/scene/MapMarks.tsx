// Small drawn marks of the atlas plate: the compass rose, a grove of trees, a bridge and a ship (no words, no numbers).
import { INK, INK2, OXBLOOD, PAPER_MUTE, PARCH, PARCH_LT, WAX } from './palette'
import type { Tree } from './terrain'

const f = (n: number): string => String(Math.round(n * 10) / 10)

// ---- compass rose ----
export function Rose({ x, y, r }: { x: number; y: number; r: number }): React.JSX.Element {
  const star = (n: number, a: number, b: number, off = 0): string =>
    Array.from({ length: n * 2 }, (_, i) => {
      const t = (i / (n * 2)) * Math.PI * 2 - Math.PI / 2 + off
      const rad = i % 2 === 0 ? a : b
      return `${i === 0 ? 'M' : 'L'}${f(Math.cos(t) * rad)} ${f(Math.sin(t) * rad)}`
    }).join('') + 'Z'
  const ticks = Array.from({ length: 64 }, (_, i) => {
    const t = (i / 64) * Math.PI * 2
    const r0 = i % 8 === 0 ? 0.74 : i % 4 === 0 ? 0.8 : 0.86
    return `M${f(Math.cos(t) * r * r0)} ${f(Math.sin(t) * r * r0)}L${f(Math.cos(t) * r * 0.92)} ${f(Math.sin(t) * r * 0.92)}`
  }).join('')
  // the four cardinal points, each split into a lit and a shaded half
  const half = (sign: 1 | -1): string =>
    [0, 1, 2, 3]
      .map((k) => {
        const a = (k / 4) * Math.PI * 2 - Math.PI / 2
        const tip = { x: Math.cos(a) * r * 0.72, y: Math.sin(a) * r * 0.72 }
        const w = {
          x: Math.cos(a + sign * 1.5708) * r * 0.1,
          y: Math.sin(a + sign * 1.5708) * r * 0.1
        }
        return `M0 0L${f(w.x)} ${f(w.y)}L${f(tip.x)} ${f(tip.y)}Z`
      })
      .join('')
  // a small fleur-de-lis on the north point (an emblem, not a letter)
  const lily = `M0 ${f(-r * 0.2)}c${f(-r * 0.1)} ${f(-r * 0.05)} ${f(-r * 0.14)} ${f(-r * 0.16)} ${f(-r * 0.04)} ${f(-r * 0.24)}c${f(r * 0.02)} ${f(r * 0.04)} ${f(r * 0.03)} ${f(r * 0.06)} ${f(r * 0.04)} ${f(r * 0.1)}c${f(r * 0.01)} ${f(-r * 0.04)} ${f(r * 0.02)} ${f(-r * 0.06)} ${f(r * 0.04)} ${f(-r * 0.1)}c${f(r * 0.1)} ${f(r * 0.08)} ${f(r * 0.06)} ${f(r * 0.19)} ${f(-r * 0.04)} ${f(r * 0.24)}`
  return (
    <g transform={`translate(${x} ${y})`}>
      <circle r={r * 1.04} fill={PARCH_LT} fillOpacity=".55" />
      <circle r={r} fill="none" stroke={INK} strokeWidth="1.3" />
      <circle r={r * 0.94} fill="none" stroke={INK} strokeWidth="0.5" />
      <circle r={r * 0.6} fill="none" stroke={INK2} strokeWidth="0.5" strokeDasharray="1.5 2" />
      <path d={ticks} stroke={INK} strokeWidth="0.6" />
      <path
        d={star(8, r * 0.58, r * 0.2, Math.PI / 8)}
        fill={PAPER_MUTE}
        stroke={INK}
        strokeWidth="0.5"
      />
      <path
        d={star(16, r * 0.5, r * 0.3, Math.PI / 16)}
        fill="none"
        stroke={INK2}
        strokeWidth="0.4"
      />
      <path d={half(1)} fill={INK} />
      <path d={half(-1)} fill={PARCH_LT} stroke={INK} strokeWidth="0.7" strokeLinejoin="round" />
      <path
        d={lily}
        fill={OXBLOOD}
        stroke={INK}
        strokeWidth="0.7"
        strokeLinejoin="round"
        transform={`translate(0 ${f(-r * 0.62)}) scale(0.8)`}
      />
      <circle r={r * 0.07} fill={PARCH} stroke={INK} strokeWidth="0.8" />
    </g>
  )
}

export function Grove({ list }: { list: Tree[] }): React.JSX.Element {
  return (
    <g>
      {list.map((t, i) => (
        <g key={i}>
          <path d={t.trunk} fill={INK2} />
          <path d={t.body} fill="#C3C79B" stroke={INK} strokeWidth="0.45" strokeLinejoin="round" />
          <path d={t.rim} fill="none" stroke={PARCH_LT} strokeWidth="0.4" opacity=".8" />
        </g>
      ))}
    </g>
  )
}

export function Bridge({ x, y, a }: { x: number; y: number; a: number }): React.JSX.Element {
  return (
    <g transform={`translate(${x} ${y}) rotate(${a})`}>
      <path d="M-5 -2.2h10v4.4h-10z" fill={PARCH_LT} stroke={INK} strokeWidth="0.7" />
      <path d="M-3 -2.2v4.4M0 -2.2v4.4M3 -2.2v4.4" stroke={INK} strokeWidth="0.4" />
    </g>
  )
}

export function Ship({ x, y, s }: { x: number; y: number; s: number }): React.JSX.Element {
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`} stroke={INK} strokeLinejoin="round">
      <path d="M-9 0h18l-4 5h-10z" fill={PARCH_LT} strokeWidth="0.8" />
      <path d="M0 0V-17" strokeWidth="0.8" />
      <path d="M0 -16q9 5 8 13h-8z" fill={PARCH_LT} strokeWidth="0.7" />
      <path d="M0 -14q-7 4 -6 11h6z" fill={PARCH} strokeWidth="0.7" />
      <path d="M0 -17l5 1.6-5 1.6" fill={WAX} strokeWidth="0.5" />
      <path d="M-12 7q3 -2 6 0t6 0t6 0t6 0" fill="none" strokeWidth="0.6" />
    </g>
  )
}
