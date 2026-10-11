// Art of the Stats garden: recessed square tiles filled by heat, and the selection frame.
import { tileId, type TileKind } from './crops'

export const PITCH = 8
export const TILE = 7

/** Three symbols of 8 x 8 art px: a recessed well with a lit lip; heat tiles fill it with currentColor. */
export function Symbols({ uid }: { uid: string }): React.JSX.Element {
  const well = (kind: TileKind): React.JSX.Element => (
    <symbol id={tileId(kind, uid)} viewBox="0 0 8 8" width="8" height="8">
      <rect width={TILE} height={TILE} fill="var(--pq-heat-well)" />
      <rect width={TILE} height="1" fill="var(--pq-heat-shade)" />
      <rect width="1" height={TILE} fill="var(--pq-heat-shade)" />
      <rect x={TILE} y="1" width="1" height={TILE} fill="var(--pq-heat-lip)" />
      <rect x="1" y={TILE} width={TILE} height="1" fill="var(--pq-heat-lip)" />
      {kind === 'zero' ? null : (
        <rect className="pq-heat-on" x="1" y="1" width="5" height="5" fill="currentColor" />
      )}
      {kind === 'cap' ? (
        <rect className="pq-heat-cap" x="2" y="1" width="3" height="1" fill="var(--pq-heat-cap)" />
      ) : null}
    </symbol>
  )
  return (
    <defs>
      {well('zero')}
      {well('heat')}
      {well('cap')}
    </defs>
  )
}

/** A 1 px frame round one tile; decorative, never takes the pointer. */
export function Frame({ x, y }: { x: number; y: number }): React.JSX.Element {
  const o = TILE
  const i = TILE - 2
  return (
    <path
      aria-hidden="true"
      pointerEvents="none"
      data-testid="garden-frame"
      fill="var(--pq-yellow)"
      fillRule="evenodd"
      d={`M${x} ${y}h${o}v${o}h-${o}zM${x + 1} ${y + 1}v${i}h${i}v-${i}z`}
    />
  )
}
