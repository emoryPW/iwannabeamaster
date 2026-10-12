// The rope of lanterns (one per log of the chain), the rope posts and the signpost post: always vector, over the art.
import { useId } from 'react'
import { RopeLantern } from './Lantern'
import { ROPES, VIEWBOX, SIGN, lanternSlots, ropePath } from './layout'
import type { LanternState } from '../model'
import { INK, OCHRE, OCHRE_DEEP, EARTH_DEEP, WOOD } from './palette'

export interface BackdropProps {
  lanterns: readonly LanternState[]
  /** The signpost post (absent for the empty scene). */
  post: boolean
  /** The pavilion lantern is lit (a warm glow around it). */
  lampLit?: boolean
}

export function Lights({ lanterns, post, lampLit = false }: BackdropProps): React.JSX.Element {
  const uid = useId().replace(/[^a-zA-Z0-9]/g, '')
  const glow = `dq-glow-${uid}`
  const slots = lanternSlots(lanterns.length)
  const ropes = new Set(slots.map((p) => p.rope))
  return (
    <svg
      className="dq-scene-lights"
      viewBox={VIEWBOX}
      preserveAspectRatio="xMidYMid slice"
      aria-hidden="true"
      focusable="false"
    >
      <defs>
        <radialGradient id={glow}>
          <stop offset="0" stopColor="#ffb25e" stopOpacity=".7" />
          <stop offset="1" stopColor="#ffb25e" stopOpacity="0" />
        </radialGradient>
      </defs>
      {lampLit ? <circle cx="116" cy="212" r="26" fill={`url(#${glow})`} /> : null}
      <path d="M192 198V218" stroke={OCHRE_DEEP} strokeWidth="1.2" />
      <g>
        <ellipse cx="332" cy="282" rx="17" ry="5" fill="#a7966f" stroke={INK} strokeWidth="0.7" />
        <path
          d="M319 282Q326 278 332 279T345 282"
          fill="none"
          stroke={EARTH_DEEP}
          strokeWidth="0.45"
        />
        <path d="M332 198V280" stroke={WOOD} strokeWidth="5" strokeLinecap="round" />
        <path d="M330 200V278" stroke="#9a7a4e" strokeWidth="0.8" opacity=".7" />
        <circle cx="332" cy="198" r="4" fill={OCHRE} stroke={OCHRE_DEEP} strokeWidth="0.8" />
      </g>
      {slots.length > 0 ? (
        <g data-testid="camp-lanterns" data-count={slots.length}>
          {ROPES.map((r, i) =>
            ropes.has(i) ? (
              <path key={i} d={ropePath(r)} fill="none" stroke={OCHRE_DEEP} strokeWidth="1.1" />
            ) : null
          )}
          {slots.map((p, i) => (
            <g
              key={i}
              transform={`translate(${p.x.toFixed(1)} ${p.y.toFixed(1)}) scale(${p.s.toFixed(3)})`}
            >
              <RopeLantern state={lanterns[i]} glow={glow} />
            </g>
          ))}
        </g>
      ) : null}
      {post ? (
        <g>
          <ellipse
            cx={SIGN.x}
            cy={SIGN.foot + 1}
            rx="13"
            ry="4"
            fill="#a7966f"
            stroke={INK}
            strokeWidth="0.6"
          />
          <path
            d={`M${SIGN.x} ${SIGN.bottom}V${SIGN.foot}`}
            stroke={WOOD}
            strokeWidth="5"
            strokeLinecap="round"
          />
          <path
            d={`M${SIGN.x - 2} ${SIGN.bottom + 4}V${SIGN.foot - 2}`}
            stroke="#9a7a4e"
            strokeWidth="0.8"
            opacity=".7"
          />
        </g>
      ) : null}
    </svg>
  )
}
