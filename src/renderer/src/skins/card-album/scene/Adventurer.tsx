// The adventurer card art: a knight drawn with fine 1 px linework over soft light and shade (no flat 2 px outline). One
// figure group (feet at the origin, head centre at y -102, face radius 17), a figure svg, a bust and a hero card print. The
// cosmetic look (scene/Head.tsx) recolours skin and hair and picks the face, hair cut, crown and charm; the outfit tier
// recolours the armour.
import { outfitOf, type AdventurerLook } from '../model'
import { Head } from './Head'
import { CANDY, CREAM, FELT_DEEP, GOLD, INK, LEMON, WOOD } from './palette'

/** Soft light and shade overlays and the blade metal, shared by every adventurer svg (colour-free, so the ids are stable). */
export function AdventurerDefs(): React.JSX.Element {
  return (
    <defs>
      <linearGradient id="ca-adv-lit" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stopColor="#fff" stopOpacity=".55" />
        <stop offset=".5" stopColor="#fff" stopOpacity="0" />
        <stop offset="1" stopColor="#0A0F18" stopOpacity=".32" />
      </linearGradient>
      <linearGradient id="ca-adv-blade" x1="0" y1="0" x2="1" y2="0">
        <stop offset="0" stopColor="#F4F6F8" />
        <stop offset=".5" stopColor="#BAC3CE" />
        <stop offset="1" stopColor="#7E8997" />
      </linearGradient>
      <radialGradient id="ca-adv-cheek" cx=".5" cy=".5" r=".5">
        <stop offset="0" stopColor="#E0674F" stopOpacity=".45" />
        <stop offset="1" stopColor="#E0674F" stopOpacity="0" />
      </radialGradient>
    </defs>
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
  const metal = tier >= 3
  return (
    <g data-adventurer="" data-tier={tier}>
      <ellipse cx="0" cy="3" rx="31" ry="5" fill="#0A0F18" opacity=".4" />
      {o.cape ? (
        <g>
          <path
            d="M-15 -82C-30 -60-30-30-28-8L-4-4 6-4 28-8C30-30 30-60 15-82z"
            fill={o.cape}
            stroke={INK}
            strokeWidth="1"
            strokeLinejoin="round"
          />
          <path
            d="M-8 -78L-12 -8M2 -78V-6M12 -78L16 -8"
            stroke="#0A0F18"
            strokeWidth=".8"
            opacity=".3"
            fill="none"
          />
        </g>
      ) : null}
      <g data-legs="">
        <path d="M-12 -32h9v28h-10z" fill="#4A3524" stroke={INK} strokeWidth="1" />
        <path d="M3 -32h9v28h-9z" fill="#4A3524" stroke={INK} strokeWidth="1" />
        <path d="M-12 -32h9v7h-9zM3 -32h9v7h-9z" fill={o.armorShade} />
        <path
          d="M-14 -6h12l1 6h-15zM2 -6h12l2 6H1z"
          fill={WOOD}
          stroke={INK}
          strokeWidth="1"
          strokeLinejoin="round"
        />
        <path d="M-14 -1h15M1 -1h16" stroke="#0A0F18" strokeWidth="1.4" opacity=".5" />
      </g>
      <path
        d="M-16 -82q15-5 32 0l2 10q1 14-3 30h-30q-4-16-3-30z"
        fill={o.armor}
        stroke={INK}
        strokeWidth="1.1"
        strokeLinejoin="round"
      />
      <path d="M-16 -82q15-5 32 0l2 10q1 14-3 30h-30q-4-16-3-30z" fill="url(#ca-adv-lit)" />
      <path
        d="M0 -80v36M-8 -76q8 6 16 0M-9 -64q9 5 18 0"
        stroke={INK}
        strokeWidth=".8"
        opacity=".5"
        fill="none"
      />
      <path d="M-15 -60h30v8h-30z" fill={o.armorShade} opacity=".55" />
      <rect x="-16" y="-47" width="32" height="6" fill={o.belt} stroke={INK} strokeWidth=".9" />
      <rect
        x="-3.5"
        y="-48"
        width="7"
        height="8"
        rx="1"
        fill={GOLD}
        stroke={INK}
        strokeWidth=".9"
      />
      <circle cx="-10" cy="-69" r="1" fill={INK} opacity=".5" />
      <circle cx="10" cy="-69" r="1" fill={INK} opacity=".5" />
      <ellipse cx="-17" cy="-80" rx="8" ry="5.4" fill={o.armorShade} stroke={INK} strokeWidth="1" />
      <ellipse cx="17" cy="-80" rx="8" ry="5.4" fill={o.armorShade} stroke={INK} strokeWidth="1" />
      {metal ? (
        <path d="M-22 -80h10M12 -80h10" stroke="#fff" strokeWidth=".9" opacity=".5" />
      ) : null}
      <path d="M-8 -84q8 5 16 0l-2-4h-12z" fill={o.armorShade} stroke={INK} strokeWidth=".9" />
      {gear ? (
        <g>
          <path
            d="M16 -76q8 12 6 28"
            stroke={o.armorShade}
            strokeWidth="6"
            strokeLinecap="round"
            fill="none"
          />
          <path
            d="M16 -76q8 12 6 28"
            stroke={INK}
            strokeWidth=".8"
            strokeLinecap="round"
            fill="none"
            opacity=".6"
          />
          <g transform="rotate(14 20 -48)">
            <path
              d="M18.3 -50h3.4l1 -34 -2.7 -8 -2.7 8z"
              fill="url(#ca-adv-blade)"
              stroke={INK}
              strokeWidth=".8"
              strokeLinejoin="round"
            />
            <path d="M20 -90v38" stroke="#fff" strokeWidth=".6" opacity=".7" />
            <rect
              x="14.5"
              y="-51"
              width="11"
              height="3"
              rx="1.2"
              fill={GOLD}
              stroke={INK}
              strokeWidth=".8"
            />
            <rect
              x="18.7"
              y="-48"
              width="2.6"
              height="8"
              rx="1"
              fill={WOOD}
              stroke={INK}
              strokeWidth=".7"
            />
            <circle cx="20" cy="-39" r="2" fill={GOLD} stroke={INK} strokeWidth=".7" />
          </g>
          <circle cx="22" cy="-47" r="3.2" fill={look.skin} stroke={INK} strokeWidth=".8" />
          <g transform="translate(-32 -52)">
            <path
              d="M-17 -16h34v18c0 11-8 18-17 21c-9-3-17-10-17-21z"
              fill={o.shield}
              stroke={INK}
              strokeWidth="1.2"
              strokeLinejoin="round"
            />
            <path d="M-17 -16h34v18c0 11-8 18-17 21c-9-3-17-10-17-21z" fill="url(#ca-adv-lit)" />
            <path
              d="M-13 -12h26v14c0 8-6 14-13 17c-7-3-13-9-13-17z"
              fill="none"
              stroke={LEMON}
              strokeWidth="1.2"
            />
            <path d="M0 -12v29M-13 1h26" stroke={LEMON} strokeWidth="2.4" strokeLinecap="round" />
            <circle cx="0" cy="1" r="4" fill={GOLD} stroke={INK} strokeWidth=".9" />
            <circle cx="-14" cy="-13" r="1" fill={LEMON} />
            <circle cx="14" cy="-13" r="1" fill={LEMON} />
          </g>
          <path
            d="M-18 -66q-8 4-10 12"
            stroke={o.armorShade}
            strokeWidth="6"
            strokeLinecap="round"
            fill="none"
          />
        </g>
      ) : (
        <g>
          <path
            d="M-18 -76q-4 14 -2 30M18 -76q4 14 2 30"
            stroke={o.armorShade}
            strokeWidth="6"
            strokeLinecap="round"
            fill="none"
          />
        </g>
      )}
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
      <AdventurerDefs />
      <Adventurer look={look} tier={tier} />
    </svg>
  )
}

/** The bust card (HUD, token): a candy field, a pale moon, shoulders and the head. */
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
      <AdventurerDefs />
      <rect width="64" height="64" fill={CANDY[candy % 5]} />
      <path d="M0 64V30q20-14 64-6v40z" fill="#fff" opacity=".12" />
      <circle cx="52" cy="10" r="12" fill={CREAM} opacity=".5" />
      <circle cx="52" cy="10" r="12" fill="none" stroke={CREAM} strokeWidth=".8" opacity=".6" />
      <path d="M6 64c0-14 10-20 26-20s26 6 26 20z" fill={o.armor} stroke={INK} strokeWidth=".8" />
      <path d="M6 64c0-14 10-20 26-20s26 6 26 20z" fill="url(#ca-adv-lit)" />
      <path
        d="M20 47q12 8 24 0"
        stroke={o.armorShade}
        strokeWidth="3"
        fill="none"
        strokeLinecap="round"
      />
      <g transform="translate(32 30) scale(.8)">
        <Head look={look} tier={tier} />
      </g>
    </svg>
  )
}

/** The hero card print (character sheet): a dusk sky, a pale moon, two hill rows and the full figure. */
/** The print's scenery alone (no figure): what a reviewed raster in the `card-album.portrait` slot may replace. */
export function AdventurerPrintBackdrop({ candy }: { candy: number }): React.JSX.Element {
  return (
    <svg className="ca-print" viewBox="0 0 120 150" aria-hidden="true" focusable="false">
      <rect width="120" height="150" fill={CANDY[candy % 5]} />
      <path d="M0 0h120v70Q60 30 0 76z" fill="#fff" opacity=".1" />
      <circle cx="94" cy="30" r="16" fill={CREAM} opacity=".6" />
      <path d="M0 100l22-26 16 18 20-30 24 34 18-14 20 22v46H0z" fill="#1F2733" opacity=".35" />
      <path d="M0 112Q30 90 62 106T120 100V150H0z" fill="#3D8D8A" />
      <path d="M0 126Q40 110 80 124T120 120V150H0z" fill="#2B6B69" />
      <rect y="138" width="120" height="12" fill={FELT_DEEP} />
    </svg>
  )
}

/** The print's figure alone, always vector: the cosmetic look (face, hair, crown) and the outfit tier are never art. */
export function AdventurerPrintFigure({
  look,
  tier
}: {
  look: AdventurerLook
  tier: number
}): React.JSX.Element {
  return (
    <svg
      className="ca-print ca-print-figure"
      viewBox="0 0 120 150"
      aria-hidden="true"
      focusable="false"
    >
      <AdventurerDefs />
      <g transform="translate(68 138) scale(.8)">
        <Adventurer look={look} tier={tier} />
      </g>
    </svg>
  )
}

/** The whole print (backdrop, then the figure) for a slot-less use. */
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
    <div className="ca-print-stack">
      <AdventurerPrintBackdrop candy={candy} />
      <AdventurerPrintFigure look={look} tier={tier} />
    </div>
  )
}
