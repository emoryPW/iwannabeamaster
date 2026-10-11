// A chochin lantern in the 34 x 40 box. Lit lanterns carry the streak; ghost ones are the days still to the best.
import { GOLD, INK, INK2, OCHRE, SHU, WASHI2, WASHI3 } from './palette'
import type { LanternState } from '../model'

export interface LanternArtProps {
  state: LanternState | 'dim'
  /** Flame level 1 to 4: a brighter core, a wider halo, sparks. */
  level?: 1 | 2 | 3 | 4
}

export function LanternArt({ state, level = 1 }: LanternArtProps): React.JSX.Element {
  const ghost = state === 'ghost' || state === 'dim'
  const lit = state === 'lit'
  return (
    <g data-lantern={state}>
      {lit ? (
        <ellipse
          cx="17"
          cy="21"
          rx={level >= 3 ? 20 : 16}
          ry={level >= 3 ? 21 : 17}
          fill={OCHRE}
          opacity={level >= 3 ? 0.36 : 0.26}
        />
      ) : null}
      <path d="M17 1v4" stroke={ghost ? INK2 : INK} strokeWidth="2" strokeLinecap="round" />
      <rect
        x="11"
        y="5"
        width="12"
        height="4"
        fill={ghost ? WASHI2 : INK}
        stroke={ghost ? INK2 : INK}
        strokeWidth={ghost ? 1.4 : 0}
      />
      <ellipse
        cx="17"
        cy="21"
        rx="12"
        ry="13"
        fill={ghost ? WASHI3 : SHU}
        stroke={ghost ? INK2 : INK}
        strokeWidth="2"
        strokeDasharray={ghost ? '4 3' : undefined}
      />
      <path
        d="M6 17h22M5 22h24M6 27h22"
        stroke={ghost ? INK2 : INK}
        strokeWidth="1.3"
        fill="none"
        opacity={ghost ? 0.5 : 1}
      />
      {state === 'half' ? (
        <ellipse cx="17" cy="21" rx="6" ry="8" fill={GOLD} opacity="0.5" />
      ) : null}
      {lit ? (
        <>
          <ellipse cx="17" cy="21" rx="6.5" ry="8.5" fill="#FFE9A8" opacity="0.92" />
          {level >= 2 ? (
            <ellipse cx="17" cy="22" rx="3" ry="4.5" fill="#FFFFFF" opacity="0.9" />
          ) : null}
        </>
      ) : null}
      <rect
        x="11"
        y="33"
        width="12"
        height="4"
        fill={ghost ? WASHI2 : INK}
        stroke={ghost ? INK2 : INK}
        strokeWidth={ghost ? 1.4 : 0}
      />
      <path
        d="M17 37v3"
        stroke={level >= 4 && lit ? GOLD : ghost ? INK2 : OCHRE}
        strokeWidth="2"
        strokeLinecap="round"
      />
      {lit && level >= 4 ? (
        <g fill={GOLD} stroke={INK} strokeWidth="0.8">
          <path d="M3 8l2 2-2 2-2-2z" />
          <path d="M31 12l2 2-2 2-2-2z" />
          <path d="M29 30l1.6 1.6-1.6 1.6-1.6-1.6z" />
        </g>
      ) : null}
    </g>
  )
}
