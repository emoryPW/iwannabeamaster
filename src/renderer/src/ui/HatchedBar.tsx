export interface BarSegment {
  id: string
  value: number
  label: string
  color?: string
  /** Hatched segments show time that has no plan or no progress yet (for example "Unplanned"). */
  hatched?: boolean
}

export interface HatchedBarProps {
  segments: BarSegment[]
  label: string
  height?: number
}

/** A stacked bar whose segments can be hatched; hatching is a pattern, so it does not rely on colour. */
export function HatchedBar({ segments, label, height = 12 }: HatchedBarProps): React.JSX.Element {
  const total = segments.reduce((sum, s) => sum + Math.max(0, s.value), 0)
  return (
    <div
      role="img"
      data-ui="hatched"
      aria-label={`${label}: ${segments.map((s) => `${s.label} ${s.value}`).join(', ')}`}
      className="flex w-full overflow-hidden rounded-full bg-paper-sunken"
      style={{ height }}
    >
      {segments.map((s) =>
        s.value > 0 && total > 0 ? (
          <div
            key={s.id}
            data-testid={`bar-segment-${s.id}`}
            data-hatched={s.hatched ? 'true' : undefined}
            className={s.hatched ? 'hatched' : undefined}
            style={{
              width: `${(s.value / total) * 100}%`,
              background: s.hatched ? undefined : (s.color ?? 'var(--jade)')
            }}
          />
        ) : null
      )}
    </div>
  )
}
