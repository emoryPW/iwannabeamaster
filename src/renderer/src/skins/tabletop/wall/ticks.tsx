// Shared bits of the tabletop material art: the ink colour and a ring of short ticks.
export const INK = 'var(--ink, #2b1e16)'

/** A ring of short ticks (a coin's milled edge or an astrolabe's scale). */
export function Ticks({
  r,
  n,
  len,
  stroke,
  width = 1.2
}: {
  r: number
  n: number
  len: number
  stroke: string
  width?: number
}): React.JSX.Element {
  return (
    <g stroke={stroke} strokeWidth={width} strokeLinecap="round">
      {Array.from({ length: n }, (_, i) => {
        const a = (i / n) * Math.PI * 2
        const c = Math.cos(a)
        const s = Math.sin(a)
        return (
          <line
            key={i}
            x1={50 + c * (r - len)}
            y1={50 + s * (r - len)}
            x2={50 + c * r}
            y2={50 + s * r}
          />
        )
      })}
    </g>
  )
}
