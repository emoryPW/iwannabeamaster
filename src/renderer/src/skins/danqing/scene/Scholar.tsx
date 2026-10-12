// The scholar: one figure group (feet at the origin, head centre at y -77, topknot top at about y -104), a full figure
// svg, the moon-gate bust and the character-sheet print. The cosmetic look recolours skin and hair and picks the face,
// hair cut, crown and accessory; the outfit tier picks the robe, the trim and the crown. Lines are graded: a firm outline,
// thinner fold and hem lines, and the finest hair and fabric texture.
import { useId } from 'react'
import { outfitOf, type ScholarLook } from '../model'
import {
  AZU,
  CIN,
  CIN_GLOW,
  EARTH_DEEP,
  FLAME,
  INK,
  JADE,
  JADE_DEEP,
  OCHRE,
  OCHRE_DEEP,
  OCHRE_PALE,
  PAPER,
  SILK,
  WOOD
} from './palette'

import { Accessory, Crown, Eyes, Hair } from './ScholarParts'

const MOUTH = '#8a3a2a'

export interface ScholarProps {
  look: ScholarLook
  tier: number
  /** The staff with its lantern, in the right hand. */
  staff?: boolean
}

export function Scholar({ look, tier, staff = true }: ScholarProps): React.JSX.Element {
  const o = outfitOf(tier)
  const line = {
    fill: 'none',
    stroke: INK,
    strokeLinecap: 'round',
    strokeLinejoin: 'round'
  } as const
  return (
    <g data-scholar="" data-tier={tier}>
      <ellipse cx="0" cy="2" rx="27" ry="5" fill={INK} opacity="0.22" />
      {/* boots */}
      <path
        d="M-13 -5Q-14 -1 -12 0H-2Q-2 -3 -3 -5ZM3 -5Q2 -3 2 0H12Q14 -1 13 -5Z"
        fill={INK}
        stroke={INK}
        strokeWidth="0.6"
        strokeLinejoin="round"
      />
      {/* under-robe hem and the long outer skirt */}
      <path
        d="M-20 -9Q0 -4 20 -9L21 -6Q0 -1 -21 -6Z"
        fill={o.collar}
        stroke={INK}
        strokeWidth="0.7"
        strokeLinejoin="round"
      />
      <path
        d="M-15 -64Q-17 -40 -22 -9Q-12 -6 -6 -8Q0 -5 6 -8Q12 -6 22 -9Q17 -40 15 -64Z"
        fill={o.robe}
        stroke={INK}
        strokeWidth="1"
        strokeLinejoin="round"
      />
      {/* folds */}
      <g {...line} strokeWidth="0.55" opacity="0.42">
        <path d="M-9 -38Q-11 -24 -15 -10M-3 -37Q-4 -22 -5 -9M5 -37Q6 -22 8 -9M11 -38Q13 -24 17 -11" />
        <path d="M-12 -52Q-8 -46 -3 -50" />
      </g>
      <g {...line} strokeWidth="0.4" opacity="0.28">
        <path d="M-7 -30l-1.2 6M-1 -28l-.4 6M7 -30l1 6M13 -26l1.2 5M-13 -26l-1 6" />
      </g>
      {/* collar: the right lapel crosses over the left, a pale inner band at the neck */}
      <path
        d="M-9.5 -68L2 -50L-1 -46L-12 -64Z"
        fill={o.collar}
        stroke={INK}
        strokeWidth="0.7"
        strokeLinejoin="round"
      />
      <path
        d="M9.5 -68L-3 -48L1.5 -44L12.5 -62Z"
        fill={o.robe}
        stroke={INK}
        strokeWidth="0.8"
        strokeLinejoin="round"
      />
      <path
        d="M-8 -69Q0 -63 8 -69L9.5 -67Q0 -60 -9.5 -67Z"
        fill={PAPER}
        stroke={INK}
        strokeWidth="0.6"
        strokeLinejoin="round"
      />
      {/* sash with a knot and two hanging ends */}
      <path
        d="M-17 -41Q0 -37 17 -41L17.4 -35Q0 -31 -17.4 -35Z"
        fill={o.sash}
        stroke={INK}
        strokeWidth="0.8"
        strokeLinejoin="round"
      />
      <path d="M-17 -38Q0 -34 17 -38" {...line} strokeWidth="0.4" opacity="0.5" />
      <path
        d="M5 -37L2 -24L6 -26L8 -22L9.5 -36Z"
        fill={o.sash}
        stroke={INK}
        strokeWidth="0.6"
        strokeLinejoin="round"
      />
      <circle cx="4.2" cy="-37.4" r="2.6" fill={o.sash} stroke={INK} strokeWidth="0.7" />
      {o.trim ? (
        <g fill="none" stroke={OCHRE} strokeLinecap="round">
          <path d="M-21 -9Q0 -4 21 -9" strokeWidth="1.4" />
          <path d="M-20.4 -12.5Q0 -7.5 20.4 -12.5" strokeWidth="0.5" />
          <path d="M-12 -64L2 -48M12.4 -62L-1 -45" strokeWidth="0.9" />
          <path d="M-6 -30a2.6 2.6 0 1 0 5.2 0M1 -30a2.6 2.6 0 1 0 5.2 0" strokeWidth="0.8" />
        </g>
      ) : null}
      {tier >= 3 ? (
        <g>
          <circle cx="-6" cy="-54" r="3.4" fill="none" stroke={OCHRE_PALE} strokeWidth="0.7" />
          <path d="M-6 -57.4V-50.6M-9.4 -54H-2.6" stroke={OCHRE_PALE} strokeWidth="0.6" />
          <path d="M-12 -31V-24" stroke={OCHRE_DEEP} strokeWidth="0.7" />
          <ellipse cx="-12" cy="-22" rx="2.6" ry="3.2" fill={JADE} stroke={INK} strokeWidth="0.5" />
        </g>
      ) : null}
      {/* the left sleeve hangs wide; the right arm lifts the staff */}
      <path
        d="M-14 -65Q-24 -58 -27 -42Q-28 -32 -25 -26L-14 -30Q-15 -44 -12 -56Z"
        fill={o.robe}
        stroke={INK}
        strokeWidth="0.95"
        strokeLinejoin="round"
      />
      <path
        d="M-27 -42Q-28 -32 -25 -26L-14 -30"
        fill="none"
        stroke={o.trim ? OCHRE : o.collar}
        strokeWidth="1.5"
        strokeLinecap="round"
      />
      <path d="M-22 -54Q-23 -42 -21 -33" {...line} strokeWidth="0.45" opacity="0.4" />
      <path
        d="M14 -65Q22 -62 28 -48L25 -42L21 -44L12 -54Z"
        fill={o.robe}
        stroke={INK}
        strokeWidth="0.95"
        strokeLinejoin="round"
      />
      <path
        d="M28 -48L25 -42"
        stroke={o.trim ? OCHRE : o.collar}
        strokeWidth="1.6"
        strokeLinecap="round"
      />
      <circle cx="27" cy="-42.6" r="3.6" fill={look.skin} stroke={INK} strokeWidth="0.6" />
      {staff ? (
        <g>
          <path d="M27 -96V6" stroke={WOOD} strokeWidth="2.6" strokeLinecap="round" />
          <path d="M26.2 -94V4" stroke="#9a7a4e" strokeWidth="0.5" opacity="0.7" />
          <circle cx="27" cy="-82" r="17" fill={CIN_GLOW} opacity="0.16" />
          <path d="M27 -99v4" stroke={OCHRE_DEEP} strokeWidth="1" />
          <path d="M22.4 -91L24 -95H30L31.6 -91Z" fill={OCHRE} stroke={INK} strokeWidth="0.6" />
          <path
            d="M21 -90.5Q17.6 -82 21 -73.5H33Q36.4 -82 33 -90.5Z"
            fill={CIN}
            stroke={INK}
            strokeWidth="0.8"
            strokeLinejoin="round"
          />
          <path
            d="M27 -90.4V-73.6M23.6 -90.2Q21 -82 23.6 -73.8M30.4 -90.2Q33 -82 30.4 -73.8"
            fill="none"
            stroke={OCHRE_PALE}
            strokeWidth="0.5"
            opacity="0.85"
          />
          <ellipse cx="27" cy="-82" rx="3.4" ry="5.6" fill={FLAME} opacity="0.88" />
          <path d="M23 -73.4H31L30 -71.4H24Z" fill={OCHRE} stroke={INK} strokeWidth="0.5" />
          <path
            d="M27 -71.4v4M25.4 -71.4l-1 3M28.6 -71.4l1 3"
            stroke={CIN}
            strokeWidth="0.7"
            strokeLinecap="round"
          />
        </g>
      ) : null}
      {/* neck, ears, head */}
      <path
        d="M-4 -68V-64Q0 -61 4 -64V-68Z"
        fill={look.skin}
        stroke={INK}
        strokeWidth="0.6"
        strokeLinejoin="round"
      />
      <ellipse
        cx="-11.6"
        cy="-76"
        rx="1.8"
        ry="3"
        fill={look.skin}
        stroke={INK}
        strokeWidth="0.5"
      />
      <ellipse cx="11.6" cy="-76" rx="1.8" ry="3" fill={look.skin} stroke={INK} strokeWidth="0.5" />
      <path
        d="M-11 -78Q-11 -89 0 -89Q11 -89 11 -78Q11 -68 5 -65Q0 -63 -5 -65Q-11 -68 -11 -78Z"
        fill={look.skin}
        stroke={INK}
        strokeWidth="0.95"
        strokeLinejoin="round"
      />
      <path
        d="M-9.5 -70Q-5 -64.4 0 -64.4Q5 -64.4 9.5 -70"
        {...line}
        stroke={EARTH_DEEP}
        strokeWidth="0.4"
        opacity="0.3"
      />
      <ellipse cx="-6.6" cy="-71" rx="2.6" ry="1.5" fill={CIN} opacity="0.14" />
      <ellipse cx="6.6" cy="-71" rx="2.6" ry="1.5" fill={CIN} opacity="0.14" />
      <Hair look={look} />
      {look.crown ? <Crown kind={o.crownKind} /> : null}
      <path
        d="M-7.6 -80.2Q-4.6 -81.6 -2 -80.4M2 -80.4Q4.6 -81.6 7.6 -80.2"
        {...line}
        strokeWidth="0.8"
      />
      <Eyes face={look.face} />
      <path d="M0 -75.2Q-1.2 -72.4 0.4 -71.8" {...line} strokeWidth="0.5" opacity="0.55" />
      <path
        d="M-3 -69.4Q0 -67.6 3 -69.4"
        stroke={MOUTH}
        fill="none"
        strokeWidth="0.9"
        strokeLinecap="round"
      />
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

/** The bust in a round moon gate: a pale wash ground, a stone-green hill, the scholar from the shoulders up, a double ring. */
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
        <rect width="56" height="56" fill="#dbe6d6" />
        <circle cx="42" cy="16" r="5" fill={CIN_GLOW} opacity="0.5" />
        <path d="M0 34L10 22L18 30L28 16L38 30L46 24L56 34V56H0Z" fill="#9fc3c4" />
        <path d="M0 42Q14 32 28 40T56 36V56H0Z" fill={JADE} opacity="0.85" />
        <path d="M0 42Q14 32 28 40T56 36" fill="none" stroke={JADE_DEEP} strokeWidth="0.6" />
        <g transform="translate(28 88) scale(0.86)">
          <Scholar look={look} tier={tier} staff={false} />
        </g>
      </g>
      <circle cx="28" cy="28" r="25" fill="none" stroke={INK} strokeWidth="1" />
      <circle cx="28" cy="28" r="26.8" fill="none" stroke={CIN} strokeWidth="1.1" />
    </svg>
  )
}

/** The character sheet print: a paper panel, a moon-gate window on blue-green hills, the scholar full length. */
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
      <rect width="120" height="150" fill={SILK} stroke={OCHRE_DEEP} strokeWidth="0.8" />
      <g clipPath={`url(#${clip})`}>
        <rect width="120" height="150" fill="#e8eedb" />
        <rect y="104" width="120" height="46" fill="#dcc590" />
        <circle cx="92" cy="34" r="8" fill={CIN_GLOW} opacity="0.5" />
        <path d="M0 96L22 62L40 80L62 46L84 78L104 58L120 76V112H0Z" fill="#9fc3c4" />
        <path d="M0 108L30 82L52 100L82 76L120 104V124H0Z" fill="#86b08a" />
        <path
          d="M0 96L22 62L40 80L62 46L84 78L104 58L120 76"
          fill="none"
          stroke={AZU}
          strokeWidth="0.7"
          opacity="0.6"
        />
        <path
          d="M0 108L30 82L52 100L82 76L120 104"
          fill="none"
          stroke={JADE_DEEP}
          strokeWidth="0.7"
          opacity="0.7"
        />
        <g transform="translate(58 122) scale(0.9)">
          <Scholar look={look} tier={tier} />
        </g>
      </g>
      <circle cx="60" cy="70" r="54" fill="none" stroke={INK} strokeWidth="1" />
      <circle cx="60" cy="70" r="56.6" fill="none" stroke={CIN} strokeWidth="1.2" />
      <path d="M44 143h32" stroke={OCHRE} strokeWidth="1" opacity="0.8" />
    </svg>
  )
}
