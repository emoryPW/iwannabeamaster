// One graph room (scr/mastery 5): a square of `side` art px with a 1 px frame; progress fills it from the bottom.
export interface RoomProps {
  /** Side in art px: `roomSide(rolledSec)`. */
  side: number
  progress: number
  selected: boolean
}

export function Room({ side, progress, selected }: RoomProps): React.JSX.Element {
  const inner = side - 2
  const fill = Math.round(inner * Math.min(1, Math.max(0, progress)))
  return (
    <g data-testid="graph-room" data-side={side} shapeRendering="crispEdges">
      <rect
        x={-side / 2}
        y={-side / 2}
        width={side}
        height={side}
        className={selected ? 'pq-room pq-room-on' : 'pq-room'}
      />
      <rect
        data-testid="tree-ring"
        x={-side / 2 + 1}
        y={side / 2 - 1 - fill}
        width={inner}
        height={fill}
        className="pq-room-fill"
      />
    </g>
  )
}
