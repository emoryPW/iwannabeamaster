// The traveller in a sedge hat: one figure group (feet at the origin, hat apex at y -68), a figure svg and a bust.
// The cosmetic look recolours skin and hair and picks the face, hair cut, hat and accessory; the tier picks the outfit.
import { outfitOf, type TravellerLook } from '../model'
import { INK, INK2, MATSU, OCHRE, PRUS, SAKURA, SHU, SHUD, WASHI3 } from './palette'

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
  return (
    <g data-traveller="" data-tier={tier}>
      {staff ? <path d="M22 -50V17" stroke={INK2} strokeWidth="3" /> : null}
      <Hair look={look} />
      <ellipse cx="0" cy="-42" rx="9" ry="10" fill={look.skin} {...stroke} />
      <Eyes face={look.face} />
      <path
        d="M-2.4 -37.2q2.4 1.8 4.8 0"
        stroke={SHUD}
        strokeWidth="1.6"
        fill="none"
        strokeLinecap="round"
      />
      <path d="M-14 -32L-18 0H18L14 -32Q0 -28 -14 -32Z" fill={o.robe} {...stroke} />
      {o.trim ? (
        <path
          d="M-6 -30.6L0 -22L6 -30.6"
          fill="none"
          stroke={SAKURA}
          strokeWidth="2.4"
          strokeLinejoin="round"
        />
      ) : null}
      <path d="M-15 -14H15V-8H-15Z" fill={o.obi} {...stroke} />
      <path d="M-10 0V16M10 0V16" stroke={INK} strokeWidth="3" />
      <path d="M-14 17H-5M5 17H14" stroke={INK} strokeWidth="3" strokeLinecap="round" />
      {look.hat ? (
        <g>
          <path d="M-16 -50L0 -68L16 -50Z" fill={o.hat} {...stroke} strokeLinejoin="round" />
          <path d="M-16 -50H16" stroke={INK} strokeWidth="2" />
          {o.trim ? <path d="M-10.7 -56H10.7" stroke={SHU} strokeWidth="2.4" /> : null}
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

/** The framed bust print: ochre sky, a Prussian wave band, the traveller from the shoulders up. */
export function TravellerBust({
  look,
  tier
}: {
  look: TravellerLook
  tier: number
}): React.JSX.Element {
  return (
    <svg className="uk-bust" viewBox="0 0 60 60" aria-hidden="true" focusable="false">
      <rect width="60" height="60" fill={OCHRE} />
      <path d="M0 48Q15 40 30 48T60 48V60H0Z" fill={PRUS} />
      <path
        d="M8 44Q15 36 22 44M26 46Q33 38 40 46M42 49Q48 43 54 49"
        stroke="#F3E9D2"
        strokeWidth="1.4"
        fill="none"
      />
      <circle cx="49" cy="12" r="6" fill={SHU} stroke={INK} strokeWidth="1.4" />
      <g transform="translate(30 81.4) scale(1.17)">
        <Traveller look={look} tier={tier} staff={false} />
      </g>
    </svg>
  )
}

/** The character sheet print: a sakura sky, the red mountain, a wave band and the traveller full length. */
export function TravellerPrint({
  look,
  tier
}: {
  look: TravellerLook
  tier: number
}): React.JSX.Element {
  return (
    <svg className="uk-print" viewBox="0 0 120 150" aria-hidden="true" focusable="false">
      <rect width="120" height="150" fill="#F3D9BE" />
      <rect width="120" height="52" fill={SAKURA} />
      <circle cx="94" cy="28" r="13" fill={OCHRE} stroke={INK} strokeWidth="1.6" />
      <path
        d="M8 104L56 40Q64 34 72 40L116 104Z"
        fill={SHU}
        stroke={INK}
        strokeWidth="2"
        strokeLinejoin="round"
      />
      <path
        d="M44 56L56 40Q64 34 72 40L80 54L72 51L66 58L60 51L54 58L48 51Z"
        fill="#FFFFFF"
        stroke={INK}
        strokeWidth="1.4"
        strokeLinejoin="round"
      />
      <path d="M0 112Q30 100 60 112T120 112V150H0Z" fill={PRUS} />
      <path
        d="M10 118Q24 108 38 118M52 122Q68 110 84 122M90 126Q100 118 112 126"
        stroke="#F3E9D2"
        strokeWidth="1.6"
        fill="none"
      />
      <g transform="translate(60 126) scale(1.28)">
        <Traveller look={look} tier={tier} />
      </g>
    </svg>
  )
}
