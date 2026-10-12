// Props of the camp inset: the red tent with its stitched patch, pennant and guy ropes, and the
// barrel, bedroll, d20 and lantern on the meadow. Static linework in the camp's own coordinates (700 x 360).
import { hatch } from '../../_kit/ink'
import { BRASS, BRASS_LT, INK, LEATHER_DK } from './palette'

export function Tent(): React.JSX.Element {
  const lit = 'M470 190L392 318H474z'
  const shade = 'M470 190L548 318H474z'
  return (
    <g>
      <ellipse cx="474" cy="320" rx="94" ry="7" fill="#1b2a1c" opacity=".38" />
      <path d={lit} fill="#9A3532" stroke={INK} strokeWidth="1.6" strokeLinejoin="round" />
      <path d={shade} fill="#6E2227" stroke={INK} strokeWidth="1.6" strokeLinejoin="round" />
      <clipPath id="tt-tent-r">
        <path d={shade} />
      </clipPath>
      <clipPath id="tt-tent-l">
        <path d={lit} />
      </clipPath>
      <path
        clipPath="url(#tt-tent-r)"
        d={hatch(
          { x: 470, y: 190, w: 80, h: 130 },
          { angle: 62, gap: 3.4, breakup: 0.35, jitter: 0.5, seed: 14 }
        )}
        stroke="#3C1216"
        strokeWidth="0.6"
        opacity=".6"
        fill="none"
      />
      <path
        clipPath="url(#tt-tent-l)"
        d={hatch(
          { x: 392, y: 190, w: 82, h: 130 },
          { angle: -58, gap: 9, breakup: 0.5, jitter: 1, seed: 15 }
        )}
        stroke="#C9575A"
        strokeWidth="0.6"
        opacity=".5"
        fill="none"
      />
      {/* trim, seam stitching and the cream hem */}
      <path d="M470 190L474 318" stroke={INK} strokeWidth="1" />
      <path
        d="M404 304L474 296 542 304"
        fill="none"
        stroke="#EFE3C8"
        strokeWidth="2.4"
        strokeDasharray="7 4"
        opacity=".85"
      />
      <path
        d="M470 190L428 262M470 190L512 262"
        stroke="#EFE3C8"
        strokeWidth="0.8"
        strokeDasharray="2 2.4"
        opacity=".6"
        fill="none"
      />
      {/* door: dark opening, tied-back flaps, lacing */}
      <path d="M474 318L448 318 474 236 500 318z" fill="#1b0f12" stroke={INK} strokeWidth="1.2" />
      <path d="M474 236L444 318M474 236L504 318" stroke="#C9575A" strokeWidth="1.4" fill="none" />
      <path d="M456 308h14M458 296h10M461 284h6" stroke={BRASS_LT} strokeWidth="1" opacity=".7" />
      <path d="M452 296q-6 6-4 22M496 296q6 6 4 22" stroke={INK} strokeWidth="0.8" fill="none" />
      {/* a patch */}
      <path d="M418 272h20v16h-20z" fill="#C9A867" stroke={INK} strokeWidth="0.8" />
      <path
        d="M420.5 274.5h15v11h-15z"
        fill="none"
        stroke={INK}
        strokeWidth="0.5"
        strokeDasharray="1.6 1.4"
      />
      {/* pole, pennant, guy ropes and pegs */}
      <path d="M470 190V160" stroke={INK} strokeWidth="2.2" strokeLinecap="round" />
      <path
        d="M470 160l30 5-8 6 8 7-30 4z"
        fill={BRASS}
        stroke={INK}
        strokeWidth="1.2"
        strokeLinejoin="round"
      />
      <path d="M470 170l24 1.4M470 176l22 .4" stroke={INK} strokeWidth="0.5" opacity=".6" />
      <path
        d="M470 192L372 322M470 192L568 322"
        stroke={INK}
        strokeWidth="0.7"
        strokeDasharray="1 0"
        opacity=".6"
        fill="none"
      />
      <path
        d="M368 324l5-5M564 324l5-5"
        stroke={LEATHER_DK}
        strokeWidth="2"
        strokeLinecap="round"
      />
    </g>
  )
}

export function Props(): React.JSX.Element {
  return (
    <g>
      {/* barrel */}
      <g transform="translate(386 294)">
        <path
          d="M0 4q-6 10 0 26h20q6-16 0-26q-10-4-20 0z"
          fill="#8A5A34"
          stroke={INK}
          strokeWidth="1.2"
        />
        <path
          d="M-1 12q11 4 22 0M-1 22q11 4 22 0"
          fill="none"
          stroke={LEATHER_DK}
          strokeWidth="1.6"
        />
        <path d="M5 6v22M10 5v24M15 6v22" stroke={INK} strokeWidth="0.4" opacity=".5" />
        <ellipse cx="10" cy="4.5" rx="10" ry="3" fill="#B5845A" stroke={INK} strokeWidth="0.9" />
      </g>
      {/* bedroll */}
      <g transform="translate(548 308)">
        <path
          d="M0 8q0-8 10-8h36q10 0 10 8t-10 8H10Q0 16 0 8z"
          fill="#45684F"
          stroke={INK}
          strokeWidth="1.2"
        />
        <path d="M8 1v14M16 1v14" stroke="#EFE3C8" strokeWidth="1.4" opacity=".8" />
        <ellipse cx="50" cy="8" rx="5" ry="8" fill="#E9DDC3" stroke={INK} strokeWidth="1" />
        <path d="M50 3q-3 5 0 10" stroke={INK} strokeWidth=".6" fill="none" />
      </g>
      {/* d20 on the ground */}
      <g transform="translate(244 326)">
        <path
          d="M0-10l9 5v10L0 10-9 5v-10z"
          fill="#783B41"
          stroke={INK}
          strokeWidth="1"
          strokeLinejoin="round"
        />
        <path
          d="M0-10L-4 3h8zM-9-5L-4 3M9-5L4 3M-9 5L-4 3M9 5L4 3M-4 3L0 10M4 3L0 10"
          fill="none"
          stroke={BRASS_LT}
          strokeWidth="0.6"
        />
      </g>
      {/* lantern on a stake */}
      <g transform="translate(580 262)">
        <path d="M0 0V58" stroke={LEATHER_DK} strokeWidth="2.4" strokeLinecap="round" />
        <path d="M0 6h12" stroke={LEATHER_DK} strokeWidth="1.4" />
        <path d="M12 6v3" stroke={INK} strokeWidth="0.8" />
        <path d="M8 9h8l1.4 11H6.6z" fill="#F5B83D" stroke={INK} strokeWidth="1" />
        <path d="M7 9h10M12 9v11" stroke={INK} strokeWidth="0.6" />
        <path d="M7 7l5-4 5 4z" fill={LEATHER_DK} stroke={INK} strokeWidth="0.8" />
      </g>
    </g>
  )
}
