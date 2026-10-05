export interface RingProps {
  value: number
  max: number
  /** Accessible text, for example "12 of 30 min". */
  label: string
  size?: number
  stroke?: number
  color?: string
  children?: React.ReactNode
}

/** Progress ring; the label doubles as the text alternative. */
export function Ring({
  value,
  max,
  label,
  size = 96,
  stroke = 8,
  color = 'var(--jade)',
  children
}: RingProps): React.JSX.Element {
  const r = (size - stroke) / 2
  const c = 2 * Math.PI * r
  const fraction = max > 0 ? Math.min(1, Math.max(0, value / max)) : 0
  return (
    <div
      role="img"
      aria-label={label}
      className="relative inline-flex items-center justify-center"
      style={{ width: size, height: size }}
    >
      <svg width={size} height={size} aria-hidden="true" style={{ transform: 'rotate(-90deg)' }}>
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke="var(--line)"
          strokeWidth={stroke}
        />
        <circle
          data-testid="ring-arc"
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke={color}
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={c}
          strokeDashoffset={c * (1 - fraction)}
        />
      </svg>
      {children ? <div className="absolute text-center text-sm">{children}</div> : null}
    </div>
  )
}
