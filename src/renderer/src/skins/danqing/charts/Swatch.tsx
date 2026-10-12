// A swatch of one caisson pattern (legend entries and branch chips), 12 x 12 units.
import { lightLines, patternOf, slotVar, type Slot } from './lattice'

export function Swatch({
  slot,
  className = 'dqc-swatch'
}: {
  slot: Slot
  className?: string
}): React.JSX.Element {
  const def = patternOf(slot)
  const line = lightLines(slot) ? 'var(--moon)' : 'var(--lacquer-deep)'
  return (
    <svg className={className} viewBox="0 0 12 12" aria-hidden="true" focusable="false">
      <rect width="12" height="12" fill={`var(${slotVar(slot)})`} />
      {def.stroke ? (
        <path
          d={def.stroke}
          fill="none"
          stroke={line}
          strokeOpacity={0.5}
          strokeWidth={1}
          vectorEffect="non-scaling-stroke"
        />
      ) : null}
      {def.fill ? <path d={def.fill} fill={line} fillOpacity={0.5} /> : null}
    </svg>
  )
}
