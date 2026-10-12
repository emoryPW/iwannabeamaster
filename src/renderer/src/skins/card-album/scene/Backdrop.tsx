// The dawn camp card art: a coral and teal sky with a low sun over a hatched mountain range, a lake and a pine forest in three layers, and
// a foreground camp (boulder fire ring, canvas tent with a lantern pole, firewood, a pack and bedroll). Static vector
// master: no animation, no filters. The adventurer, the flame, the signpost plate, the log rail and every word are HTML
// or separate layers over it, in the quiet sky and ground bands left clear for them.
import { blade, boulder, needles, pine, tuft } from './geometry'
import { VIEWBOX } from './layout'
import {
  FAR,
  FAR_SHADE,
  FOREST_FAR,
  FOREST_MID,
  GRASS,
  LAKE_LINES,
  NEAR,
  NEAR_SHADE,
  SNOW
} from './backdropData'
import { CORAL, CREAM, GOLD, INK, LEMON, PURPLE, TEAL, WOOD } from './palette'

export function Backdrop({ flameLevel }: { flameLevel: 1 | 2 | 3 | 4 }): React.JSX.Element {
  return (
    <svg
      className="ca-scene-art"
      viewBox={VIEWBOX}
      preserveAspectRatio="xMidYMid slice"
      aria-hidden="true"
      focusable="false"
    >
      <defs>
        <clipPath id="ca-clip-far">
          <path d={FAR.fill} />
        </clipPath>
        <clipPath id="ca-clip-near">
          <path d={NEAR.fill} />
        </clipPath>
        <linearGradient id="ca-sky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#5FA9B8" />
          <stop offset=".3" stopColor="#9CCFCB" />
          <stop offset=".58" stopColor="#F3DDB8" />
          <stop offset=".82" stopColor="#F4A58A" />
          <stop offset="1" stopColor="#F8C48A" />
        </linearGradient>
        <linearGradient id="ca-far" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#6FA0B0" />
          <stop offset="1" stopColor="#A5C6C6" />
        </linearGradient>
        <linearGradient id="ca-near" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#3F8E8C" />
          <stop offset="1" stopColor="#62A79C" />
        </linearGradient>
        <linearGradient id="ca-lake" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#F7B592" />
          <stop offset="1" stopColor="#5FA3AE" />
        </linearGradient>
        <linearGradient id="ca-ground" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#4C9A78" />
          <stop offset=".45" stopColor="#2F7566" />
          <stop offset="1" stopColor="#1F4F52" />
        </linearGradient>
        <radialGradient id="ca-glow" cx=".5" cy=".5" r=".5">
          <stop offset="0" stopColor="#FFD27A" stopOpacity=".8" />
          <stop offset=".5" stopColor="#F0925A" stopOpacity=".3" />
          <stop offset="1" stopColor="#F0925A" stopOpacity="0" />
        </radialGradient>
        <radialGradient id="ca-vignette" cx=".5" cy=".5" r=".72">
          <stop offset=".6" stopColor="#103038" stopOpacity="0" />
          <stop offset="1" stopColor="#103038" stopOpacity=".28" />
        </radialGradient>
        <linearGradient id="ca-canvas" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#F0A877" />
          <stop offset=".5" stopColor="#E3905A" />
          <stop offset="1" stopColor="#B8603E" />
        </linearGradient>
      </defs>
      <rect width="700" height="300" fill="url(#ca-sky)" />
      <g data-moon="">
        <circle cx="448" cy="86" r="26" fill="#FFE3B0" opacity=".45" />
        <circle cx="448" cy="86" r="17" fill="#FFF0C4" />
      </g>
      <path
        d="M20 112c40-8 90-6 140 2M300 90c50-10 110-8 170 2M520 128c40-6 90-5 150 3M60 148c60-6 120-4 180 2"
        fill="none"
        stroke={CREAM}
        strokeWidth="1.4"
        strokeLinecap="round"
        opacity=".16"
      />
      <path d={FAR.fill} fill="url(#ca-far)" />
      <path
        d={FAR_SHADE}
        clipPath="url(#ca-clip-far)"
        stroke="#4F7F8E"
        strokeWidth=".7"
        opacity=".5"
        fill="none"
      />
      <path d={SNOW} fill={CREAM} opacity=".85" />
      <path d={FAR.edge} fill="none" stroke="#4F7F8E" strokeWidth="1" />
      <path d={NEAR.fill} fill="url(#ca-near)" />
      <path
        d={NEAR_SHADE}
        clipPath="url(#ca-clip-near)"
        stroke="#27505A"
        strokeWidth=".7"
        opacity=".55"
        fill="none"
      />
      <path d={NEAR.edge} fill="none" stroke="#2A4E5C" strokeWidth="1.1" />
      <g data-layer="far-forest" fill="#3A7D80">
        {FOREST_FAR.map(([x, h]) => (
          <path key={x} d={pine(x, 196, h * 2.2, h * 0.9, 4)} />
        ))}
      </g>
      <path d="M0 200H700V228H0z" fill="url(#ca-lake)" />
      <path
        d={LAKE_LINES}
        stroke={CREAM}
        strokeWidth=".8"
        opacity=".35"
        fill="none"
        strokeLinecap="round"
      />
      <path d="M160 200h380" stroke="#FBE3B8" strokeWidth="1" opacity=".5" />
      <path d="M0 214c70-14 130-10 200-4s150 8 230-3 190-6 270 3V300H0z" fill="#3E8570" />
      <path d="M0 222c80-10 150-6 240 2s170 4 250-4 150-4 210 4V300H0z" fill="url(#ca-ground)" />
      <g data-layer="mid-forest">
        {FOREST_MID.map(([x, h], i) => (
          <g key={x}>
            <path d={pine(x, 236, h * 3.1, h * 1.25, 5)} fill="#2A6761" />
            <path
              d={needles(x, 236, h * 3.1, h * 1.25, 5, i + 3)}
              stroke="#5E9A8E"
              strokeWidth=".7"
              fill="none"
              strokeLinecap="round"
              opacity=".7"
            />
          </g>
        ))}
      </g>
      <path d="M0 246c110-10 220-6 330-2s230 2 370-6V300H0z" fill="#1F4F52" opacity=".4" />
      <ellipse
        cx="190"
        cy="244"
        rx={74 + flameLevel * 14}
        ry={32 + flameLevel * 5}
        fill="url(#ca-glow)"
      />
      <g data-fire="" transform="translate(190 244)">
        <path
          d="M-34 4q-4-8 4-9l6 2q4-5 10-2l4 3q6-4 10 1l5-2q8 0 6 9q-2 7-12 7h-24q-8 0-9-9z"
          fill="#3A4452"
        />
        <path
          d="M-26-2q4-5 9-1M-8-5q4-3 8-1M8-3q5-4 9 0M-30 6l7-1M12 8l9-2"
          stroke="#8A97A8"
          strokeWidth="1"
          fill="none"
          strokeLinecap="round"
        />
        <g strokeLinecap="round" stroke={INK} strokeWidth="1.3">
          <path d="M-28 2l50-9" stroke={WOOD} strokeWidth="8" />
          <path d="M-24-4l50 10" stroke="#6E4A2C" strokeWidth="7" />
          <path
            d="M-28 2l50-9M-24-4l50 10"
            stroke="#2A1B10"
            strokeWidth=".8"
            strokeDasharray="1 5"
          />
        </g>
        <circle cx="-28" cy="2" r="3.6" fill="#8D6740" stroke={INK} strokeWidth=".9" />
        <circle cx="26" cy="6" r="3.4" fill="#8D6740" stroke={INK} strokeWidth=".9" />
      </g>
      <g data-layer="tent" transform="translate(478 242)">
        <path
          d="M-70 4L-6-100 6-100 70 4z"
          fill="url(#ca-canvas)"
          stroke="#8A4A2E"
          strokeWidth="1.2"
          strokeLinejoin="round"
        />
        <path d="M6-100L70 4H26z" fill="#B8603E" opacity=".55" />
        <path
          d="M-6-100L-34 4M-6-100L-14 4M6-100L26 4M6-100L46 4"
          stroke="#8A4A2E"
          strokeWidth=".8"
          opacity=".6"
          fill="none"
        />
        <path d="M-6-100L-22 4 22 4 6-100z" fill="#2B2432" />
        <path d="M-1-92L-12 4M1-92L12 4" stroke="#4A3F5A" strokeWidth=".9" fill="none" />
        <path d="M-12-60h24l8 64h-40z" fill="#1A1620" opacity=".7" />
        <path
          d="M-70 4L-6-100 6-100 70 4"
          fill="none"
          stroke={LEMON}
          strokeWidth="2"
          strokeLinejoin="round"
          opacity=".9"
        />
        <path d="M-2-100V-122" stroke={WOOD} strokeWidth="2" />
        <path d="M-1-122l16 4-16 5z" fill={CORAL} stroke="#8A3A2E" strokeWidth=".7" />
        <path d="M-70 6l-18 8M70 6l22 9" stroke={CREAM} strokeWidth=".8" opacity=".65" />
        <circle cx="-88" cy="14" r="2" fill="#8D6740" />
        <circle cx="92" cy="15" r="2" fill="#8D6740" />
      </g>
      <g data-layer="lantern" transform="translate(396 240)">
        <path
          d="M0 0V-58q0-6 6-6h10"
          stroke={WOOD}
          strokeWidth="2.4"
          fill="none"
          strokeLinecap="round"
        />
        <path d="M16-64v6" stroke={WOOD} strokeWidth="1.2" />
        <rect
          x="11"
          y="-58"
          width="10"
          height="13"
          rx="2"
          fill="#FFE29A"
          stroke={WOOD}
          strokeWidth="1.3"
        />
        <path d="M11-58h10M16-58v13" stroke={WOOD} strokeWidth=".8" />
        <circle cx="16" cy="-51" r="14" fill="url(#ca-glow)" opacity=".5" />
      </g>
      <g data-layer="camp-kit">
        <g transform="translate(262 252)">
          <path d="M0 0q-2-16 8-17h14q10 1 8 17z" fill={TEAL} stroke="#1E4C4A" strokeWidth="1.1" />
          <path d="M6-10h20M3-4h26" stroke="#1E4C4A" strokeWidth=".8" opacity=".6" />
          <rect
            x="9"
            y="-14"
            width="14"
            height="9"
            rx="2"
            fill="none"
            stroke={GOLD}
            strokeWidth="1"
          />
          <path d="M30-6q8-2 10 6h-12" fill="#8A6B4A" stroke="#4A3524" strokeWidth=".8" />
        </g>
        <g transform="translate(348 258)">
          <path d="M0 0h42" stroke="#4A3524" strokeWidth="1" />
          <path d="M0-3q21-6 42 0v3H0z" fill={PURPLE} stroke="#3F3560" strokeWidth="1" />
          <ellipse
            cx="0"
            cy="-1.5"
            rx="3"
            ry="3.4"
            fill="#C9BDE0"
            stroke="#3F3560"
            strokeWidth=".8"
          />
        </g>
        <g transform="translate(112 256)">
          <path d="M0 0l8-6h12l8 6z" fill="#5B3A22" />
          <path d="M-4-1h36M0-6h28" stroke="#2A1B10" strokeWidth="1" />
          <path d="M2-3l4-3M22-3l4-3" stroke="#8D6740" strokeWidth="1" />
        </g>
      </g>
      <g data-layer="rocks">
        <path d={boulder(530, 270, 24, 14, 5)} fill="#58717A" stroke="#1D3A40" strokeWidth="1" />
        <path d="M512 262l18-3 14 3" stroke="#7B8AA0" strokeWidth="1" fill="none" opacity=".7" />
        <path d={boulder(86, 276, 18, 9, 8)} fill="#2A3340" stroke="#0F141C" strokeWidth="1" />
        <path d="M72 272l14-2 10 2" stroke="#7B8AA0" strokeWidth=".9" fill="none" opacity=".7" />
      </g>
      <rect y="262" width="700" height="38" fill="#173F43" opacity=".3" />
      <g stroke="#356B63" strokeWidth="1.1" fill="none" strokeLinecap="round" opacity=".9">
        {GRASS.map(([x, y], i) => (
          <path key={x} d={tuft(x, y, 14 + (i % 3) * 3, i + 40)} />
        ))}
      </g>
      <g fill="#173F43" data-layer="foreground">
        <path d={blade(8, 300, 40, 12)} />
        <path d={blade(18, 300, 54, 22)} />
        <path d={blade(30, 300, 34, 8)} />
        <path d={blade(692, 300, 44, -14)} />
        <path d={blade(680, 300, 58, -24)} />
        <path d={blade(668, 300, 32, -10)} />
      </g>
      <rect width="700" height="300" fill="url(#ca-vignette)" />
    </svg>
  )
}
