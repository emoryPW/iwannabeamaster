// A palace lantern in the 32 x 40 box (gilt caps, cinnabar body, a tassel). Lit lanterns carry the streak; ghost ones are
// the days still to the best; `dim` is the unlit one at zero days.
import {
  CIN,
  CIN_FILL,
  CIN_GLOW,
  DEEP,
  DIM,
  FLAME,
  GILT,
  GILT_DEEP,
  GILT_LIGHT,
  MOON,
  MUTE
} from './palette'
import type { LanternState } from '../model'

export interface LanternArtProps {
  state: LanternState | 'dim'
  /** Flame level 1 to 4: a brighter core, a wider glow, sparks. */
  level?: 1 | 2 | 3 | 4
}

export function LanternArt({ state, level = 1 }: LanternArtProps): React.JSX.Element {
  const ghost = state === 'ghost' || state === 'dim'
  const lit = state === 'lit'
  const rim = ghost ? DIM : GILT
  return (
    <g data-lantern={state}>
      {lit ? (
        <ellipse
          cx="16"
          cy="21"
          rx={level >= 3 ? 20 : 16}
          ry={level >= 3 ? 21 : 17}
          fill={CIN_GLOW}
          opacity={level >= 3 ? 0.4 : 0.28}
        />
      ) : null}
      <path d="M16 0v5" stroke={rim} strokeWidth="1.6" strokeLinecap="round" />
      <path
        d="M9 8Q9 5 12 5H20Q23 5 23 8L21 9H11Z"
        fill={ghost ? DEEP : GILT_DEEP}
        stroke={rim}
        strokeWidth="1.3"
        strokeLinejoin="round"
      />
      <ellipse
        cx="16"
        cy="21"
        rx="11.5"
        ry="12.5"
        fill={ghost ? DEEP : CIN}
        stroke={rim}
        strokeWidth="1.6"
        strokeDasharray={ghost ? '3.5 2.5' : undefined}
      />
      <path
        d="M16 8.6V33.4M9 11.4Q6 21 9 30.6M23 11.4Q26 21 23 30.6"
        stroke={rim}
        strokeWidth="1"
        fill="none"
        opacity={ghost ? 0.45 : 0.8}
      />
      {state === 'half' ? (
        <ellipse cx="16" cy="21" rx="5.5" ry="7.5" fill={FLAME} opacity="0.55" />
      ) : null}
      {lit ? (
        <>
          <ellipse cx="16" cy="21" rx="6" ry="8" fill={FLAME} opacity="0.92" />
          {level >= 2 ? (
            <ellipse cx="16" cy="22" rx="3" ry="4.5" fill={MOON} opacity="0.9" />
          ) : null}
        </>
      ) : null}
      <path
        d="M9 34L11 33H21L23 34Q23 37 20 37H12Q9 37 9 34Z"
        fill={ghost ? DEEP : GILT_DEEP}
        stroke={rim}
        strokeWidth="1.3"
        strokeLinejoin="round"
      />
      <path d="M16 37v3" stroke={level >= 4 && lit ? GILT_LIGHT : rim} strokeWidth="1.8" />
      {lit && level >= 4 ? (
        <g fill={GILT_LIGHT}>
          <path d="M2 8l1.6 1.8L2 11.6.4 9.8z" />
          <path d="M30 10l1.6 1.8L30 13.6 28.4 11.8z" />
          <path d="M28 31l1.3 1.5-1.3 1.6-1.3-1.6z" />
        </g>
      ) : null}
    </g>
  )
}

/** A small rope lantern: hung from (0,0) down, body centre (0, 11), about 11 wide and 21 tall with its string. */
export function RopeLantern({
  state,
  glow
}: {
  state: LanternState
  /** Id of the radial glow gradient in the host svg. */
  glow: string
}): React.JSX.Element {
  const ghost = state === 'ghost'
  const rim = ghost ? MUTE : GILT
  return (
    <g data-lantern={state}>
      {state === 'lit' ? <circle cx="0" cy="11" r="15" fill={`url(#${glow})`} /> : null}
      {state === 'half' ? (
        <circle cx="0" cy="11" r="9" fill={`url(#${glow})`} opacity="0.5" />
      ) : null}
      <path d="M0 0v3" stroke={GILT} strokeWidth="1" />
      <ellipse
        cx="0"
        cy="11"
        rx="5.5"
        ry="7.5"
        fill={ghost ? 'none' : state === 'half' ? CIN_FILL : CIN_GLOW}
        stroke={rim}
        strokeWidth={ghost ? 1.4 : 1.2}
        strokeDasharray={ghost ? '2.6 1.8' : undefined}
      />
      {state === 'lit' ? (
        <ellipse cx="0" cy="11" rx="2.2" ry="3.6" fill={FLAME} opacity="0.85" />
      ) : null}
    </g>
  )
}
