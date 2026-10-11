// A Tokaido station tile (44 x 44): house, signpost, bridge, torii, inn, pine, boat, waves, castle, lantern, cloud, Fuji.
// Reached tiles are inked in colour; unreached ones are dashed paper (karazuri). The traveller marker is drawn by the road.
import { STATION_TONES, type StationState } from '../model'
import { INK, TONE_FILL, WASHI3 } from './palette'

const ICONS: readonly React.JSX.Element[] = [
  <path key="0" d="M8 22 22 10l14 12zM12 22h20v12H12zM19 34v-8h6v8" />,
  <path key="1" d="M22 8v28M10 10h24v10H10zM14 15h16" />,
  <path key="2" d="M6 30Q22 8 38 30M6 30h32M12 30v6M32 30v6" />,
  <path key="3" d="M8 12h28M11 18h22M14 12v24M30 12v24" />,
  <path key="4" d="M6 18 22 8l16 10zM10 18h24v16H10zM14 18v8h6v-8M24 24h6" />,
  <path key="5" d="M22 6 12 18h6L9 28h8L8 36h28l-9-8h8L26 18h6zM22 36v4" />,
  <path key="6" d="M22 6v24M22 8 34 26H22M20 12 11 26h9M8 30h28l-4 6H12z" />,
  <path
    key="7"
    d="M6 30a8 8 0 0 1 16 0M22 30a8 8 0 0 1 16 0M12 30a8 8 0 0 1 16 0M6 36a8 8 0 0 1 16 0M22 36a8 8 0 0 1 16 0"
  />,
  <path key="8" d="M8 36h28M11 36V24h22v12M8 24l14-8 14 8M14 16l8-6 8 6" />,
  <path key="9" d="M13 19h18M13 25h18M22 6v4M22 34v4M13 22a9 12 0 1 1 18 0a9 12 0 1 1-18 0z" />,
  <path
    key="10"
    d="M8 28a6 6 0 0 1 4-10 8 8 0 0 1 15-3 7 7 0 0 1 9 11 5 5 0 0 1-3 5H11a4 4 0 0 1-3-3z"
  />,
  <path key="11" d="M4 36 22 8l18 28zM14 22l4 4 4-4 4 4 4-4" />
]

export function StationTile({
  index,
  state
}: {
  index: number
  state: StationState
}): React.JSX.Element {
  const locked = state === 'next' || state === 'ahead'
  const tone = STATION_TONES[index % STATION_TONES.length]
  const bg = locked ? '#E4D8BC' : TONE_FILL[tone]
  const line = locked ? '#7A6C58' : INK
  return (
    <svg className="uk-stile" viewBox="0 0 44 44" aria-hidden="true" focusable="false">
      <rect
        x="2"
        y="2"
        width="40"
        height="40"
        rx="3"
        fill={bg}
        stroke={line}
        strokeWidth="2.4"
        strokeDasharray={locked ? '3 3' : undefined}
      />
      <g
        fill={locked ? 'none' : WASHI3}
        stroke={line}
        strokeWidth="2"
        strokeLinejoin="round"
        strokeLinecap="round"
      >
        {ICONS[index % ICONS.length]}
        {index === 11 && !locked ? (
          <path d="M15 23l4 4 3-3 3 3 4-4 5 9H8z" fill="#FFFFFF" stroke="none" />
        ) : null}
      </g>
    </svg>
  )
}
