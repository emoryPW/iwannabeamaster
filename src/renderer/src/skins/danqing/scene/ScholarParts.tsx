// Face, hair, crown and accessory pieces of the scholar, each drawn in the figure's own coordinates (head centre y -77).
import type { ScholarLook } from '../model'
import { CIN, JADE, OCHRE, OCHRE_DEEP, INK, SILK } from './palette'

export function Eyes({ face }: { face: ScholarLook['face'] }): React.JSX.Element {
  const line = { stroke: INK, strokeWidth: 1.5, strokeLinecap: 'round', fill: 'none' } as const
  switch (face) {
    case 'bright':
      return (
        <g fill={INK}>
          <circle cx="-4.5" cy="-76" r="1.9" />
          <circle cx="4.5" cy="-76" r="1.9" />
          <circle cx="-3.9" cy="-76.6" r="0.6" fill={SILK} />
          <circle cx="5.1" cy="-76.6" r="0.6" fill={SILK} />
        </g>
      )
    case 'calm':
      return <path d="M-7.4 -75.8q2.6-2.4 5.2 0M2.2 -75.8q2.6-2.4 5.2 0" {...line} />
    case 'focused':
      return (
        <g>
          <path d="M-8 -80.4l5 1.2M8 -80.4l-5 1.2" {...line} strokeWidth={1.3} />
          <g fill={INK}>
            <circle cx="-4.5" cy="-76" r="1.5" />
            <circle cx="4.5" cy="-76" r="1.5" />
          </g>
        </g>
      )
    case 'playful':
      return (
        <g>
          <circle cx="-4.5" cy="-76" r="1.6" fill={INK} />
          <path d="M2 -75.6q2.6-3 5 0" {...line} />
        </g>
      )
    case 'masked':
      return (
        <g>
          <rect x="-11" y="-80" width="22" height="8" rx="2" fill={INK} />
          <path d="M-7 -76h4M3 -76h4" stroke={OCHRE} strokeWidth="1.6" strokeLinecap="round" />
        </g>
      )
    default:
      return (
        <g fill={INK}>
          <circle cx="-4.5" cy="-76" r="1.4" />
          <circle cx="4.5" cy="-76" r="1.4" />
        </g>
      )
  }
}

export function Hair({ look }: { look: ScholarLook }): React.JSX.Element {
  const swept = {
    stroke: look.hair,
    strokeWidth: 3.4,
    strokeLinecap: 'round',
    fill: 'none'
  } as const
  return (
    <g>
      <path d="M-13 -78Q-13 -94 0 -94T13 -78Q10 -86 0 -86T-13 -78Z" fill={look.hair} />
      {look.hairId === 'side' ? <path d="M12 -84Q17.5 -76 14 -67" {...swept} /> : null}
      {look.hairId === 'curly' ? (
        <g fill={look.hair}>
          <circle cx="-8.5" cy="-89.5" r="4.2" />
          <circle cx="0" cy="-93" r="4.6" />
          <circle cx="8.5" cy="-89.5" r="4.2" />
        </g>
      ) : null}
      {look.crown || look.hairId === 'tied' ? (
        <circle cx="0" cy="-98" r="5.5" fill={look.hair} />
      ) : null}
    </g>
  )
}

/** The rank crown over the topknot (centre 0,-98): cloth wrap, pin and bar, gilt cup, gilt cup with wings. */
export function Crown({ kind }: { kind: 0 | 1 | 2 | 3 }): React.JSX.Element {
  switch (kind) {
    case 0:
      return <path d="M-6 -96H6" stroke="#8a7f6a" strokeWidth="2.4" />
    case 1:
      return <path d="M-8 -97H8" stroke={OCHRE} strokeWidth="2" strokeLinecap="round" />
    case 2:
      return (
        <g>
          <path
            d="M-6 -96L-4.6 -103H4.6L6 -96Z"
            fill={OCHRE}
            stroke={OCHRE_DEEP}
            strokeWidth="0.8"
          />
          <circle cx="0" cy="-104.2" r="2" fill={CIN} stroke={OCHRE} strokeWidth="0.8" />
          <path d="M-9 -96.6H9" stroke={OCHRE} strokeWidth="1.6" strokeLinecap="round" />
        </g>
      )
    default:
      return (
        <g fill={OCHRE} stroke={OCHRE_DEEP} strokeWidth="0.8" strokeLinejoin="round">
          <path d="M-6 -96L-4.6 -103H4.6L6 -96Z" />
          <path d="M5.4 -99Q15 -102 18 -95Q11 -96 5.4 -95Z" />
          <path d="M-5.4 -99Q-15 -102 -18 -95Q-11 -96 -5.4 -95Z" />
          <circle cx="0" cy="-104.2" r="2" fill={CIN} stroke={OCHRE} />
        </g>
      )
  }
}

export function Accessory({ id }: { id: ScholarLook['accessory'] }): React.JSX.Element | null {
  switch (id) {
    case 'cloth-knot':
      return (
        <path
          d="M-5 -66l5 3.6 5-3.6v6.4l-5-3.6-5 3.6z"
          fill={CIN}
          stroke={OCHRE}
          strokeWidth="0.9"
          strokeLinejoin="round"
        />
      )
    case 'leaf-pin':
      return (
        <path d="M-17 -89q4-6.4 9.4-1q-4 6.4-9.4 1z" fill={JADE} stroke={OCHRE} strokeWidth="0.9" />
      )
    case 'bell-tassel':
      return (
        <g>
          <path d="M13.6 -80v5" stroke={OCHRE} strokeWidth="1.2" />
          <circle cx="13.6" cy="-72.4" r="2.9" fill={OCHRE} stroke={OCHRE_DEEP} strokeWidth="1" />
        </g>
      )
    case 'sky-tassel':
      return (
        <g>
          <path d="M13.6 -82v10" stroke="#5d9db8" strokeWidth="2.4" strokeLinecap="round" />
          <circle cx="13.6" cy="-82" r="1.9" fill="#5d9db8" stroke={OCHRE} strokeWidth="0.8" />
        </g>
      )
    case 'silver-moon':
      return (
        <path
          d="M11 -105a4.6 4.6 0 1 0 5.6 5.8a3.5 3.5 0 1 1-5.6-5.8z"
          fill="#e8ecee"
          stroke={OCHRE_DEEP}
          strokeWidth="0.8"
          strokeLinejoin="round"
        />
      )
    case 'crystal-star':
      return (
        <path
          d="M15 -106l1.9 4.3 4.3 1.9-4.3 1.9L15 -93.6l-1.9-4.3-4.3-1.9 4.3-1.9z"
          fill="#a9b9de"
          stroke={OCHRE_DEEP}
          strokeWidth="0.8"
          strokeLinejoin="round"
        />
      )
    case 'amethyst-orbit':
      return (
        <g>
          <ellipse
            cx="0"
            cy="-92"
            rx="15"
            ry="3.6"
            fill="none"
            stroke="#9b7bc4"
            strokeWidth="1.2"
          />
          <circle cx="14.4" cy="-93" r="3" fill="#9b7bc4" stroke={OCHRE} strokeWidth="0.9" />
        </g>
      )
    default:
      return null
  }
}
