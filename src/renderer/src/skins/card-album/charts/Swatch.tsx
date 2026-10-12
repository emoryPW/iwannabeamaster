// A swatch of one sticker shape in its goal colour (legend entries and branch chips), 12 x 12 units.
import { shapeOf, shapePath, slotVar, type Slot } from './stickers'

export function Swatch({
  slot,
  className = 'cac-swatch'
}: {
  slot: Slot
  className?: string
}): React.JSX.Element {
  return (
    <svg className={className} viewBox="0 0 12 12" aria-hidden="true" focusable="false">
      <rect width="12" height="12" rx="3" fill={`var(${slotVar(slot)})`} />
      <path d={shapePath(shapeOf(slot), 6, 6, 3.4)} fill="var(--ink)" fillOpacity={0.78} />
    </svg>
  )
}
