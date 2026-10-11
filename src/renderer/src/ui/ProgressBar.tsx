export type ProgressVariant = 'bar' | 'pips' | 'blocks' | 'strip' | 'alloc'

export interface ProgressBarProps {
  value: number
  max: number
  label: string
  /** CSS colour; default the jade token. */
  color?: string
  height?: number
  /** Skin shape (DS 5.8). Only sets data attributes and CSS variables; the DOM stays the same. */
  variant?: ProgressVariant
  /** Block count for `blocks` and `alloc`, pip count for `pips`. */
  segments?: number
  size?: 'S' | 'M' | 'L'
}

export function ProgressBar({
  value,
  max,
  label,
  color,
  height = 8,
  variant = 'bar',
  segments,
  size
}: ProgressBarProps): React.JSX.Element {
  const fraction = max > 0 ? Math.min(1, Math.max(0, value / max)) : 0
  const isBar = variant === 'bar'
  const vars: Record<string, string | number> = {}
  if (segments !== undefined) {
    if (variant === 'pips') vars['--pips'] = segments
    else vars['--segments'] = segments
  }
  const rootStyle = (isBar ? { height, ...vars } : vars) as React.CSSProperties
  const fillStyle: React.CSSProperties = { width: `${fraction * 100}%` }
  if (isBar) fillStyle.background = color ?? 'var(--jade)'
  else if (color) (fillStyle as Record<string, string>)['--meter-color'] = color
  return (
    <div
      role="progressbar"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={max}
      aria-valuenow={Math.min(max, Math.max(0, value))}
      data-variant={isBar ? undefined : variant}
      data-size={size}
      className="w-full overflow-hidden rounded-full bg-paper-sunken"
      style={rootStyle}
    >
      <div
        data-testid="progress-fill"
        className="h-full rounded-full transition-[width]"
        style={fillStyle}
      />
    </div>
  )
}
