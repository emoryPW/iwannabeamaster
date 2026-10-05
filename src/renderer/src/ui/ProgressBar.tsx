export interface ProgressBarProps {
  value: number
  max: number
  label: string
  /** CSS colour; default the jade token. */
  color?: string
  height?: number
}

export function ProgressBar({
  value,
  max,
  label,
  color = 'var(--jade)',
  height = 8
}: ProgressBarProps): React.JSX.Element {
  const fraction = max > 0 ? Math.min(1, Math.max(0, value / max)) : 0
  return (
    <div
      role="progressbar"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={max}
      aria-valuenow={Math.min(max, Math.max(0, value))}
      className="w-full overflow-hidden rounded-full bg-paper-sunken"
      style={{ height }}
    >
      <div
        data-testid="progress-fill"
        className="h-full rounded-full transition-[width]"
        style={{ width: `${fraction * 100}%`, background: color }}
      />
    </div>
  )
}
