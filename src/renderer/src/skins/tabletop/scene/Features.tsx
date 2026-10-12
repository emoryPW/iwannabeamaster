// Face and head parts of the adventurer: eyes, hair cuts, small accessories and the charms above the cap.
import type { AdventurerLook } from '../model'
import { BRASS, FOREST, INK, PARCH_LT, SLATE, WAX } from './palette'

export function Eyes({ face }: { face: AdventurerLook['face'] }): React.JSX.Element {
  const line = { stroke: INK, strokeWidth: 2, strokeLinecap: 'round', fill: 'none' } as const
  switch (face) {
    case 'bright':
      return (
        <g fill={INK}>
          <circle cx="-3.6" cy="-43" r="1.6" />
          <circle cx="3.6" cy="-43" r="1.6" />
        </g>
      )
    case 'calm':
      return <path d="M-6 -43h3.6M2.4 -43h3.6" {...line} />
    case 'focused':
      return (
        <g>
          <path d="M-6 -46.6l4 .9M6 -46.6l-4 .9" {...line} strokeWidth={1.4} />
          <g fill={INK}>
            <circle cx="-3.6" cy="-43" r="1.4" />
            <circle cx="3.6" cy="-43" r="1.4" />
          </g>
        </g>
      )
    case 'playful':
      return (
        <g>
          <circle cx="-3.6" cy="-43" r="1.5" fill={INK} />
          <path d="M1.6 -42.6q2-2.6 4 0" {...line} />
        </g>
      )
    case 'masked':
      return (
        <g>
          <rect x="-9.2" y="-46.6" width="18.4" height="6" rx="1" fill={INK} />
          <path
            d="M-5 -43.6h3M2 -43.6h3"
            stroke={PARCH_LT}
            strokeWidth="1.6"
            strokeLinecap="round"
          />
        </g>
      )
    default:
      return <path d="M-6 -42.4q2.4-2.6 4.8 0M1.2 -42.4q2.4-2.6 4.8 0" {...line} />
  }
}

export function Hair({ look }: { look: AdventurerLook }): React.JSX.Element {
  const tufts = { stroke: look.hair, strokeWidth: 3, strokeLinecap: 'round', fill: 'none' } as const
  if (look.hat)
    return (
      <g>
        <path d="M-9.6 -46q-1.4 5 .4 9M9.6 -46q1.4 5-.4 9" {...tufts} />
      </g>
    )
  return (
    <g>
      <path
        d="M-10.4 -42Q-12 -56 0 -56Q12 -56 10.4 -42Q8.8 -49 0 -49.6Q-8.8 -49 -10.4 -42Z"
        fill={look.hair}
        stroke={INK}
        strokeWidth="1.8"
        strokeLinejoin="round"
      />
      {look.hairId === 'side' ? <path d="M10 -47q4 4 2.4 10" {...tufts} /> : null}
      {look.hairId === 'curly' ? (
        <g fill={look.hair} stroke={INK} strokeWidth="1.2">
          <circle cx="-6" cy="-54.6" r="3.2" />
          <circle cx="0" cy="-57" r="3.4" />
          <circle cx="6" cy="-54.6" r="3.2" />
        </g>
      ) : null}
      {look.hairId === 'tied' ? (
        <g>
          <path
            d="M-10 -44q-5 2-5 10"
            stroke={INK}
            strokeWidth="4.4"
            strokeLinecap="round"
            fill="none"
          />
          <path
            d="M-10 -44q-5 2-5 10"
            stroke={look.hair}
            strokeWidth="2.6"
            strokeLinecap="round"
            fill="none"
          />
        </g>
      ) : null}
    </g>
  )
}

export function Accessory({ id }: { id: AdventurerLook['accessory'] }): React.JSX.Element | null {
  switch (id) {
    case 'cloth-knot':
      return (
        <path
          d="M-5 -32.4l5 3.4 5-3.4v6l-5-3.4-5 3.4z"
          fill={WAX}
          stroke={INK}
          strokeWidth="1.2"
          strokeLinejoin="round"
        />
      )
    case 'leaf-pin':
      return (
        <path d="M-13 -54q4-5.4 8-1q-4 5.4-8 1z" fill={FOREST} stroke={INK} strokeWidth="1.1" />
      )
    case 'bell-tassel':
      return (
        <g>
          <path d="M14 -48v4" stroke={INK} strokeWidth="1.2" />
          <circle cx="14" cy="-42" r="2.7" fill={BRASS} stroke={INK} strokeWidth="1.2" />
        </g>
      )
    case 'sky-tassel':
      return (
        <g>
          <path d="M14 -48v9" stroke={SLATE} strokeWidth="2.2" strokeLinecap="round" />
          <circle cx="14" cy="-48" r="1.6" fill={SLATE} stroke={INK} strokeWidth="1" />
        </g>
      )
    default:
      return null
  }
}

/** Moon, star and orb sit above the cap (or the hair). */
export function Charm({ id }: { id: AdventurerLook['accessory'] }): React.JSX.Element | null {
  if (id === 'silver-moon')
    return (
      <path
        d="M-2.4 -64a4.4 4.4 0 1 0 5.4 5.6a3.4 3.4 0 1 1-5.4-5.6z"
        fill="#D9DDE2"
        stroke={INK}
        strokeWidth="1.1"
        strokeLinejoin="round"
      />
    )
  if (id === 'crystal-star')
    return (
      <path
        d="M0 -65l1.8 4.2 4.2 1.8-4.2 1.8L0 -53l-1.8-4.2L-6 -59l4.2-1.8z"
        fill="#B9C7E6"
        stroke={INK}
        strokeWidth="1.1"
        strokeLinejoin="round"
      />
    )
  if (id === 'amethyst-orbit')
    return (
      <g>
        <ellipse cx="0" cy="-59" rx="8.4" ry="2.6" fill="none" stroke="#6A4A7E" strokeWidth="1.2" />
        <circle cx="7.6" cy="-59.6" r="2.8" fill="#6A4A7E" stroke={INK} strokeWidth="1" />
      </g>
    )
  return null
}
