// The scholar: one figure group (feet at the origin, head centre at y -77, topknot top at about y -104), a full figure
// svg, the moon-gate bust and the character-sheet print. The cosmetic look recolours skin and hair and picks the face,
// hair cut, crown and accessory; the outfit tier picks the robe, the trim and the crown.
import { useId } from 'react'
import { outfitOf, type ScholarLook } from '../model'
import {
  AZU_FILL,
  CIN,
  CIN_GLOW,
  DEEP,
  FLAME,
  GILT,
  GILT_DEEP,
  GILT_LIGHT,
  JADE,
  JADE_DEEP,
  MOON,
  WOOD
} from './palette'

const INK = DEEP
const MOUTH = '#7a3a24'

function Eyes({ face }: { face: ScholarLook['face'] }): React.JSX.Element {
  const line = { stroke: INK, strokeWidth: 1.5, strokeLinecap: 'round', fill: 'none' } as const
  switch (face) {
    case 'bright':
      return (
        <g fill={INK}>
          <circle cx="-4.5" cy="-76" r="1.9" />
          <circle cx="4.5" cy="-76" r="1.9" />
          <circle cx="-3.9" cy="-76.6" r="0.6" fill={MOON} />
          <circle cx="5.1" cy="-76.6" r="0.6" fill={MOON} />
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
          <path d="M-7 -76h4M3 -76h4" stroke={GILT} strokeWidth="1.6" strokeLinecap="round" />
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

function Hair({ look }: { look: ScholarLook }): React.JSX.Element {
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
function Crown({ kind }: { kind: 0 | 1 | 2 | 3 }): React.JSX.Element {
  switch (kind) {
    case 0:
      return <path d="M-6 -96H6" stroke="#8f8470" strokeWidth="2.4" />
    case 1:
      return <path d="M-8 -97H8" stroke={GILT} strokeWidth="2" strokeLinecap="round" />
    case 2:
      return (
        <g>
          <path d="M-6 -96L-4.6 -103H4.6L6 -96Z" fill={GILT} stroke={GILT_DEEP} strokeWidth="0.8" />
          <circle cx="0" cy="-104.2" r="2" fill={CIN} stroke={GILT} strokeWidth="0.8" />
          <path d="M-9 -96.6H9" stroke={GILT} strokeWidth="1.6" strokeLinecap="round" />
        </g>
      )
    default:
      return (
        <g fill={GILT} stroke={GILT_DEEP} strokeWidth="0.8" strokeLinejoin="round">
          <path d="M-6 -96L-4.6 -103H4.6L6 -96Z" />
          <path d="M5.4 -99Q15 -102 18 -95Q11 -96 5.4 -95Z" />
          <path d="M-5.4 -99Q-15 -102 -18 -95Q-11 -96 -5.4 -95Z" />
          <circle cx="0" cy="-104.2" r="2" fill={CIN} stroke={GILT} />
        </g>
      )
  }
}

function Accessory({ id }: { id: ScholarLook['accessory'] }): React.JSX.Element | null {
  switch (id) {
    case 'cloth-knot':
      return (
        <path
          d="M-5 -66l5 3.6 5-3.6v6.4l-5-3.6-5 3.6z"
          fill={CIN}
          stroke={GILT}
          strokeWidth="0.9"
          strokeLinejoin="round"
        />
      )
    case 'leaf-pin':
      return (
        <path d="M-17 -89q4-6.4 9.4-1q-4 6.4-9.4 1z" fill={JADE} stroke={GILT} strokeWidth="0.9" />
      )
    case 'bell-tassel':
      return (
        <g>
          <path d="M13.6 -80v5" stroke={GILT} strokeWidth="1.2" />
          <circle cx="13.6" cy="-72.4" r="2.9" fill={GILT} stroke={GILT_DEEP} strokeWidth="1" />
        </g>
      )
    case 'sky-tassel':
      return (
        <g>
          <path d="M13.6 -82v10" stroke="#86bcd6" strokeWidth="2.4" strokeLinecap="round" />
          <circle cx="13.6" cy="-82" r="1.9" fill="#86bcd6" stroke={GILT} strokeWidth="0.8" />
        </g>
      )
    case 'silver-moon':
      return (
        <path
          d="M11 -105a4.6 4.6 0 1 0 5.6 5.8a3.5 3.5 0 1 1-5.6-5.8z"
          fill="#d9dde2"
          stroke={GILT_DEEP}
          strokeWidth="0.8"
          strokeLinejoin="round"
        />
      )
    case 'crystal-star':
      return (
        <path
          d="M15 -106l1.9 4.3 4.3 1.9-4.3 1.9L15 -93.6l-1.9-4.3-4.3-1.9 4.3-1.9z"
          fill="#b9c7e6"
          stroke={GILT_DEEP}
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
          <circle cx="14.4" cy="-93" r="3" fill="#9b7bc4" stroke={GILT} strokeWidth="0.9" />
        </g>
      )
    default:
      return null
  }
}

export interface ScholarProps {
  look: ScholarLook
  tier: number
  /** The staff with its lantern, in the right hand. */
  staff?: boolean
}

export function Scholar({ look, tier, staff = true }: ScholarProps): React.JSX.Element {
  const o = outfitOf(tier)
  return (
    <g data-scholar="" data-tier={tier}>
      <ellipse cx="0" cy="2" rx="26" ry="6" fill="#000" opacity="0.4" />
      <path d="M-12 -12V0H-3V-12ZM3 -12V0H12V-12Z" fill={INK} />
      <path d="M-15 -66H15L24 -8H-24Z" fill={o.robe} stroke={GILT} strokeWidth="1" />
      <path d="M-15 -66L0 -48L15 -66L10 -68L0 -56L-10 -68Z" fill={o.collar} />
      <rect x="-18" y="-38" width="36" height="6" fill={o.sash} />
      <path d="M0 -32V-14" stroke={INK} strokeWidth="2" opacity="0.45" />
      {o.trim ? (
        <g fill="none" stroke={GILT} strokeWidth="1.6">
          <path d="M-24 -8H24" />
          <path d="M-8 -26a3 3 0 1 0 6 0M2 -26a3 3 0 1 0 6 0" strokeWidth="1.2" />
        </g>
      ) : null}
      <path d="M15 -62L28 -44L24 -40L12 -52Z" fill={o.robe} stroke={GILT} strokeWidth="0.8" />
      <circle cx="27" cy="-42" r="4" fill={look.skin} />
      {staff ? (
        <g>
          <path d="M27 -96V6" stroke={WOOD} strokeWidth="3" />
          <circle cx="27" cy="-84" r="18" fill={CIN_GLOW} opacity="0.2" />
          <circle cx="27" cy="-84" r="11" fill={CIN_GLOW} opacity="0.25" />
          <ellipse cx="27" cy="-84" rx="7" ry="9" fill={CIN_GLOW} stroke={GILT} strokeWidth="1.4" />
          <ellipse cx="27" cy="-84" rx="3" ry="4.6" fill={FLAME} opacity="0.85" />
        </g>
      ) : null}
      <circle cx="0" cy="-77" r="12" fill={look.skin} />
      <Hair look={look} />
      {look.crown ? <Crown kind={o.crownKind} /> : null}
      <Eyes face={look.face} />
      <path d="M-3 -70Q0 -68 3 -70" stroke={MOUTH} fill="none" strokeWidth="1.2" />
      <Accessory id={look.accessory} />
    </g>
  )
}

/** The full figure as an svg (the hero, the sheet). Decorative: the caller labels what matters. */
export function ScholarFigure({
  look,
  tier
}: {
  look: ScholarLook
  tier: number
}): React.JSX.Element {
  return (
    <svg className="dq-figure" viewBox="-30 -110 76 122" aria-hidden="true" focusable="false">
      <Scholar look={look} tier={tier} />
    </svg>
  )
}

/** The bust in a round moon gate: jade ground, an azurite band, the scholar from the shoulders up, a gilt ring. */
export function ScholarBust({
  look,
  tier
}: {
  look: ScholarLook
  tier: number
}): React.JSX.Element {
  const clip = `dq-gate-${useId().replace(/[^a-zA-Z0-9]/g, '')}`
  return (
    <svg className="dq-bust" viewBox="0 0 56 56" aria-hidden="true" focusable="false">
      <defs>
        <clipPath id={clip}>
          <circle cx="28" cy="28" r="25" />
        </clipPath>
      </defs>
      <g clipPath={`url(#${clip})`}>
        <rect width="56" height="56" fill={JADE_DEEP} />
        <path d="M0 40Q14 30 28 38T56 34V56H0Z" fill={AZU_FILL} />
        <g transform="translate(28 88) scale(0.86)">
          <Scholar look={look} tier={tier} staff={false} />
        </g>
      </g>
      <circle cx="28" cy="28" r="25" fill="none" stroke={GILT} strokeWidth="2.2" />
      <circle cx="28" cy="28" r="27" fill="none" stroke={CIN} strokeWidth="1.2" />
    </svg>
  )
}

/** The character sheet print: a lacquer panel, a moon-gate window on blue-green hills, the scholar full length. */
export function ScholarPrint({
  look,
  tier
}: {
  look: ScholarLook
  tier: number
}): React.JSX.Element {
  const clip = `dq-sheet-${useId().replace(/[^a-zA-Z0-9]/g, '')}`
  return (
    <svg className="dq-print" viewBox="0 0 120 150" aria-hidden="true" focusable="false">
      <defs>
        <clipPath id={clip}>
          <circle cx="60" cy="70" r="54" />
        </clipPath>
      </defs>
      <rect width="120" height="150" fill="#241713" />
      <g clipPath={`url(#${clip})`}>
        <rect width="120" height="150" fill="#3b2120" />
        <rect y="100" width="120" height="50" fill="#6a3a26" />
        <circle cx="92" cy="34" r="9" fill={MOON} />
        <path d="M0 96L22 62L40 80L62 46L84 78L104 58L120 76V112H0Z" fill="#3a82a3" />
        <path d="M0 108L30 82L52 100L82 76L120 104V124H0Z" fill={JADE} />
        <path
          d="M0 96L22 62L40 80L62 46L84 78L104 58L120 76"
          fill="none"
          stroke={GILT}
          strokeWidth="1"
          opacity="0.7"
        />
        <g transform="translate(58 122) scale(0.9)">
          <Scholar look={look} tier={tier} />
        </g>
      </g>
      <circle cx="60" cy="70" r="54" fill="none" stroke={GILT} strokeWidth="2.4" />
      <circle cx="60" cy="70" r="57" fill="none" stroke={CIN} strokeWidth="1.2" />
      <path d="M44 143h32" stroke={GILT_LIGHT} strokeWidth="1.2" opacity="0.6" />
    </svg>
  )
}
