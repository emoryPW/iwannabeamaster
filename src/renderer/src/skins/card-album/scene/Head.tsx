// The adventurer's head: face, jaw, ears, brows, hair cuts, crown, charm and accessory, in fine 1 px linework. The cosmetic look
// picks the face, hair, skin, headwear and accessory; the outfit tier sets the crown gem.
import { outfitOf, type AdventurerLook } from '../model'
import { CORAL, CREAM, GOLD, INK, LEMON, MINT } from './palette'

const line = { stroke: INK, strokeWidth: 1.3, strokeLinecap: 'round', fill: 'none' } as const
const HAIRLINE = 0.9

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
          <path d="M-10 -3l7 2M10 -3l-7 2" {...line} strokeWidth={1.2} />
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
      <g fill={look.hair} stroke={INK} strokeWidth="0.9">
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
        strokeWidth="1.1"
        strokeLinejoin="round"
      />
      <circle cx="0" cy="-18" r="2.6" fill={gem} stroke={INK} strokeWidth="0.8" />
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
        <circle cx="20" cy="-19" r="4" fill="#8A5BD0" stroke={INK} strokeWidth="0.9" />
      </g>
    )
  return null
}

/** The head: a face with jaw, ears, brows, nose and cheeks, then hair, crown, charm and accessory. */
export function Head({ look, tier }: { look: AdventurerLook; tier: number }): React.JSX.Element {
  const o = outfitOf(tier)
  return (
    <g data-head="">
      <HairBack look={look} />
      <path d="M-6 14h12v10q-6 3-12 0z" fill={look.skin} stroke={INK} strokeWidth={HAIRLINE} />
      <path d="M-6 14h12v4q-6 3-12 0z" fill="#0A0F18" opacity=".2" />
      <ellipse
        cx="-17"
        cy="3"
        rx="3"
        ry="4.2"
        fill={look.skin}
        stroke={INK}
        strokeWidth={HAIRLINE}
      />
      <ellipse
        cx="17"
        cy="3"
        rx="3"
        ry="4.2"
        fill={look.skin}
        stroke={INK}
        strokeWidth={HAIRLINE}
      />
      <path
        d="M-16.5 -2a16.5 16.5 0 0 1 33 0v5c0 9-7 15-16.5 15S-16.5 12-16.5 3z"
        fill={look.skin}
        stroke={INK}
        strokeWidth="1.1"
      />
      <path
        d="M-16.5 -2a16.5 16.5 0 0 1 33 0v5c0 9-7 15-16.5 15S-16.5 12-16.5 3z"
        fill="url(#ca-adv-lit)"
        opacity=".55"
      />
      <ellipse cx="-9.5" cy="8" rx="4.4" ry="3" fill="url(#ca-adv-cheek)" />
      <ellipse cx="9.5" cy="8" rx="4.4" ry="3" fill="url(#ca-adv-cheek)" />
      <path
        d="M0 4q-1.6 3.2 1.4 4"
        stroke={INK}
        strokeWidth=".8"
        fill="none"
        strokeLinecap="round"
        opacity=".6"
      />
      <HairFront look={look} />
      <Eyes face={look.face} />
      {look.face !== 'masked' ? (
        <path
          d="M-11 -4.2q4-2.6 8 0M3 -4.2q4-2.6 8 0"
          stroke={look.hair}
          strokeWidth="1.4"
          strokeLinecap="round"
          fill="none"
        />
      ) : null}
      {look.crown ? <Crown gem={o.gem} /> : null}
      <Charm id={look.accessory} high={look.crown} />
      <Accessory id={look.accessory} />
    </g>
  )
}
