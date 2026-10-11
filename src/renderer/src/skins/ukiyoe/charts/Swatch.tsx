// A swatch of one woodblock pattern (legend entries and branch chips), 12 x 12 units.
import { lightLines, patternOf, slotVar, type Slot } from './woodblock'

export function Swatch({
  slot,
  className = 'ukc-swatch'
}: {
  slot: Slot
  className?: string
}): React.JSX.Element {
  const def = patternOf(slot)
  const line = lightLines(slot) ? 'var(--washi-window)' : 'var(--sumi)'
  return (
    <svg className={className} viewBox="0 0 12 12" aria-hidden="true" focusable="false">
      <rect width="12" height="12" fill={`var(${slotVar(slot)})`} />
      {def.stroke ? (
        <path
          d={def.stroke}
          fill="none"
          stroke={line}
          strokeOpacity={0.55}
          strokeWidth={1}
          vectorEffect="non-scaling-stroke"
        />
      ) : null}
      {def.fill ? <path d={def.fill} fill={line} fillOpacity={0.55} /> : null}
    </svg>
  )
}
