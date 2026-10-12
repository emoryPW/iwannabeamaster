// A palace lantern in the 32 x 40 box (gilt caps, silk body with ribs and a tassel). Lit lanterns carry the streak; ghost
// ones are the days still to the best; `dim` is the unlit one at zero days.
import {
  CIN,
  CIN_DEEP,
  CIN_GLOW,
  DIM,
  FLAME,
  INK,
  OCHRE,
  OCHRE_DEEP,
  OCHRE_PALE,
  SILK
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
  const rim = ghost ? DIM : INK
  const body = ghost ? SILK : CIN
  return (
    <g data-lantern={state} strokeLinejoin="round">
      {lit ? (
        <ellipse
          cx="16"
          cy="21"
          rx={level >= 3 ? 21 : 17}
          ry={level >= 3 ? 22 : 18}
          fill={CIN_GLOW}
          opacity={level >= 3 ? 0.3 : 0.2}
        />
      ) : null}
      <path
        d="M16 0v4.5"
        stroke={ghost ? DIM : OCHRE_DEEP}
        strokeWidth="1.2"
        strokeLinecap="round"
      />
      <path
        d="M10.5 9L12 5H20L21.5 9Z"
        fill={ghost ? SILK : OCHRE}
        stroke={rim}
        strokeWidth="0.9"
      />
      <path
        d="M9 9.5Q4.5 21 9 32.5H23Q27.5 21 23 9.5Z"
        fill={body}
        stroke={rim}
        strokeWidth="1.1"
        strokeDasharray={ghost ? '3 2.2' : undefined}
      />
      <g
        fill="none"
        stroke={ghost ? DIM : OCHRE_PALE}
        strokeWidth="0.8"
        opacity={ghost ? 0.5 : 0.85}
      >
        <path d="M16 9.6V32.4M12.3 9.8Q9.4 21 12.3 32.2M19.7 9.8Q22.6 21 19.7 32.2" />
        <path d="M7.2 14.5Q16 12 24.8 14.5M6.6 27.5Q16 30 25.4 27.5" strokeWidth="0.6" />
      </g>
      {state === 'half' ? (
        <ellipse cx="16" cy="21" rx="5.5" ry="7.5" fill={FLAME} opacity="0.55" />
      ) : null}
      {lit ? (
        <>
          <ellipse cx="16" cy="21" rx="5.6" ry="8" fill={FLAME} opacity="0.88" />
          {level >= 2 ? (
            <ellipse cx="16" cy="22" rx="2.6" ry="4.6" fill={SILK} opacity="0.92" />
          ) : null}
        </>
      ) : null}
      <path
        d="M10.5 32.5H21.5L20 36H12Z"
        fill={ghost ? SILK : OCHRE}
        stroke={rim}
        strokeWidth="0.9"
      />
      <path
        d="M16 36v4M13.6 36.4l-1.4 3.6M18.4 36.4l1.4 3.6"
        stroke={ghost ? DIM : CIN_DEEP}
        strokeWidth="1.1"
        strokeLinecap="round"
      />
      {lit && level >= 4 ? (
        <g fill={OCHRE}>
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
  const rim = ghost ? DIM : INK
  return (
    <g data-lantern={state} strokeLinejoin="round">
      {state === 'lit' ? <circle cx="0" cy="11" r="15" fill={`url(#${glow})`} /> : null}
      {state === 'half' ? (
        <circle cx="0" cy="11" r="9" fill={`url(#${glow})`} opacity="0.5" />
      ) : null}
      <path d="M0 0v2.6" stroke={OCHRE_DEEP} strokeWidth="0.9" />
      <path
        d="M-2.6 5L-1.8 2.6H1.8L2.6 5Z"
        fill={ghost ? SILK : OCHRE}
        stroke={rim}
        strokeWidth="0.6"
      />
      <path
        d="M-4.6 5Q-7.4 11 -4.6 17H4.6Q7.4 11 4.6 5Z"
        fill={ghost ? SILK : state === 'half' ? CIN_DEEP : CIN}
        stroke={rim}
        strokeWidth={ghost ? 0.9 : 0.8}
        strokeDasharray={ghost ? '2.4 1.6' : undefined}
      />
      <path
        d="M0 5.2V16.8M-2.4 5.3Q-4 11 -2.4 16.7M2.4 5.3Q4 11 2.4 16.7"
        fill="none"
        stroke={ghost ? DIM : OCHRE_PALE}
        strokeWidth="0.4"
        opacity={ghost ? 0.5 : 0.8}
      />
      {state === 'lit' ? (
        <ellipse cx="0" cy="11" rx="2.4" ry="4.2" fill={FLAME} opacity="0.88" />
      ) : null}
      <path
        d="M-2.4 17L-1.6 19H1.6L2.4 17Z"
        fill={ghost ? SILK : OCHRE}
        stroke={rim}
        strokeWidth="0.5"
      />
      <path
        d="M0 19v3M-1.2 19.2l-.8 2.6M1.2 19.2l.8 2.6"
        stroke={ghost ? DIM : CIN_DEEP}
        strokeWidth="0.6"
        strokeLinecap="round"
      />
    </g>
  )
}
