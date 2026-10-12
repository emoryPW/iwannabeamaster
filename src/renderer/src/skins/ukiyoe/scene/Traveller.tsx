// The traveller in a sedge hat: one figure group (feet at the origin, hat apex at y -68), a figure svg and a bust.
// The cosmetic look recolours skin and hair and picks the face, hair cut, hat and accessory; the tier picks the outfit.
import { outfitOf, type TravellerLook } from '../model'
import {
  CEDAR,
  CEDAR_DEEP,
  INK,
  INK2,
  MATSU,
  OCHRE,
  PRUS,
  SAKURA,
  SHU,
  SHUD,
  WASHI2,
  WASHI3
} from './palette'

const stroke = { stroke: INK, strokeWidth: 2 } as const

function Eyes({ face }: { face: TravellerLook['face'] }): React.JSX.Element {
  const line = { stroke: INK, strokeWidth: 2, strokeLinecap: 'round', fill: 'none' } as const
  switch (face) {
    case 'bright':
      return (
        <g fill={INK}>
          <circle cx="-3.4" cy="-44" r="1.5" />
          <circle cx="3.6" cy="-44" r="1.5" />
        </g>
      )
    case 'calm':
      return <path d="M-6 -44h3.4M2.6 -44h3.4" {...line} />
    case 'focused':
      return (
        <g>
          <path d="M-6 -47.6l4 .9M6 -47.6l-4 .9" {...line} strokeWidth={1.4} />
          <g fill={INK}>
            <circle cx="-3.4" cy="-44" r="1.3" />
            <circle cx="3.6" cy="-44" r="1.3" />
          </g>
        </g>
      )
    case 'playful':
      return (
        <g>
          <circle cx="-3.4" cy="-44" r="1.4" fill={INK} />
          <path d="M1.6 -43.6q2-2.6 4 0" {...line} />
        </g>
      )
    case 'masked':
      return (
        <g>
          <rect x="-9" y="-47.5" width="18" height="6" fill={INK} />
          <path d="M-5 -44.5h3M2 -44.5h3" stroke={WASHI3} strokeWidth="1.6" strokeLinecap="round" />
        </g>
      )
    default:
      return <path d="M-6 -43.4q2-2.4 3.6 0M2.4 -43.4q2-2.4 3.6 0" {...line} />
  }
}

function Hair({ look }: { look: TravellerLook }): React.JSX.Element {
  const tufts = { stroke: look.hair, strokeWidth: 3, strokeLinecap: 'round', fill: 'none' } as const
  if (look.hat)
    return (
      <g>
        <path d="M-9.4 -47q-1.2 5 .6 9M9.4 -47q1.2 5-.6 9" {...tufts} />
      </g>
    )
  return (
    <g>
      <path
        d="M-9.8 -43Q-11 -56 0 -56Q11 -56 9.8 -43Q8.6 -50 0 -50.4Q-8.6 -50 -9.8 -43Z"
        fill={look.hair}
        stroke={INK}
        strokeWidth="1.6"
        strokeLinejoin="round"
      />
      {look.hairId === 'side' ? <path d="M9.6 -48q4 4 2.4 10" {...tufts} /> : null}
      {look.hairId === 'curly' ? (
        <g fill={look.hair} stroke={INK} strokeWidth="1.2">
          <circle cx="-5.5" cy="-55.5" r="3" />
          <circle cx="0" cy="-57.5" r="3.2" />
          <circle cx="5.5" cy="-55.5" r="3" />
        </g>
      ) : null}
      {look.hairId === 'tied' ? (
        <g>
          <path
            d="M0 -56q0-6 5.5-8"
            stroke={INK}
            strokeWidth="3.4"
            strokeLinecap="round"
            fill="none"
          />
          <path
            d="M0 -56q0-6 5.5-8"
            stroke={look.hair}
            strokeWidth="1.8"
            strokeLinecap="round"
            fill="none"
          />
          <ellipse
            cx="6.4"
            cy="-64.4"
            rx="2"
            ry="1.4"
            fill={look.hair}
            stroke={INK}
            strokeWidth="1"
          />
        </g>
      ) : null}
    </g>
  )
}

function Accessory({ id }: { id: TravellerLook['accessory'] }): React.JSX.Element | null {
  switch (id) {
    case 'cloth-knot':
      return (
        <path
          d="M-4.4 -32.4l4.4 3.2 4.4-3.2v5.4l-4.4-3.2-4.4 3.2z"
          fill={SAKURA}
          stroke={INK}
          strokeWidth="1.2"
          strokeLinejoin="round"
        />
      )
    case 'leaf-pin':
      return <path d="M-13 -54q4-5.4 8-1q-4 5.4-8 1z" fill={MATSU} stroke={INK} strokeWidth="1.1" />
    case 'bell-tassel':
      return (
        <g>
          <path d="M14 -49v4" stroke={INK} strokeWidth="1.2" />
          <circle cx="14" cy="-43" r="2.6" fill={OCHRE} stroke={INK} strokeWidth="1.2" />
        </g>
      )
    case 'sky-tassel':
      return (
        <g>
          <path d="M14 -49v9" stroke={PRUS} strokeWidth="2.2" strokeLinecap="round" />
          <circle cx="14" cy="-49" r="1.6" fill={PRUS} stroke={INK} strokeWidth="1" />
        </g>
      )
    default:
      return null
  }
}

/** Moon, star and orb sit above the hat (or the hair). */
function Charm({ id }: { id: TravellerLook['accessory'] }): React.JSX.Element | null {
  if (id === 'silver-moon')
    return (
      <path
        d="M-2.4 -63a4.4 4.4 0 1 0 5.4 5.6a3.4 3.4 0 1 1-5.4-5.6z"
        fill="#D9DDE2"
        stroke={INK}
        strokeWidth="1.1"
        strokeLinejoin="round"
      />
    )
  if (id === 'crystal-star')
    return (
      <path
        d="M0 -64l1.8 4.2 4.2 1.8-4.2 1.8L0 -52l-1.8-4.2L-6 -58l4.2-1.8z"
        fill="#B9C7E6"
        stroke={INK}
        strokeWidth="1.1"
        strokeLinejoin="round"
      />
    )
  if (id === 'amethyst-orbit')
    return (
      <g>
        <ellipse cx="0" cy="-58" rx="8" ry="2.6" fill="none" stroke="#6A4A7E" strokeWidth="1.2" />
        <circle cx="7.4" cy="-58.6" r="2.8" fill="#6A4A7E" stroke={INK} strokeWidth="1" />
      </g>
    )
  return null
}

export interface TravellerProps {
  look: TravellerLook
  tier: number
  /** The walking staff to the right of the figure. */
  staff?: boolean
}

/** The figure in figure coordinates: feet on y 17, hat apex at y -68, x from -18 to 24 with the staff. */
export function Traveller({ look, tier, staff = true }: TravellerProps): React.JSX.Element {
  const o = outfitOf(tier)
  const fine = { stroke: INK, strokeWidth: 0.8, fill: 'none', strokeLinecap: 'round' } as const
  return (
    <g data-traveller="" data-tier={tier}>
      <ellipse cx="0" cy="17.5" rx="19" ry="2.6" fill={INK} opacity=".16" />
      {staff ? (
        <g>
          <path d="M22 -52V17" stroke={INK} strokeWidth="3.4" strokeLinecap="round" />
          <path d="M22 -52V17" stroke={CEDAR} strokeWidth="1.8" strokeLinecap="round" />
          <path d="M22 -30v1.4M22 -12v1.4" stroke={CEDAR_DEEP} strokeWidth="1.2" />
          <path d="M20.4 -50q1.6 -2.4 3.2 0" stroke={INK} strokeWidth="1" fill="none" />
        </g>
      ) : null}
      <Hair look={look} />
      <path d="M-4 -33.4h8v3.6q-4 2.4-8 0z" fill={look.skin} stroke={INK} strokeWidth="1.2" />
      <ellipse cx="0" cy="-42" rx="9" ry="10" fill={look.skin} {...stroke} strokeWidth="1.7" />
      <path
        d="M-8.6 -38.8q0.8 3.6 3.6 5.6M8.6 -38.8q-0.8 3.6-3.6 5.6"
        stroke={SHUD}
        strokeWidth=".7"
        fill="none"
        opacity=".35"
      />
      <ellipse cx="-9" cy="-42" rx="1.5" ry="2.4" fill={look.skin} stroke={INK} strokeWidth="1" />
      <ellipse cx="9" cy="-42" rx="1.5" ry="2.4" fill={look.skin} stroke={INK} strokeWidth="1" />
      <Eyes face={look.face} />
      <path
        d="M-0.4 -43q-1 2.6 .6 3.2"
        stroke={INK2}
        strokeWidth=".9"
        fill="none"
        strokeLinecap="round"
      />
      <circle cx="-5.6" cy="-39.4" r="1.7" fill={SAKURA} opacity=".5" />
      <circle cx="5.6" cy="-39.4" r="1.7" fill={SAKURA} opacity=".5" />
      <path
        d="M-2.4 -37.2q2.4 1.8 4.8 0"
        stroke={SHUD}
        strokeWidth="1.5"
        fill="none"
        strokeLinecap="round"
      />
      {/* robe: body, overlapping collar, sleeves with hanging cuffs, fold hatching, the weave of the tier */}
      <path
        d="M-14 -32L-18 0H18L14 -32Q0 -28 -14 -32Z"
        fill={o.robe}
        {...stroke}
        strokeWidth="1.7"
        strokeLinejoin="round"
      />
      <path d="M-4.6 -31.6L2 -14M4.6 -31.6L-2 -14" stroke={INK} strokeWidth="1.3" fill="none" />
      <path
        d="M-5 -31.4L0.4 -22L-1 -14"
        fill="none"
        stroke={WASHI3}
        strokeWidth="1.6"
        strokeLinejoin="round"
      />
      <path
        d="M-15 -30Q-23 -24 -22 -9L-14.4 -9Q-14.6 -20 -13 -25Z"
        fill={o.robe}
        stroke={INK}
        strokeWidth="1.5"
        strokeLinejoin="round"
      />
      <path
        d="M15 -30Q23 -24 22 -9L14.4 -9Q14.6 -20 13 -25Z"
        fill={o.robe}
        stroke={INK}
        strokeWidth="1.5"
        strokeLinejoin="round"
      />
      <path d="M-22 -9L-14.4 -9M22 -9L14.4 -9" stroke={WASHI3} strokeWidth="1.4" />
      <path d="M-11 -4V0M-7 -6L-8 0M8 -6L9 0M12 -4V0M-3 -8V-2M3 -8V-2" {...fine} opacity=".55" />
      {tier >= 2 ? (
        <path
          d="M-9 -26l2 2-2 2-2-2zM-3 -22l2 2-2 2-2-2zM6 -26l2 2-2 2-2-2zM-10 -19l2 2-2 2-2-2zM11 -20l2 2-2 2-2-2z"
          fill={WASHI3}
          opacity=".5"
        />
      ) : null}
      {o.trim ? (
        <path
          d="M-6 -30.6L0 -22L6 -30.6"
          fill="none"
          stroke={SAKURA}
          strokeWidth="1.8"
          strokeLinejoin="round"
        />
      ) : null}
      <path d="M-15 -14H15V-8H-15Z" fill={o.obi} {...stroke} strokeWidth="1.5" />
      <path d="M-15 -11H15" stroke={INK} strokeWidth=".6" opacity=".5" />
      <path
        d="M5 -14l4 -3 4 3M5 -8l4 3 4 -3"
        fill="none"
        stroke={INK}
        strokeWidth="1.1"
        strokeLinejoin="round"
      />
      {/* legs: wrapped gaiters, straw sandals */}
      <path d="M-10 -8V14M10 -8V14" stroke={INK} strokeWidth="4.8" strokeLinecap="round" />
      <path d="M-10 -8V14M10 -8V14" stroke={WASHI2} strokeWidth="2.8" strokeLinecap="round" />
      <path
        d="M-12 -2l4 -1.4M-12 3l4 -1.4M-12 8l4 -1.4M8 -2l4 -1.4M8 3l4 -1.4M8 8l4 -1.4"
        stroke={INK2}
        strokeWidth=".8"
      />
      <path d="M-15 17.5H-5M5 17.5H15" stroke={INK} strokeWidth="3.2" strokeLinecap="round" />
      <path d="M-14 15.5H-6M6 15.5H14" stroke={OCHRE} strokeWidth="1" strokeLinecap="round" />
      {look.hat ? (
        <g>
          <path
            d="M-17 -49Q0 -52 17 -49L0 -69Z"
            fill={o.hat}
            {...stroke}
            strokeWidth="1.7"
            strokeLinejoin="round"
          />
          <path d="M-17 -49Q0 -46 17 -49" fill="none" stroke={INK} strokeWidth="1.4" />
          <path
            d="M0 -68L-10 -48.6M0 -68L-5 -48M0 -68L0 -47.8M0 -68L5 -48M0 -68L10 -48.6"
            stroke={INK}
            strokeWidth=".6"
            opacity=".55"
          />
          <path
            d="M-12.6 -55.6Q0 -53 12.6 -55.6M-8 -61.6Q0 -60 8 -61.6"
            stroke={INK}
            strokeWidth=".6"
            fill="none"
            opacity=".5"
          />
          {o.trim ? <path d="M-10.7 -56H10.7" stroke={SHU} strokeWidth="2" /> : null}
          <path
            d="M-8.6 -48.4Q-9 -40 -6 -34M8.6 -48.4Q9 -40 6 -34"
            stroke={SHU}
            strokeWidth="1"
            fill="none"
          />
        </g>
      ) : null}
      <Charm id={look.accessory} />
      <Accessory id={look.accessory} />
    </g>
  )
}

/** The full figure as an svg (hero size, the road marker). Decorative: the caller labels what matters. */
export function TravellerFigure({
  look,
  tier
}: {
  look: TravellerLook
  tier: number
}): React.JSX.Element {
  return (
    <svg className="uk-figure" viewBox="-24 -72 48 92" aria-hidden="true" focusable="false">
      <Traveller look={look} tier={tier} />
    </svg>
  )
}
