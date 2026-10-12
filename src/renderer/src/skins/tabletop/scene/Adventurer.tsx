// The adventurer: one figure group (feet on y 17, cap apex at y -60), a figure svg, a bust and a character sheet print.
// The cosmetic look recolours skin and hair and picks the face, hair cut, cap and accessory; the tier picks the outfit.
import { outfitOf, type AdventurerLook } from '../model'
import {
  BRASS,
  BRASS_LT,
  FOREST,
  INK,
  INK2,
  LEATHER,
  LEATHER_DK,
  OXBLOOD,
  PARCH,
  PARCH_LT,
  PLUM,
  SLATE,
  WAX
} from './palette'

const stroke = { stroke: INK, strokeWidth: 2 } as const

function Eyes({ face }: { face: AdventurerLook['face'] }): React.JSX.Element {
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

function Hair({ look }: { look: AdventurerLook }): React.JSX.Element {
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

function Accessory({ id }: { id: AdventurerLook['accessory'] }): React.JSX.Element | null {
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
function Charm({ id }: { id: AdventurerLook['accessory'] }): React.JSX.Element | null {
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

export interface AdventurerProps {
  look: AdventurerLook
  tier: number
  /** The sword and shield beside the figure. */
  gear?: boolean
}

/** The figure in figure coordinates: feet on y 17, cap apex at y -60, x from -33 to 27 with the gear. */
export function Adventurer({ look, tier, gear = true }: AdventurerProps): React.JSX.Element {
  const o = outfitOf(tier)
  return (
    <g data-adventurer="" data-tier={tier}>
      <ellipse cx="0" cy="17" rx="19" ry="3" fill="#000" opacity=".3" />
      <path d="M-10 0V14M5 0V14" stroke={LEATHER_DK} strokeWidth="7" />
      <path d="M-14 17H-5M1 17H10" stroke={INK} strokeWidth="4" strokeLinecap="round" />
      {gear ? (
        <g>
          <path d="M24 -46V10" stroke={PARCH} strokeWidth="3.6" strokeLinecap="round" />
          <path d="M24 -46V10" stroke={INK} strokeWidth="1" strokeLinecap="round" />
          <path d="M18.4 -4h11.2" stroke={BRASS} strokeWidth="3.6" />
        </g>
      ) : null}
      <path
        d="M-14 -33L-17 2H17L14 -33Q0 -37 -14 -33Z"
        fill={o.tunic}
        {...stroke}
        strokeLinejoin="round"
      />
      {o.trim ? (
        <path
          d="M-7 -33.4L0 -24L7 -33.4"
          fill="none"
          stroke={PARCH}
          strokeWidth="2.6"
          strokeLinejoin="round"
        />
      ) : null}
      <rect x="-16" y="-13" width="32" height="6" fill={o.belt} {...stroke} />
      <rect x="-3.4" y="-14" width="6.8" height="8" fill={PARCH} stroke={INK} strokeWidth="1.4" />
      <path d="M13 -26l9 14" stroke={INK} strokeWidth="7" strokeLinecap="round" />
      <path d="M13 -26l9 14" stroke={look.skin} strokeWidth="3.4" strokeLinecap="round" />
      <Hair look={look} />
      <ellipse cx="0" cy="-42" rx="9.6" ry="10.6" fill={look.skin} {...stroke} />
      <Eyes face={look.face} />
      <path
        d="M-2.6 -36.6q2.6 2 5.2 0"
        stroke={OXBLOOD}
        strokeWidth="1.6"
        fill="none"
        strokeLinecap="round"
      />
      {look.hat ? (
        <g>
          <path
            d="M-10.6 -46Q-11.4 -59 0 -59Q11.4 -59 10.6 -46Z"
            fill={o.cap}
            stroke={INK}
            strokeWidth="2"
            strokeLinejoin="round"
          />
          <path d="M-10.8 -49H10.8" stroke={BRASS_LT} strokeWidth="3.4" />
          <path d="M-10.8 -50.8H10.8M-10.8 -47.2H10.8" stroke={INK} strokeWidth="1" />
          {o.trim ? (
            <path
              d="M6 -57q8-8 12-2q-5-1-12 6z"
              fill={WAX}
              stroke={INK}
              strokeWidth="1.3"
              strokeLinejoin="round"
            />
          ) : null}
        </g>
      ) : null}
      <Charm id={look.accessory} />
      <Accessory id={look.accessory} />
      {gear ? (
        <g>
          <circle cx="-22" cy="-12" r="12" fill={o.shield} stroke={INK} strokeWidth="2.4" />
          <circle cx="-22" cy="-12" r="8" fill="none" stroke={BRASS} strokeWidth="2" />
          <circle cx="-22" cy="-12" r="3.2" fill={BRASS_LT} stroke={INK} strokeWidth="1.2" />
        </g>
      ) : null}
    </g>
  )
}

/** The full figure as an svg (hero size). Decorative: the caller labels what matters. */
export function AdventurerFigure({
  look,
  tier
}: {
  look: AdventurerLook
  tier: number
}): React.JSX.Element {
  return (
    <svg className="tt-figure" viewBox="-34 -70 66 92" aria-hidden="true" focusable="false">
      <Adventurer look={look} tier={tier} />
    </svg>
  )
}

/** The framed bust (HUD): a plum night sky, a few stars and a hill, the adventurer from the shoulders up. */
export function AdventurerBust({
  look,
  tier
}: {
  look: AdventurerLook
  tier: number
}): React.JSX.Element {
  return (
    <svg className="tt-bust" viewBox="0 0 60 60" aria-hidden="true" focusable="false">
      <rect width="60" height="60" fill="#3A2A38" />
      <g fill={PARCH_LT}>
        <circle cx="8" cy="9" r="1" />
        <circle cx="50" cy="7" r="1.2" />
        <circle cx="42" cy="18" r=".9" />
      </g>
      <path d="M0 48Q16 36 32 46T60 42V60H0Z" fill="#24472D" />
      <g transform="translate(30 83.4) scale(1.2)">
        <Adventurer look={look} tier={tier} gear={false} />
      </g>
    </svg>
  )
}

/** The character sheet portrait: a stone arch over a night camp, hills and the adventurer full length. */
export function AdventurerPrint({
  look,
  tier
}: {
  look: AdventurerLook
  tier: number
}): React.JSX.Element {
  return (
    <svg className="tt-print" viewBox="0 0 120 150" aria-hidden="true" focusable="false">
      <rect width="120" height="150" fill={LEATHER_DK} />
      <path d="M12 150V54Q12 10 60 10T108 54V150Z" fill={PLUM} stroke={INK} strokeWidth="2" />
      <path
        d="M12 150V54Q12 10 60 10T108 54V150"
        fill="none"
        stroke={BRASS}
        strokeWidth="1.6"
        strokeDasharray="3 3"
      />
      <g fill={PARCH_LT}>
        <circle cx="34" cy="38" r="1.2" />
        <circle cx="80" cy="30" r="1.4" />
        <circle cx="90" cy="52" r="1" />
        <circle cx="50" cy="24" r="1" />
      </g>
      <circle cx="82" cy="46" r="9" fill={PARCH_LT} />
      <circle cx="87" cy="43" r="8.4" fill={PLUM} />
      <path d="M12 104Q40 88 64 100T108 96V150H12Z" fill="#24472D" stroke={INK} strokeWidth="1.6" />
      <path d="M12 126Q60 112 108 124V150H12Z" fill={LEATHER} stroke={INK} strokeWidth="1.6" />
      <path
        d="M84 126l12-22 12 22z"
        fill={WAX}
        stroke={INK}
        strokeWidth="1.6"
        strokeLinejoin="round"
      />
      <g transform="translate(52 128) scale(1.3)">
        <Adventurer look={look} tier={tier} />
      </g>
      <rect x="1" y="1" width="118" height="148" fill="none" stroke={INK2} strokeWidth="2" />
    </svg>
  )
}
