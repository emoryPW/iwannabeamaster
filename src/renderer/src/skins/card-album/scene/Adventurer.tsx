// The adventurer card art: a round-headed knight in candy colours (ported from the approved mockup). One figure group
// (feet at the origin, head centre at y -102, face radius 17), a figure svg, a bust and a hero card print. The cosmetic
// look recolours skin and hair and picks the face, hair cut, crown and charm; the outfit tier recolours the armour.
import { outfitOf, type AdventurerLook } from '../model'
import { CANDY, CORAL, CREAM, FELT, FELT_DEEP, GOLD, INK, LEMON, MINT, WOOD } from './palette'

const line = { stroke: INK, strokeWidth: 2, strokeLinecap: 'round', fill: 'none' } as const

function Eyes({ face }: { face: AdventurerLook['face'] }): React.JSX.Element {
  switch (face) {
    case 'bright':
      return (
        <g>
          <circle cx="-6.5" cy="2" r="2.6" fill={INK} />
          <circle cx="7" cy="2" r="2.6" fill={INK} />
          <path
            d="M-5 9q5 6 10 0z"
            fill={INK}
            stroke={INK}
            strokeWidth="1"
            strokeLinejoin="round"
          />
        </g>
      )
    case 'calm':
      return (
        <g>
          <path d="M-9 2q2.6 2.6 5 0M4 2q2.6 2.6 5 0" {...line} />
          <path d="M-3 9.5q3 2 6 0" {...line} />
        </g>
      )
    case 'focused':
      return (
        <g>
          <path d="M-10 -3l7 2M10 -3l-7 2" {...line} strokeWidth={1.8} />
          <circle cx="-6.5" cy="2.4" r="1.8" fill={INK} />
          <circle cx="7" cy="2.4" r="1.8" fill={INK} />
          <path d="M-4 10h8" {...line} />
        </g>
      )
    case 'playful':
      return (
        <g>
          <circle cx="-6.5" cy="2" r="2" fill={INK} />
          <path d="M3 3q4-5 8 0" {...line} />
          <path d="M-5 9q6 5 12 -1" {...line} />
        </g>
      )
    case 'masked':
      return (
        <g>
          <rect x="-13" y="-3" width="26" height="9" rx="4" fill={INK} />
          <path d="M-8 1.5h5M3 1.5h5" stroke={CREAM} strokeWidth="2.4" strokeLinecap="round" />
          <path d="M-3 11q3 2 6 0" {...line} />
        </g>
      )
    default:
      return (
        <g>
          <circle cx="-6.5" cy="2" r="2" fill={INK} />
          <circle cx="6.5" cy="2" r="2" fill={INK} />
          <path d="M-5 9q5 4 10 0" {...line} />
        </g>
      )
  }
}

/** Hair behind and over the head: a cap on every cut, plus curls, a tail or side locks. */
function HairBack({ look }: { look: AdventurerLook }): React.JSX.Element | null {
  if (look.hairId === 'curly')
    return (
      <g fill={look.hair} stroke={INK} strokeWidth="1.4">
        <circle cx="-11" cy="-13" r="7" />
        <circle cx="0" cy="-17" r="7.6" />
        <circle cx="11" cy="-13" r="7" />
      </g>
    )
  if (look.hairId === 'tied')
    return (
      <g fill="none" strokeLinecap="round">
        <path d="M14 -13q18 -4 17 14q-1 8 -7 12" stroke={INK} strokeWidth="9" />
        <path d="M14 -13q18 -4 17 14q-1 8 -7 12" stroke={look.hair} strokeWidth="5.4" />
      </g>
    )
  return null
}

function HairFront({ look }: { look: AdventurerLook }): React.JSX.Element {
  return (
    <g fill={look.hair}>
      <path d="M-18 -2a18 18 0 0 1 36 0c-5-5-11-7-18-7s-13 2-18 7z" />
      {look.hairId === 'side' ? (
        <g>
          <path d="M-18 -1c0 10 2 14 2 14-4-4-5-9-2-14z" />
          <path d="M18 -1c0 10-2 14-2 14 4-4 5-9 2-14z" />
        </g>
      ) : null}
      {look.hairId === 'tied' ? (
        <rect
          x="12"
          y="-17"
          width="6"
          height="8"
          rx="2"
          fill={LEMON}
          stroke={INK}
          strokeWidth="1.6"
        />
      ) : null}
    </g>
  )
}

function Crown({ gem }: { gem: string }): React.JSX.Element {
  return (
    <g>
      <path
        d="M-12 -12L-14 -26l7 5 7-10 7 10 7-5-2 14z"
        fill={LEMON}
        stroke={INK}
        strokeWidth="2"
        strokeLinejoin="round"
      />
      <circle cx="0" cy="-18" r="2.6" fill={gem} stroke={INK} strokeWidth="1.2" />
    </g>
  )
}

function Accessory({ id }: { id: AdventurerLook['accessory'] }): React.JSX.Element | null {
  switch (id) {
    case 'cloth-knot':
      return (
        <path
          d="M-8 21l8 5 8-5v10l-8-5-8 5z"
          fill={CORAL}
          stroke={INK}
          strokeWidth="1.6"
          strokeLinejoin="round"
        />
      )
    case 'leaf-pin':
      return <path d="M-19 -9q5-10 13-3q-5 10-13 3z" fill={MINT} stroke={INK} strokeWidth="1.6" />
    case 'bell-tassel':
      return (
        <g>
          <path d="M17 4v6" stroke={INK} strokeWidth="1.6" />
          <circle cx="17" cy="12" r="4" fill={GOLD} stroke={INK} strokeWidth="1.6" />
        </g>
      )
    case 'sky-tassel':
      return (
        <g>
          <path d="M-17 4v9" stroke="#3F9FC4" strokeWidth="3" strokeLinecap="round" />
          <circle cx="-17" cy="3" r="2.4" fill="#3F9FC4" stroke={INK} strokeWidth="1.2" />
        </g>
      )
    default:
      return null
  }
}

/** Moon, star and orbit float above the head (above the crown when it is worn). */
function Charm({
  id,
  high
}: {
  id: AdventurerLook['accessory']
  high: boolean
}): React.JSX.Element | null {
  const y = high ? -34 : -28
  if (id === 'silver-moon')
    return (
      <path
        d={`M-3 ${y - 4}a6 6 0 1 0 7.5 7.7a4.6 4.6 0 1 1-7.5-7.7z`}
        fill="#D9DDE2"
        stroke={INK}
        strokeWidth="1.4"
        strokeLinejoin="round"
      />
    )
  if (id === 'crystal-star')
    return (
      <path
        d={`M0 ${y - 6}l2.6 6 6 2.6-6 2.6L0 ${y + 11}l-2.6-6-6-2.6 6-2.6z`}
        fill="#BFD8E6"
        stroke={INK}
        strokeWidth="1.4"
        strokeLinejoin="round"
      />
    )
  if (id === 'amethyst-orbit')
    return (
      <g>
        <ellipse cx="0" cy="-16" rx="21" ry="5.4" fill="none" stroke="#7A4FC0" strokeWidth="1.8" />
        <circle cx="20" cy="-19" r="4" fill="#8A5BD0" stroke={INK} strokeWidth="1.4" />
      </g>
    )
  return null
}

/** The head: face radius 17 around the origin, with hair, crown, face and accessory. */
export function Head({ look, tier }: { look: AdventurerLook; tier: number }): React.JSX.Element {
  const o = outfitOf(tier)
  return (
    <g data-head="">
      <HairBack look={look} />
      <circle cx="0" cy="0" r="17" fill={look.skin} />
      <HairFront look={look} />
      <Eyes face={look.face} />
      {look.crown ? <Crown gem={o.gem} /> : null}
      <Charm id={look.accessory} high={look.crown} />
      <Accessory id={look.accessory} />
    </g>
  )
}

export interface AdventurerProps {
  look: AdventurerLook
  tier: number
  /** The sword and the shield (the full figure and the card print). */
  gear?: boolean
}

/** The figure in figure coordinates: feet on y 0, head centre at y -102, x from -51 (shield) to 20 (sword). */
export function Adventurer({ look, tier, gear = true }: AdventurerProps): React.JSX.Element {
  const o = outfitOf(tier)
  return (
    <g data-adventurer="" data-tier={tier}>
      <ellipse cx="0" cy="4" rx="30" ry="6" fill={FELT} opacity=".45" />
      {o.cape ? (
        <path
          d="M-14 -80L-26 -8L26 -8L14 -80z"
          fill={o.cape}
          stroke={INK}
          strokeWidth="2"
          strokeLinejoin="round"
        />
      ) : null}
      <rect x="-12" y="-30" width="9" height="30" fill={WOOD} />
      <rect x="3" y="-30" width="9" height="30" fill={WOOD} />
      <rect x="-15" y="-84" width="30" height="58" rx="8" fill={o.armor} />
      <path d="M-15 -60h30v8h-30z" fill={o.armorShade} />
      <rect x="-15" y="-46" width="30" height="5" fill={o.belt} />
      {gear ? (
        <g>
          <rect
            x="14"
            y="-80"
            width="6"
            height="40"
            rx="3"
            fill={o.armor}
            stroke={INK}
            strokeWidth="1.4"
            transform="rotate(14 17 -60)"
          />
          <g transform="translate(-32 -52)">
            <circle r="19" fill={o.shield} stroke={INK} strokeWidth="3" />
            <path d="M0 -14v28M-14 0h28" stroke={LEMON} strokeWidth="4" />
          </g>
        </g>
      ) : null}
      <g transform="translate(0 -102)">
        <Head look={look} tier={tier} />
      </g>
    </g>
  )
}

/** The full figure as an svg (the camp's adventurer). Decorative: the caller labels what matters. */
export function AdventurerFigure({
  look,
  tier
}: {
  look: AdventurerLook
  tier: number
}): React.JSX.Element {
  return (
    <svg className="ca-figure" viewBox="-52 -144 76 152" aria-hidden="true" focusable="false">
      <Adventurer look={look} tier={tier} />
    </svg>
  )
}

/** The bust card (HUD, token): a candy field, a pale sun, shoulders and the head. */
export function AdventurerBust({
  look,
  tier,
  candy
}: {
  look: AdventurerLook
  tier: number
  candy: number
}): React.JSX.Element {
  const o = outfitOf(tier)
  return (
    <svg className="ca-bust" viewBox="0 0 64 64" aria-hidden="true" focusable="false">
      <rect width="64" height="64" fill={CANDY[candy % 5]} />
      <circle cx="52" cy="10" r="14" fill={CREAM} opacity=".55" />
      <path d="M6 64c0-14 10-20 26-20s26 6 26 20z" fill={o.armor} />
      <path d="M24 44h16l-3 8H27z" fill={look.skin} />
      <g transform="translate(32 30) scale(.8)">
        <Head look={look} tier={tier} />
      </g>
    </svg>
  )
}

/** The hero card print (character sheet): candy sky, a pale sun, hills and the full figure. */
export function AdventurerPrint({
  look,
  tier,
  candy
}: {
  look: AdventurerLook
  tier: number
  candy: number
}): React.JSX.Element {
  return (
    <svg className="ca-print" viewBox="0 0 120 150" aria-hidden="true" focusable="false">
      <rect width="120" height="150" fill={CANDY[candy % 5]} />
      <circle cx="94" cy="30" r="17" fill={CREAM} opacity=".6" />
      <path d="M0 108Q30 84 62 102T120 96V150H0z" fill="#3FA58A" />
      <path d="M0 124Q40 106 80 122T120 118V150H0z" fill="#2E8A5E" />
      <rect y="136" width="120" height="14" fill={FELT_DEEP} />
      <g transform="translate(68 136) scale(.78)">
        <Adventurer look={look} tier={tier} />
      </g>
    </svg>
  )
}
