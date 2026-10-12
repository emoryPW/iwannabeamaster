// The two framed traveller prints: the bust (HUD, tokens) and the character sheet.
import type { TravellerLook } from '../model'
import { crest, pine, ridge, slope } from './paint'
import { Traveller } from './Traveller'
import {
  CEDAR,
  CEDAR_DEEP,
  CEDAR_PALE,
  INK,
  INK2,
  MATSU,
  MATSU_DEEP,
  OCHRE,
  PRUS,
  WASHI3
} from './palette'

const BUST_WAVES = crest(0.46, 3)
const PRINT_WAVES = [crest(0.9, 4), crest(0.7, 5)]
const PRINT_RIDGE = ridge({
  x0: -4,
  x1: 124,
  base: 92,
  amp: 10,
  bottom: 104,
  seed: 41,
  bumps: [{ x: 70, h: 34, w: 24 }],
  step: 14
})
const PRINT_NEAR = ridge({ x0: -4, x1: 124, base: 104, amp: 6, bottom: 116, seed: 43, step: 12 })
const PRINT_HATCH = slope({ x: 0, y: 70, w: 120, h: 34 }, 6, 70, 4)
const PRINT_PINE = pine(46, 16, 2, 2)

/** The framed bust print: a misty bay, a far ridge, claw-edged waves, the traveller from the shoulders up. */
export function TravellerBust({
  look,
  tier
}: {
  look: TravellerLook
  tier: number
}): React.JSX.Element {
  return (
    <svg className="uk-bust" viewBox="0 0 60 60" aria-hidden="true" focusable="false">
      <rect width="60" height="60" fill="#D9D5C8" />
      <rect width="60" height="22" fill="#C3CED2" />
      <circle cx="47" cy="14" r="6" fill="#EBC8A2" />
      <path
        d="M0 36L12 24L20 30L32 20L44 31L60 25V40H0Z"
        fill="#8EA2B4"
        stroke={INK2}
        strokeWidth=".7"
        strokeLinejoin="round"
      />
      <path d="M0 40Q14 33 28 38T60 36V48H0Z" fill={MATSU} stroke={INK} strokeWidth=".8" />
      <path d="M0 46H60V60H0Z" fill={PRUS} />
      <path
        d="M3 50h9M20 52h12M38 50h10M8 56h12M30 57h14M50 55h8"
        stroke="#9DB3C4"
        strokeWidth=".8"
        strokeLinecap="round"
      />
      <g transform="translate(8 56)">
        <path
          d={BUST_WAVES.body}
          fill="#FCF6EA"
          fillOpacity=".8"
          stroke="#1D355C"
          strokeWidth=".6"
        />
        <path d={BUST_WAVES.claws} fill="none" stroke="#1D355C" strokeWidth=".5" />
      </g>
      <g transform="translate(30 81.4) scale(1.17)">
        <Traveller look={look} tier={tier} staff={false} />
      </g>
    </svg>
  )
}

/** The character sheet print: sky bands, a snow-capped ridge, a pine, claw waves and the traveller full length. */
export function TravellerPrint({
  look,
  tier
}: {
  look: TravellerLook
  tier: number
}): React.JSX.Element {
  return (
    <svg className="uk-print" viewBox="0 0 120 150" aria-hidden="true" focusable="false">
      <rect width="120" height="150" fill="#E8DECD" />
      <rect width="120" height="30" fill="#C3CED2" />
      <rect y="30" width="120" height="22" fill="#E3DACB" />
      <circle cx="96" cy="30" r="11" fill="#EBC8A2" />
      <path
        d="M10 44q25-3 60 0M60 58q25-3 54 0"
        stroke={OCHRE}
        strokeWidth=".6"
        fill="none"
        opacity=".6"
      />
      <path d={PRINT_RIDGE.fill} fill="#8EA2B4" />
      <path d={PRINT_HATCH} stroke={PRUS} strokeWidth=".45" opacity=".35" fill="none" />
      <path
        d="M58 62L63 76L68 70L72 80L77 68L82 78L86 64Q72 56 58 62Z"
        fill={WASHI3}
        opacity=".9"
      />
      <path d={PRINT_RIDGE.top} stroke={INK2} strokeWidth=".9" fill="none" />
      <path d={PRINT_NEAR.fill} fill={MATSU} />
      <path d={PRINT_NEAR.top} stroke={INK} strokeWidth=".9" fill="none" />
      <g transform="translate(20 116)">
        <path
          d={PRINT_PINE.trunk}
          stroke={INK}
          strokeWidth="3.4"
          fill="none"
          strokeLinecap="round"
        />
        <path
          d={PRINT_PINE.trunk}
          stroke={CEDAR}
          strokeWidth="1.8"
          fill="none"
          strokeLinecap="round"
        />
        {PRINT_PINE.pads.map((d, i) => (
          <path
            key={i}
            d={d}
            fill={i % 2 ? MATSU : MATSU_DEEP}
            stroke={INK}
            strokeWidth=".8"
            strokeLinejoin="round"
          />
        ))}
        <path d={PRINT_PINE.needles} stroke={INK} strokeWidth=".5" fill="none" />
      </g>
      <path d="M0 112Q30 104 60 112T120 112V150H0Z" fill={PRUS} />
      <path
        d="M8 120h18M44 124h22M80 121h20M16 132h24M62 135h26M96 130h16"
        stroke="#9DB3C4"
        strokeWidth=".9"
        strokeLinecap="round"
      />
      {PRINT_WAVES.map((w, i) => (
        <g key={i} transform={`translate(${i ? 74 : 6} ${i ? 146 : 142})`}>
          <path
            d={w.body}
            fill="#FCF6EA"
            fillOpacity=".82"
            stroke="#1D355C"
            strokeWidth=".7"
            strokeLinejoin="round"
          />
          <path d={w.claws} fill="none" stroke="#1D355C" strokeWidth=".55" strokeLinecap="round" />
        </g>
      ))}
      <path
        d="M32 134H88L96 144H24Z"
        fill={CEDAR_PALE}
        stroke={INK}
        strokeWidth="1"
        strokeLinejoin="round"
      />
      <path d="M30 139H92M44 134V144M62 134V144M78 134V144" stroke={CEDAR_DEEP} strokeWidth=".5" />
      <g transform="translate(60 134) scale(1.22)">
        <Traveller look={look} tier={tier} />
      </g>
    </svg>
  )
}
