// The adventurer: one figure group (feet on y 17, cap apex at y -60), a figure svg, a bust and a character sheet print.
// The cosmetic look recolours skin and hair and picks the face, hair cut, cap and accessory; the tier picks the outfit.
import { outfitOf, type AdventurerLook } from '../model'
import { Accessory, Charm, Eyes, Hair } from './Features'
import {
  BRASS,
  BRASS_LT,
  INK,
  INK2,
  LEATHER,
  LEATHER_DK,
  OXBLOOD,
  PARCH,
  PARCH_LT,
  WAX
} from './palette'

export interface AdventurerProps {
  look: AdventurerLook
  tier: number
  /** The sword and shield beside the figure. */
  gear?: boolean
}

/** The figure in figure coordinates: feet on y 17, cap apex at y -60, x from -33 to 27 with the gear. Line weights
 *  step down: 2 for the silhouette, 1.1 for the parts, 0.6 for stitching and folds. */
export function Adventurer({ look, tier, gear = true }: AdventurerProps): React.JSX.Element {
  const o = outfitOf(tier)
  const fold = {
    stroke: INK,
    strokeWidth: 0.6,
    strokeLinecap: 'round',
    fill: 'none',
    opacity: 0.32
  } as const
  return (
    <g data-adventurer="" data-tier={tier}>
      <ellipse cx="0" cy="17" rx="21" ry="3.2" fill="#000" opacity=".28" />
      {tier >= 2 ? (
        <g>
          <path
            d="M-13 -32Q-24 -8 -21 12L-6 6L6 6L21 12Q24 -8 13 -32Z"
            fill={OXBLOOD}
            stroke={INK}
            strokeWidth="1.6"
            strokeLinejoin="round"
          />
          <path d="M-17 -10L-18 8M-11 -12L-11 6M11 -12L11 6M17 -10L18 8" {...fold} />
        </g>
      ) : null}
      {/* trousers and boots */}
      <path
        d="M-12 -2H-1V13H-11zM1 -2H12V13H4z"
        fill={LEATHER_DK}
        stroke={INK}
        strokeWidth="1.4"
        strokeLinejoin="round"
      />
      <path d="M-6 0V12M7 0V12" {...fold} />
      <path
        d="M-14 12H-1.4V17H-16.4Q-16 13.6 -14 12zM1.4 12H14V17H3.4Q1.4 17 1.4 12z"
        fill={LEATHER}
        stroke={INK}
        strokeWidth="1.6"
        strokeLinejoin="round"
      />
      <path d="M-14 14.6H-3M3 14.6H12" stroke={BRASS} strokeWidth="0.9" />
      <path d="M-16 17.4H-2M2 17.4H15" stroke={INK} strokeWidth="1.8" strokeLinecap="round" />
      {gear ? (
        <g>
          <path d="M24 -46V10" stroke="#EDE6D4" strokeWidth="3.6" strokeLinecap="round" />
          <path d="M24 -46V10" stroke={INK} strokeWidth="1.1" strokeLinecap="round" />
          <path d="M22.6 -44V6" stroke="#fff" strokeWidth="0.7" opacity=".7" />
          <path
            d="M24 -48l-2 3.6h4z"
            fill="#EDE6D4"
            stroke={INK}
            strokeWidth="0.9"
            strokeLinejoin="round"
          />
          <path d="M18.4 -4h11.2" stroke={INK} strokeWidth="4.6" strokeLinecap="round" />
          <path d="M18.4 -4h11.2" stroke={BRASS} strokeWidth="3" strokeLinecap="round" />
          <path d="M24 -2V9" stroke={LEATHER_DK} strokeWidth="3.2" strokeLinecap="round" />
          <circle cx="24" cy="11" r="1.9" fill={BRASS_LT} stroke={INK} strokeWidth="0.9" />
        </g>
      ) : null}
      {/* tunic with folds, a laced collar, the belt, buckle and pouch */}
      <path
        d="M-14 -33L-17 2H17L14 -33Q0 -37 -14 -33Z"
        fill={o.tunic}
        stroke={INK}
        strokeWidth="1.8"
        strokeLinejoin="round"
      />
      <path d="M-11 -29L-13 -2M-6 -26L-8 -4M9 -27L12 -3M13 -21L15 0" {...fold} />
      <path d="M14 -33L17 2H11L10 -30z" fill="#000" opacity=".16" />
      <path d="M-14 2h31" stroke={INK} strokeWidth="0.8" />
      <path d="M-14 0h31" stroke={PARCH} strokeWidth="0.6" strokeDasharray="1.6 1.4" opacity=".6" />
      {o.trim ? (
        <path
          d="M-7 -33.4L0 -24L7 -33.4"
          fill="none"
          stroke={PARCH}
          strokeWidth="2.6"
          strokeLinejoin="round"
        />
      ) : (
        <path
          d="M-4 -33L0 -26L4 -33M-2 -31l2 2 2-2"
          fill="none"
          stroke={INK}
          strokeWidth="0.8"
          strokeLinejoin="round"
        />
      )}
      <path
        d="M-16 -13h32v6h-32z"
        fill={o.belt}
        stroke={INK}
        strokeWidth="1.5"
        strokeLinejoin="round"
      />
      <path d="M-14 -10h28" stroke={INK} strokeWidth="0.5" strokeDasharray="1.6 1.2" opacity=".5" />
      <rect
        x="-3.6"
        y="-14.4"
        width="7.2"
        height="8.8"
        rx="1"
        fill={BRASS_LT}
        stroke={INK}
        strokeWidth="1.3"
      />
      <rect
        x="-1.8"
        y="-12.4"
        width="3.6"
        height="4.8"
        fill="none"
        stroke={INK}
        strokeWidth="0.8"
      />
      <path d="M8 -7h7v8H8z" fill={LEATHER} stroke={INK} strokeWidth="1.1" strokeLinejoin="round" />
      <path d="M8 -4.4h7" stroke={INK} strokeWidth="0.6" />
      {tier >= 3 ? (
        <g>
          <path
            d="M-18 -33q4-5 8-3l-2 6z"
            fill={BRASS}
            stroke={INK}
            strokeWidth="1.2"
            strokeLinejoin="round"
          />
          <path
            d="M18 -33q-4-5-8-3l2 6z"
            fill={BRASS}
            stroke={INK}
            strokeWidth="1.2"
            strokeLinejoin="round"
          />
        </g>
      ) : null}
      {/* the sword arm */}
      <path d="M13 -26l9 14" stroke={INK} strokeWidth="7.4" strokeLinecap="round" />
      <path d="M13 -26l9 14" stroke={o.tunic} strokeWidth="5.2" strokeLinecap="round" />
      <circle cx="23" cy="-11" r="3.2" fill={look.skin} stroke={INK} strokeWidth="1.3" />
      <path
        d="M-2 -34.4h4v3.6q-2 1.4-4 0z"
        fill={look.skin}
        stroke={INK}
        strokeWidth="1.2"
        strokeLinejoin="round"
      />
      <Hair look={look} />
      <ellipse
        cx="-9.6"
        cy="-41.6"
        rx="1.8"
        ry="2.6"
        fill={look.skin}
        stroke={INK}
        strokeWidth="1.2"
      />
      <ellipse
        cx="9.6"
        cy="-41.6"
        rx="1.8"
        ry="2.6"
        fill={look.skin}
        stroke={INK}
        strokeWidth="1.2"
      />
      <ellipse cx="0" cy="-42" rx="9.6" ry="10.6" fill={look.skin} stroke={INK} strokeWidth="1.8" />
      <path d="M5 -50q5 5 3 14q-4 3-7 2q5-6 4-16z" fill="#000" opacity=".1" />
      <circle cx="-5.6" cy="-39" r="1.9" fill={WAX} opacity=".22" />
      <circle cx="5.6" cy="-39" r="1.9" fill={WAX} opacity=".22" />
      <Eyes face={look.face} />
      <path
        d="M.4 -42q1.6 2.6 -.4 3.6"
        stroke={INK}
        strokeWidth="0.7"
        strokeLinecap="round"
        fill="none"
        opacity=".5"
      />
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
          <path
            d="M-6 -57q-4 3-4.4 8M-2 -58.4q-3 4-3 9"
            stroke="#fff"
            strokeWidth="0.6"
            opacity=".35"
            fill="none"
          />
          <path d="M-10.8 -49H10.8" stroke={BRASS_LT} strokeWidth="3.4" />
          <path d="M-10.8 -50.8H10.8M-10.8 -47.2H10.8" stroke={INK} strokeWidth="1" />
          <path d="M-8 -49h1.6M-3 -49h1.6M2 -49h1.6M7 -49h1.6" stroke={INK} strokeWidth="0.8" />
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
          <circle cx="-22" cy="-12" r="12.4" fill={o.shield} stroke={INK} strokeWidth="2.2" />
          <path d="M-22 -24.4V0.4M-34.4 -12H-9.6" stroke={INK} strokeWidth="0.7" opacity=".5" />
          <path d="M-22 -12L-9.6 -12A12.4 12.4 0 0 0 -22 -24.4z" fill="#fff" opacity=".14" />
          <circle cx="-22" cy="-12" r="9" fill="none" stroke={BRASS} strokeWidth="1.8" />
          <g fill={BRASS_LT} stroke={INK} strokeWidth="0.5">
            <circle cx="-22" cy="-20" r="0.9" />
            <circle cx="-22" cy="-4" r="0.9" />
            <circle cx="-30" cy="-12" r="0.9" />
            <circle cx="-14" cy="-12" r="0.9" />
          </g>
          <circle cx="-22" cy="-12" r="3.6" fill={BRASS_LT} stroke={INK} strokeWidth="1.2" />
          <path
            d="M-23.4 -13.4q1.4-1 2.4 0"
            stroke="#fff"
            strokeWidth="0.7"
            fill="none"
            opacity=".8"
          />
          <circle cx="-14" cy="-6" r="3" fill={look.skin} stroke={INK} strokeWidth="1.2" />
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
      <rect width="60" height="60" fill="#3F4568" />
      <circle cx="46" cy="14" r="5" fill="#F7E8C4" />
      <path d="M0 40l10-9 8 6 9-12 11 13 8-6 14 8v20H0z" fill="#5C607A" />
      <g fill={PARCH_LT}>
        <circle cx="8" cy="9" r="1" />
        <circle cx="50" cy="7" r="1.2" />
        <circle cx="42" cy="18" r=".9" />
      </g>
      <path d="M0 48Q16 36 32 46T60 42V60H0Z" fill="#365A40" stroke={INK} strokeWidth="0.8" />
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
      <path d="M0 0h120M0 6h120M0 144h120" stroke={BRASS} strokeWidth="0.4" opacity=".4" />
      <path d="M12 150V54Q12 10 60 10T108 54V150Z" fill="#3F4568" stroke={INK} strokeWidth="2" />
      <path
        d="M12 104L30 78l12 14 18-30 20 32 12-14 16 20V150H12Z"
        fill="#5C607A"
        stroke={INK}
        strokeWidth="1"
        strokeLinejoin="round"
      />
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
      <circle cx="87" cy="43" r="8.4" fill="#3F4568" />
      <path
        d="M12 112Q40 98 64 108T108 104V150H12Z"
        fill="#365A40"
        stroke={INK}
        strokeWidth="1.4"
      />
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
