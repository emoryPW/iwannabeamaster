// The collection map: every slot of the four sets as a small medal-shaped tile inside a --target hit
// area (scr/achievements 1.1, 4). role=grid, one tab stop; arrows skip missing cells; Enter or a
// click selects (and the wall switches tab and page); focus stays on the tile.
import { useRef, useState } from 'react'
import type { AchievementSetView } from '@shared/questViews'
import { isMapKey, mapTarget, type MapCell } from './keys'

export interface MapProps {
  sets: readonly AchievementSetView[]
  cells: readonly MapCell[]
  selectedKey: string | null
  label: string
  cellLabel: (key: string) => string
  onActivate: (key: string) => void
}

export function CollectionMap({
  sets,
  cells,
  selectedKey,
  label,
  cellLabel,
  onActivate
}: MapProps): React.JSX.Element {
  const refs = useRef(new Map<string, HTMLDivElement>())
  const [cursorKey, setCursorKey] = useState<string | null>(null)
  const byKey = new Map(sets.flatMap((s) => s.items).map((i) => [i.key, i]))
  const stop =
    cells.find((c) => c.key === cursorKey)?.key ??
    cells.find((c) => c.key === selectedKey)?.key ??
    cells[0]?.key
  const rowCount = (cells.at(-1)?.row ?? -1) + 1

  const onKeyDown = (e: React.KeyboardEvent, from: number, key: string): void => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault()
      onActivate(key)
      return
    }
    if (!isMapKey(e.key)) return
    e.preventDefault()
    const to = mapTarget(cells, from, e.key, e.ctrlKey)
    const target = to === null ? undefined : cells[to]
    if (!target) return
    setCursorKey(target.key)
    refs.current.get(target.key)?.focus()
  }

  return (
    <div role="grid" data-testid="inv-map" aria-label={label} className="ca-wall-map">
      {Array.from({ length: rowCount }, (_, r) => (
        <div role="row" key={r} className="ca-wall-maprow">
          {cells.flatMap((cell, from) => {
            if (cell.row !== r) return []
            const item = byKey.get(cell.key)
            return [
              <div
                key={cell.key}
                role="gridcell"
                ref={(el) => {
                  if (el) refs.current.set(cell.key, el)
                  else refs.current.delete(cell.key)
                }}
                tabIndex={cell.key === stop ? 0 : -1}
                aria-selected={cell.key === selectedKey}
                aria-label={cellLabel(cell.key)}
                data-testid={`inv-map-${cell.key}`}
                data-state={item?.state}
                data-tier={item && item.state !== 'hidden' ? item.tier : undefined}
                className="ca-wall-tile"
                style={{ gridColumn: cell.col + 1 }}
                onClick={() => {
                  setCursorKey(cell.key)
                  onActivate(cell.key)
                }}
                onKeyDown={(e) => onKeyDown(e, from, cell.key)}
              >
                <span className="ca-wall-pip" aria-hidden="true" />
              </div>
            ]
          })}
        </div>
      ))}
    </div>
  )
}
