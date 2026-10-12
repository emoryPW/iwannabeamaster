// The vector master of the Tokaido post station: sky, ridges, bay, far shore and sails, then the foreground.
import { VIEWBOX, VB } from './layout'
import {
  CRESTS,
  FAR,
  FAR2,
  FAR_HATCH,
  FAR_PINES,
  MID,
  MID_HATCH,
  SAIL_A,
  SAIL_B,
  SEA_DARK,
  SEA_LIGHT,
  SEA_SHIMMER,
  SKY_FIBRE,
  SNOW,
  SNOW_STREAKS,
  SPIT,
  SPIT_PINE_A,
  SPIT_PINE_B,
  lens
} from './geometry'
import { Foreground } from './Foreground'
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
  PRUS_DEEP,
  PRUS_PALE,
  SHU,
  TILE,
  WASHI,
  WASHI2,
  WASHI3
} from './palette'

/** The vector scenery: everything except the lantern string, the petals and the post. */
export function Scenery({ uid }: { uid: string }): React.JSX.Element {
  const id = (n: string): string => `uk-${n}-${uid}`
  return (
    <svg
      className="uk-scene-art"
      viewBox={VIEWBOX}
      preserveAspectRatio="xMidYMid slice"
      aria-hidden="true"
      focusable="false"
    >
      <defs>
        <linearGradient id={id('sky')} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#BFCBD0" />
          <stop offset=".22" stopColor="#E3DACB" />
          <stop offset=".6" stopColor={WASHI} />
          <stop offset="1" stopColor="#F2DFC9" />
        </linearGradient>
        <linearGradient id={id('far')} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#8EA2B4" />
          <stop offset="1" stopColor="#D5DAD5" />
        </linearGradient>
        <linearGradient id={id('far2')} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#B7C3CD" />
          <stop offset="1" stopColor="#E3E0D7" />
        </linearGradient>
        <linearGradient id={id('mid')} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#6F8F88" />
          <stop offset="1" stopColor="#B9C8BE" />
        </linearGradient>
        <linearGradient id={id('sea')} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#CBD6D6" />
          <stop offset=".2" stopColor={PRUS_PALE} />
          <stop offset=".6" stopColor="#4D6F98" />
          <stop offset="1" stopColor={PRUS} />
        </linearGradient>
        <linearGradient id={id('mist')} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor={WASHI} stopOpacity="0" />
          <stop offset=".25" stopColor={WASHI3} stopOpacity=".92" />
          <stop offset=".75" stopColor={WASHI3} stopOpacity=".92" />
          <stop offset="1" stopColor={WASHI} stopOpacity="0" />
        </linearGradient>
        <linearGradient id={id('roof')} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#56626F" />
          <stop offset="1" stopColor={TILE} />
        </linearGradient>
        <linearGradient id={id('deck')} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#C79F73" />
          <stop offset="1" stopColor={CEDAR_PALE} />
        </linearGradient>
        <linearGradient id={id('top')} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={PRUS} stopOpacity=".22" />
          <stop offset="1" stopColor={PRUS} stopOpacity="0" />
        </linearGradient>
        <clipPath id={id('far-clip')}>
          <path d={FAR.fill} />
        </clipPath>
        <clipPath id={id('mid-clip')}>
          <path d={MID.fill} />
        </clipPath>
      </defs>

      {/* far: sky, kasumi, two layers of uneven ranges in mist (no sun disc, no centred cone), snow on two crests */}
      <rect x={VB.x} y={VB.y} width={VB.w} height={VB.h} fill={`url(#${id('sky')})`} />
      <rect x={VB.x} y={VB.y} width={VB.w} height="64" fill={`url(#${id('top')})`} />
      <path d={SKY_FIBRE} stroke={OCHRE} strokeWidth="0.9" strokeLinecap="round" opacity=".5" />
      <path d={lens(40, 96, 300, 11)} fill={`url(#${id('mist')})`} />
      <path d={lens(300, 70, 320, 9)} fill={`url(#${id('mist')})`} />
      <path d={lens(120, 140, 400, 13)} fill={`url(#${id('mist')})`} />
      <path
        d="M70 101q40-3 100 0M330 74q60-3 140 0M180 146q80-3 200 0"
        stroke={OCHRE}
        strokeWidth=".6"
        fill="none"
        opacity=".55"
      />
      <path
        d="M150 118l5-3 5 3M178 108l4-2 4 2M228 124l5-3 5 3"
        stroke={INK}
        strokeWidth="1"
        fill="none"
        strokeLinecap="round"
      />
      <path d={FAR2.fill} fill={`url(#${id('far2')})`} />
      <path d={FAR2.top} fill="none" stroke="#8EA2B4" strokeWidth=".8" strokeLinejoin="round" />
      <path d={lens(0, 168, 640, 12)} fill={`url(#${id('mist')})`} />
      <path d={FAR.fill} fill={`url(#${id('far')})`} />
      <g clipPath={`url(#${id('far-clip')})`}>
        <path d={FAR_HATCH} stroke={PRUS} strokeWidth=".55" opacity=".32" fill="none" />
        <path d={SNOW} fill={WASHI3} opacity=".92" />
        <path d={SNOW_STREAKS} stroke={PRUS_PALE} strokeWidth=".8" fill="none" opacity=".8" />
      </g>
      <path d={FAR.top} fill="none" stroke={INK2} strokeWidth="1.1" strokeLinejoin="round" />
      <path d={lens(60, 192, 480, 14)} fill={`url(#${id('mist')})`} />
      <path d={MID.fill} fill={`url(#${id('mid')})`} />
      <g clipPath={`url(#${id('mid-clip')})`}>
        <path d={MID_HATCH} stroke={MATSU_DEEP} strokeWidth=".6" opacity=".4" fill="none" />
        <path
          d={FAR_PINES}
          stroke={MATSU_DEEP}
          strokeWidth="1"
          strokeLinecap="round"
          opacity=".5"
        />
      </g>
      <path d={MID.top} fill="none" stroke={MATSU_DEEP} strokeWidth="1" strokeLinejoin="round" />

      {/* bay */}
      <rect x="0" y="203" width="700" height="140" fill={`url(#${id('sea')})`} />
      <path d={SEA_LIGHT} stroke={WASHI3} strokeWidth=".9" fill="none" opacity=".55" />
      <path d={SEA_SHIMMER} stroke="#F1D9B4" strokeWidth="1.1" fill="none" opacity=".85" />
      <path d={SEA_DARK} stroke={PRUS_DEEP} strokeWidth=".9" fill="none" opacity=".5" />
      <path d="M0 203H700" stroke={INK2} strokeWidth=".8" opacity=".6" />

      {/* the far shore: a spit with a village and a pagoda */}
      <path d={SPIT.fill} fill={MATSU} />
      <path d={SPIT.top} fill="none" stroke={INK} strokeWidth="1.1" />
      <g>
        <g transform="translate(560 214)">
          <rect x="0" y="8" width="18" height="8" fill={WASHI3} stroke={INK} strokeWidth=".9" />
          <path
            d="M-4 9L9 0l13 9z"
            fill={TILE}
            stroke={INK}
            strokeWidth=".9"
            strokeLinejoin="round"
          />
          <path
            d="M-1 8.2l10-6.6 10 6.6"
            stroke={WASHI3}
            strokeWidth=".4"
            fill="none"
            opacity=".6"
          />
          <path d="M4 16V11h4v5" fill={CEDAR_DEEP} />
        </g>
        <g transform="translate(588 217)">
          <rect x="0" y="7" width="14" height="7" fill={WASHI3} stroke={INK} strokeWidth=".9" />
          <path
            d="M-3 8L7 0l10 8z"
            fill={TILE}
            stroke={INK}
            strokeWidth=".9"
            strokeLinejoin="round"
          />
        </g>
        <g transform="translate(612 220)">
          <rect x="0" y="6" width="16" height="6" fill={WASHI2} stroke={INK} strokeWidth=".9" />
          <path
            d="M-3 7L8 0l11 7z"
            fill={INK2}
            stroke={INK}
            strokeWidth=".9"
            strokeLinejoin="round"
          />
        </g>
        <g transform="translate(662 222)">
          <path d="M0 0V-34" stroke={INK} strokeWidth="1.2" />
          {[0, 1, 2].map((i) => {
            const y = -2 - i * 10
            const w = 12 - i * 2.4
            return (
              <g key={i}>
                <rect
                  x={-w + 3}
                  y={y - 6}
                  width={(w - 3) * 2}
                  height="6"
                  fill={SHU}
                  stroke={INK}
                  strokeWidth=".8"
                />
                <path
                  d={`M${-w - 3} ${y - 6}Q0 ${y - 12} ${w + 3} ${y - 6}L${w + 5} ${y - 4}Q0 ${y - 9} ${-w - 5} ${y - 4}Z`}
                  fill={TILE}
                  stroke={INK}
                  strokeWidth=".8"
                  strokeLinejoin="round"
                />
              </g>
            )
          })}
          <path d="M0 -36l0 -5m-2 2h4" stroke={OCHRE} strokeWidth="1" />
        </g>
        <path
          d={SPIT_PINE_A.trunk}
          transform="translate(640 226)"
          stroke={INK}
          strokeWidth="1.4"
          fill="none"
        />
        {SPIT_PINE_A.pads.map((d, i) => (
          <path
            key={i}
            d={d}
            transform="translate(640 226)"
            fill={MATSU_DEEP}
            stroke={INK}
            strokeWidth=".7"
          />
        ))}
        <path
          d={SPIT_PINE_B.trunk}
          transform="translate(682 228)"
          stroke={INK}
          strokeWidth="1.2"
          fill="none"
        />
        {SPIT_PINE_B.pads.map((d, i) => (
          <path
            key={i}
            d={d}
            transform="translate(682 228)"
            fill={MATSU_DEEP}
            stroke={INK}
            strokeWidth=".7"
          />
        ))}
      </g>

      {/* sails on the bay */}
      <g>
        <path d="M410 208V244" stroke={INK} strokeWidth="1.2" />
        <path
          d="M404 209L420 211L419 241L406 241Z"
          fill={WASHI3}
          stroke={INK}
          strokeWidth="1"
          strokeLinejoin="round"
        />
        <path d={SAIL_A} stroke={INK2} strokeWidth=".5" opacity=".7" />
        <path
          d="M398 244H430L426 250H402Z"
          fill={CEDAR}
          stroke={INK}
          strokeWidth="1"
          strokeLinejoin="round"
        />
        <path d="M400 247H428" stroke={CEDAR_DEEP} strokeWidth=".6" />
        <path d="M473 216V240" stroke={INK} strokeWidth="1" />
        <path
          d="M468 218L478 219L477 238L469 238Z"
          fill={WASHI2}
          stroke={INK}
          strokeWidth=".9"
          strokeLinejoin="round"
        />
        <path d={SAIL_B} stroke={INK2} strokeWidth=".45" opacity=".7" />
        <path
          d="M464 240H486L483 245H467Z"
          fill={CEDAR_DEEP}
          stroke={INK}
          strokeWidth=".9"
          strokeLinejoin="round"
        />
      </g>
      {CRESTS.map((c, i) => (
        <g key={i} transform={`translate(${c.x} ${c.y})`}>
          <path
            d={c.body}
            fill={WASHI3}
            fillOpacity=".7"
            stroke={PRUS_DEEP}
            strokeWidth={0.5 + c.s * 0.9}
            strokeLinejoin="round"
          />
          <path
            d={c.claws}
            fill="none"
            stroke={PRUS_DEEP}
            strokeWidth={0.4 + c.s * 0.5}
            strokeLinecap="round"
          />
          <path d={c.foam} stroke={WASHI3} strokeWidth="1.4" strokeLinecap="round" />
        </g>
      ))}

      <Foreground id={id} />
    </svg>
  )
}
