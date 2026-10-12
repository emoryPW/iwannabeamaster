// Shared pieces of the danqing material art: gradient and finish types, the gradient element and the sparkle.

export type Stop = [offset: number, token: string]

export interface Grad {
  name: string
  stops: Stop[]
  /** 'v' top to bottom, 'd' diagonal (default), 'r' radial from the upper left. */
  kind?: 'v' | 'd' | 'r'
}

export interface Finish {
  grads: Grad[]
  /** The picture: `g(name)` is the `url(#...)` of a gradient of this badge. */
  draw: (g: (name: string) => string) => React.ReactNode
}

export const INK = 'var(--lacquer-deep, #150e0c)'

export function Gradient({ id, grad }: { id: string; grad: Grad }): React.JSX.Element {
  const body = grad.stops.map(([o, c]) => (
    <stop key={`${o}${c}`} offset={o} style={{ stopColor: c }} />
  ))
  if (grad.kind === 'r')
    return (
      <radialGradient id={id} cx="0.38" cy="0.32" r="0.8">
        {body}
      </radialGradient>
    )
  const v = grad.kind === 'v'
  return (
    <linearGradient id={id} x1="0" y1="0" x2={v ? 0 : 1} y2="1">
      {body}
    </linearGradient>
  )
}

/** A four-point sparkle centred on (x, y). */
export function Spark({
  x,
  y,
  r,
  fill
}: {
  x: number
  y: number
  r: number
  fill: string
}): React.JSX.Element {
  const k = r * 0.28
  return (
    <path
      d={`M${x} ${y - r}L${x + k} ${y - k}L${x + r} ${y}L${x + k} ${y + k}L${x} ${y + r}L${x - k} ${y + k}L${x - r} ${y}L${x - k} ${y - k}Z`}
      fill={fill}
    />
  )
}
