// The foreground of the station print: headland and pine, teahouse, landing and the moored boat.
import { BIG_PINE, CLAD, DECK, LOG_ENDS, REEDS, ROOF } from './geometry'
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
  SAND,
  SHU,
  WASHI2,
  WASHI3
} from './palette'

export function Foreground({ id }: { id: (name: string) => string }): React.JSX.Element {
  return (
    <>
      {/* left headland with the big pine and the teahouse */}
      <path
        d="M-10 262C40 246 120 250 170 258C210 264 238 272 262 290L262 340L-10 340Z"
        fill={MATSU}
        stroke={INK}
        strokeWidth="1.4"
      />
      <path
        d="M-10 276C60 262 130 270 200 286L262 300L262 340L-10 340Z"
        fill="#7E8A5C"
        opacity=".55"
      />
      <path
        d="M20 270q40-6 90 4M130 266q40-3 80 8"
        stroke={MATSU_DEEP}
        strokeWidth=".7"
        fill="none"
        opacity=".7"
      />

      {/* teahouse: stone footing, timber frame, plaster wall, noren, lattice and a swept tile roof */}
      <g>
        <rect
          x="70"
          y="282"
          width="172"
          height="12"
          fill="#A39C8C"
          stroke={INK}
          strokeWidth="1.2"
        />
        <path
          d="M70 288H242M92 282V288M120 282V288M150 282V288M184 282V288M214 282V288M104 288V294M136 288V294M168 288V294M200 288V294M228 288V294"
          stroke={INK2}
          strokeWidth=".6"
        />
        <rect x="76" y="246" width="158" height="36" fill={WASHI3} stroke={INK} strokeWidth="1.3" />
        <path d={CLAD} stroke={INK2} strokeWidth=".5" opacity=".35" />
        <rect x="76" y="246" width="158" height="4" fill={CEDAR_DEEP} />
        <rect x="76" y="262" width="158" height="2.4" fill={CEDAR_DEEP} />
        {[76, 118, 160, 200, 232].map((x) => (
          <rect key={x} x={x} y="246" width="3" height="36" fill={CEDAR_DEEP} />
        ))}
        <path d="M118 250V282M160 250V282" stroke={INK} strokeWidth=".5" opacity=".6" />
        <path d="M168 252h36v28h-36z" fill="#EBD7A6" stroke={INK} strokeWidth="1.1" />
        <path
          d="M177 252v28M186 252v28M195 252v28M168 262h36M168 271h36"
          stroke={CEDAR_DEEP}
          strokeWidth=".8"
        />
        <path d="M206 252h24v28h-24z" fill="#E6D2A0" stroke={INK} strokeWidth="1.1" />
        <path
          d="M212 252v28M218 252v28M224 252v28M206 266h24"
          stroke={CEDAR_DEEP}
          strokeWidth=".7"
        />
        <path d="M84 254h44" stroke={CEDAR_DEEP} strokeWidth="2" />
        <path
          d="M86 255h18l1 22l-6 2l-6-2l-6 2l-1-24zM108 255h17l-1 23l-6 1l-5-2l-5 2z"
          fill={PRUS}
          stroke={INK}
          strokeWidth=".9"
          strokeLinejoin="round"
        />
        <path d="M95 255v21M117 255v21" stroke={INK} strokeWidth=".6" opacity=".7" />
        <circle cx="98" cy="266" r="4.6" fill={WASHI3} stroke={INK} strokeWidth=".6" />
        <circle cx="98" cy="266" r="2.1" fill={SHU} />
        <circle cx="116" cy="266" r="4.6" fill={WASHI3} stroke={INK} strokeWidth=".6" />
        <circle cx="116" cy="266" r="2.1" fill={SHU} />
        <path d="M140 262h14v20h-14z" fill={CEDAR_DEEP} />
        <path
          d={ROOF.shape}
          fill={`url(#${id('roof')})`}
          stroke={INK}
          strokeWidth="1.5"
          strokeLinejoin="round"
        />
        <path d={ROOF.courses} stroke="#A9B4BE" strokeWidth=".45" fill="none" opacity=".55" />
        <path d={ROOF.ridgeLine} stroke={WASHI3} strokeWidth="2.2" strokeLinecap="round" />
        <path d={ROOF.eave} stroke={WASHI3} strokeWidth="1.6" strokeLinecap="round" />
        <path d="M148 198l3-6l3 6zM178 198l3-6l3 6z" fill={OCHRE} stroke={INK} strokeWidth=".8" />
        <path d="M80 252H232" stroke={INK} strokeWidth="5" opacity=".14" />
        <path
          d="M234 246H266M236 262L252 247"
          stroke={CEDAR_DEEP}
          strokeWidth="3"
          strokeLinecap="round"
          fill="none"
        />
        <path d="M266 246v3" stroke={INK} strokeWidth="1.2" />
      </g>
      <path
        d="M-10 290C60 288 140 290 230 296L262 300L262 340L-10 340Z"
        fill="#CDB687"
        stroke={INK}
        strokeWidth="1.2"
      />
      <path
        d="M-10 312C80 304 160 308 262 318"
        stroke={CEDAR_PALE}
        strokeWidth=".8"
        fill="none"
        opacity=".7"
      />
      {[
        [198, 304],
        [214, 310],
        [229, 307]
      ].map(([x, y], i) => (
        <ellipse
          key={i}
          cx={x}
          cy={y}
          rx="8"
          ry="3.4"
          fill={WASHI2}
          stroke={INK2}
          strokeWidth=".8"
        />
      ))}
      <path d={REEDS} stroke={MATSU_DEEP} strokeWidth="1" fill="none" strokeLinecap="round" />

      {/* the big pine on the headland */}
      <g transform="translate(36 296)">
        <path d={BIG_PINE.trunk} fill="none" stroke={INK} strokeWidth="6" strokeLinecap="round" />
        <path
          d={BIG_PINE.trunk}
          fill="none"
          stroke={CEDAR}
          strokeWidth="3.6"
          strokeLinecap="round"
        />
        <path d={BIG_PINE.bark} stroke={CEDAR_DEEP} strokeWidth=".9" fill="none" />
        {BIG_PINE.pads.map((d, i) => (
          <path
            key={i}
            d={d}
            fill={i % 2 ? MATSU : MATSU_DEEP}
            stroke={INK}
            strokeWidth="1"
            strokeLinejoin="round"
          />
        ))}
        <path
          d={BIG_PINE.needles}
          stroke={INK}
          strokeWidth=".6"
          fill="none"
          strokeLinecap="round"
        />
      </g>

      {/* the landing: stacked timber, barrels, deck planks, piles and ropes */}
      <g>
        {LOG_ENDS.map(([x, y], i) => (
          <g key={i}>
            <ellipse
              cx={x}
              cy={y}
              rx="5.4"
              ry="4.4"
              fill={CEDAR_PALE}
              stroke={INK}
              strokeWidth=".9"
            />
            <ellipse cx={x} cy={y} rx="3.2" ry="2.6" fill="none" stroke={CEDAR} strokeWidth=".5" />
            <circle cx={x} cy={y} r=".9" fill={CEDAR_DEEP} />
          </g>
        ))}
        <g transform="translate(244 282)">
          <path
            d="M0 2Q-1 8 0 14H16Q17 8 16 2Q8 0 0 2Z"
            fill={CEDAR}
            stroke={INK}
            strokeWidth="1"
          />
          <path d="M0 6Q8 8 16 6M0 11Q8 13 16 11" stroke={INK} strokeWidth=".8" fill="none" />
          <ellipse cx="8" cy="2" rx="8" ry="2" fill={CEDAR_PALE} stroke={INK} strokeWidth=".9" />
        </g>
      </g>
      <path
        d="M232 288H542L548 322H226Z"
        fill={`url(#${id('deck')})`}
        stroke={INK}
        strokeWidth="1.3"
        strokeLinejoin="round"
      />
      <path d={DECK.boards} stroke={CEDAR_DEEP} strokeWidth=".7" opacity=".6" fill="none" />
      <path d={DECK.joints} stroke={CEDAR_DEEP} strokeWidth=".6" opacity=".55" fill="none" />
      <path d={DECK.grain} stroke={CEDAR} strokeWidth=".5" opacity=".5" fill="none" />
      <path d="M226 322H548V330H226Z" fill={CEDAR} stroke={INK} strokeWidth="1.2" />
      <path d="M232 326H540" stroke={CEDAR_DEEP} strokeWidth=".6" />
      {[250, 312, 374, 436, 498].map((x) => (
        <g key={x}>
          <rect
            x={x - 3.5}
            y="322"
            width="7"
            height="18"
            fill={CEDAR_DEEP}
            stroke={INK}
            strokeWidth=".9"
          />
          <rect
            x={x - 5}
            y="320"
            width="10"
            height="3.4"
            fill={CEDAR}
            stroke={INK}
            strokeWidth=".8"
          />
        </g>
      ))}
      <path
        d="M250 324Q281 337 312 324M312 324Q343 337 374 324M436 324Q467 337 498 324"
        stroke={SAND}
        strokeWidth="1.5"
        fill="none"
      />
      <path
        d="M250 324Q281 337 312 324M312 324Q343 337 374 324M436 324Q467 337 498 324"
        stroke={INK}
        strokeWidth=".5"
        fill="none"
      />

      {/* the moored boat */}
      <g>
        <path
          d="M548 302Q612 314 698 286Q692 316 672 326Q618 342 566 328Q552 318 548 302Z"
          fill={CEDAR}
          stroke={INK}
          strokeWidth="1.5"
          strokeLinejoin="round"
        />
        <path
          d="M552 309Q616 322 692 294M557 317Q618 331 683 304M564 324Q620 337 674 313"
          stroke={CEDAR_DEEP}
          strokeWidth=".8"
          fill="none"
        />
        <path
          d="M548 302Q612 314 698 286"
          stroke={CEDAR_PALE}
          strokeWidth="2.4"
          fill="none"
          strokeLinecap="round"
        />
        <path
          d="M696 286Q702 276 698 270"
          stroke={INK}
          strokeWidth="2.4"
          fill="none"
          strokeLinecap="round"
        />
        <path d="M604 306V256" stroke={INK} strokeWidth="2.6" />
        <path d="M580 262H630" stroke={INK} strokeWidth="2" />
        <path
          d="M584 262q20 8 42 0q-4 8-21 8t-21-8z"
          fill={WASHI2}
          stroke={INK}
          strokeWidth="1"
          strokeLinejoin="round"
        />
        <path
          d="M592 264l2 5M600 265l1 5M609 265l-1 5M617 264l-2 5"
          stroke={INK2}
          strokeWidth=".6"
        />
        <path d="M604 256L556 304M604 256L694 288" stroke={INK} strokeWidth=".7" fill="none" />
        <g transform="translate(634 302)">
          <path d="M0 0Q-1 5 0 9H11Q12 5 11 0Z" fill={CEDAR_DEEP} stroke={INK} strokeWidth=".9" />
          <ellipse
            cx="5.5"
            cy="0"
            rx="5.5"
            ry="1.6"
            fill={CEDAR_PALE}
            stroke={INK}
            strokeWidth=".8"
          />
        </g>
        <g transform="translate(652 298)">
          <path d="M0 0Q-1 5 0 9H11Q12 5 11 0Z" fill={CEDAR_DEEP} stroke={INK} strokeWidth=".9" />
          <ellipse
            cx="5.5"
            cy="0"
            rx="5.5"
            ry="1.6"
            fill={CEDAR_PALE}
            stroke={INK}
            strokeWidth=".8"
          />
        </g>
        <path d="M549 303Q540 312 534 322" stroke={SAND} strokeWidth="1.6" fill="none" />
        <path d="M549 303Q540 312 534 322" stroke={INK} strokeWidth=".5" fill="none" />
      </g>
    </>
  )
}
