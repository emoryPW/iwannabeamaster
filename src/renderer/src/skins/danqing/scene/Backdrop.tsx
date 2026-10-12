// The mountain pavilion by day, a blue-green handscroll: pale stone-blue peaks with hanging texture strokes and a
// waterfall, stone-green hills with pines and moss dots, a river with a boat, a pavilion standing on a three-arch bridge,
// a paved bank with a flagstone path, and a pine in the near right corner. Every layer is plain static svg; the lantern
// ropes (one lantern per log of the chain) and the signpost are a second svg over it (`Lights`). The scholar, the pavilion
// lantern and the signpost tablet are HTML over both.
import { useId } from 'react'
import { VIEWBOX } from './layout'
import { BridgePavilion } from './BridgePavilion'
import { Bamboo, Cloud, Pine } from './flora'
import { Lights, type BackdropProps } from './Lights'
import { cun, moss, needles, ridgeFill, ridgeY } from './paint'
import {
  FAR,
  FAR_BASE,
  FAR_CUN,
  FAR_EDGE,
  FAR_MOSS,
  LEFT_STONES,
  MID,
  MID_BASE,
  MID_CUN,
  MID_EDGE,
  MID_MOSS,
  RIPPLES,
  RIPPLES_NEAR,
  STONES,
  WASH_FAR
} from './terrain'
import {
  AZU_DEEP,
  BLUE,
  CIN,
  CIN_GLOW,
  EARTH,
  EARTH_DEEP,
  GREEN,
  INK,
  JADE_DEEP,
  OCHRE_DEEP,
  OCHRE_PALE,
  WOOD
} from './palette'

export { Lights, type BackdropProps }

/** The painting itself. No lanterns, no signpost (see Lights): safe to replace by a reviewed raster. */
export function Scenery(): React.JSX.Element {
  const uid = useId().replace(/[^a-zA-Z0-9]/g, '')
  const id = (n: string): string => `dq-${n}-${uid}`
  return (
    <svg
      className="dq-scene-art"
      viewBox={VIEWBOX}
      preserveAspectRatio="xMidYMid slice"
      aria-hidden="true"
      focusable="false"
    >
      <defs>
        <linearGradient id={id('sky')} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#dfe6d2" />
          <stop offset=".5" stopColor="#f2e9cf" />
          <stop offset="1" stopColor="#f6e6c4" />
        </linearGradient>
        <linearGradient id={id('far')} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={BLUE[2]} />
          <stop offset=".55" stopColor={BLUE[1]} />
          <stop offset="1" stopColor={BLUE[0]} />
        </linearGradient>
        <linearGradient id={id('mid')} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={GREEN[3]} />
          <stop offset=".6" stopColor={GREEN[2]} />
          <stop offset="1" stopColor={GREEN[0]} />
        </linearGradient>
        <linearGradient id={id('mist')} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#f6ecd6" stopOpacity="0" />
          <stop offset=".55" stopColor="#f6ecd6" stopOpacity=".85" />
          <stop offset="1" stopColor="#f6ecd6" stopOpacity="0" />
        </linearGradient>
        <linearGradient id={id('water')} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#bcd5cd" />
          <stop offset="1" stopColor="#8fb7b1" />
        </linearGradient>
        <linearGradient id={id('bank')} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#dcc590" />
          <stop offset="1" stopColor="#b8995a" />
        </linearGradient>
        <linearGradient id={id('roof')} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#5b8b8c" />
          <stop offset="1" stopColor="#2f5559" />
        </linearGradient>
        <linearGradient id={id('rock')} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#a7966f" />
          <stop offset=".6" stopColor="#c9b88c" />
          <stop offset="1" stopColor="#8f7e58" />
        </linearGradient>
        <radialGradient id={id('sun')}>
          <stop offset="0" stopColor={CIN_GLOW} stopOpacity=".55" />
          <stop offset="1" stopColor={CIN_GLOW} stopOpacity="0" />
        </radialGradient>
        <clipPath id={id('farclip')}>
          <path d={ridgeFill(FAR, FAR_BASE)} />
        </clipPath>
        <clipPath id={id('midclip')}>
          <path d={ridgeFill(MID, MID_BASE)} />
        </clipPath>
        <clipPath id={id('rockclip')}>
          <path d="M-6 304L-6 196Q10 186 28 196Q46 204 52 224L58 252Q44 278 50 304Z" />
        </clipPath>
      </defs>

      <rect width="704" height="346" fill={`url(#${id('sky')})`} />
      <ellipse cx="352" cy="38" rx="420" ry="26" fill="#fff7e0" opacity=".35" />
      <circle cx="604" cy="66" r="46" fill={`url(#${id('sun')})`} />
      <circle cx="604" cy="66" r="19" fill={CIN_GLOW} opacity=".55" />
      <circle cx="604" cy="66" r="19" fill="none" stroke={CIN} strokeWidth="0.7" opacity=".6" />
      <Cloud x={34} y={46} s={1} o={0.95} />
      <Cloud x={270} y={30} s={0.8} o={0.85} />
      <Cloud x={470} y={86} s={0.62} o={0.8} />
      <Cloud x={632} y={128} s={0.5} o={0.7} />

      {/* far peaks: stone blue washes, hanging strokes, a lit ochre shoulder, a waterfall */}
      <path d={ridgeFill(FAR, FAR_BASE)} fill={`url(#${id('far')})`} />
      <g clipPath={`url(#${id('farclip')})`}>
        <path
          d={FAR_CUN}
          fill="none"
          stroke={BLUE[3]}
          strokeWidth="0.55"
          opacity=".55"
          strokeLinecap="round"
        />
        <path
          d={FAR_MOSS}
          fill="none"
          stroke={AZU_DEEP}
          strokeWidth="1.1"
          opacity=".5"
          strokeLinecap="round"
        />
        <rect x="0" y="152" width="714" height="52" fill={`url(#${id('mist')})`} opacity=".7" />
      </g>
      <path
        d={FAR_EDGE}
        fill="none"
        stroke={AZU_DEEP}
        strokeWidth="1"
        opacity=".75"
        strokeLinejoin="round"
      />
      <path d={WASH_FAR} stroke="none" fill="none" />
      <g fill="none" strokeLinecap="round">
        <path
          d="M312 150Q310 168 314 184Q312 196 316 212"
          stroke="#eff4ec"
          strokeWidth="3.2"
          opacity=".85"
        />
        <path
          d="M312 150Q310 168 314 184Q312 196 316 212"
          stroke={BLUE[3]}
          strokeWidth="0.5"
          opacity=".6"
        />
        <path
          d="M309 160Q308 174 310 188M316 158Q316 172 318 190"
          stroke={BLUE[3]}
          strokeWidth="0.4"
          opacity=".5"
        />
        <path d="M304 212Q316 216 328 212" stroke="#eff4ec" strokeWidth="1.4" opacity=".8" />
      </g>
      <rect x="0" y="168" width="704" height="52" fill={`url(#${id('mist')})`} />

      {/* the far-bank grove, small and pale */}
      <g opacity=".7">
        <Pine x={384} y={194} s={0.42} seed={5} />
        <Pine x={402} y={198} s={0.34} seed={6} />
        <Pine x={530} y={206} s={0.38} seed={7} />
        <Pine x={548} y={210} s={0.3} seed={8} />
      </g>

      {/* near hills: stone green, ochre rim light on the right faces, moss dots */}
      <path d={ridgeFill(MID, MID_BASE)} fill={`url(#${id('mid')})`} />
      <g clipPath={`url(#${id('midclip')})`}>
        <path
          d="M100 176L140 186L150 270L110 270ZM372 176L410 190L420 270L384 270Z"
          fill={OCHRE_PALE}
          opacity=".28"
        />
        <path
          d={MID_CUN}
          fill="none"
          stroke={JADE_DEEP}
          strokeWidth="0.55"
          opacity=".55"
          strokeLinecap="round"
        />
        <path
          d={MID_MOSS}
          fill="none"
          stroke={JADE_DEEP}
          strokeWidth="1.3"
          opacity=".6"
          strokeLinecap="round"
        />
        <rect x="0" y="212" width="714" height="44" fill={`url(#${id('mist')})`} opacity=".6" />
      </g>
      <path
        d={MID_EDGE}
        fill="none"
        stroke={JADE_DEEP}
        strokeWidth="1"
        opacity=".8"
        strokeLinejoin="round"
      />
      {[ridgeY(MID, 100), ridgeY(MID, 372)].map((yy, i) => (
        <path
          key={i}
          d={`M${i ? 372 : 100} ${yy}q10 -2 20 4`}
          stroke={OCHRE_DEEP}
          strokeWidth="0.7"
          fill="none"
          opacity=".6"
        />
      ))}
      <rect x="0" y="236" width="704" height="40" fill={`url(#${id('mist')})`} opacity=".8" />

      {/* the river, a boat with a boatman, reeds */}
      <rect x="0" y="262" width="704" height="40" fill={`url(#${id('water')})`} />
      <path
        d={RIPPLES}
        fill="none"
        stroke="#5f8f93"
        strokeWidth="0.6"
        opacity=".7"
        strokeLinecap="round"
      />
      <path
        d={RIPPLES_NEAR}
        fill="none"
        stroke="#f6ecd6"
        strokeWidth="0.8"
        opacity=".75"
        strokeLinecap="round"
      />
      <g transform="translate(514 276)">
        <path
          d="M-26 0Q-14 7 0 7Q16 7 28 -1L24 -2Q12 3 0 3Q-14 3 -22 -2Z"
          fill={EARTH}
          stroke={INK}
          strokeWidth="0.7"
          strokeLinejoin="round"
        />
        <path
          d="M-12 -1Q0 -6 14 -2L12 -10Q0 -16 -8 -10Z"
          fill="#b5976a"
          stroke={INK}
          strokeWidth="0.6"
        />
        <path
          d="M-8 -10Q0 -15 12 -10M-4 -9V-2M4 -10V-3"
          fill="none"
          stroke={EARTH_DEEP}
          strokeWidth="0.5"
        />
        <path d="M18 -2V-16" stroke={INK} strokeWidth="0.8" />
        <circle cx="18" cy="-19" r="2.5" fill="#d9b78e" stroke={INK} strokeWidth="0.5" />
        <path d="M14 -20Q18 -26 22 -20Z" fill={INK} />
        <path d="M18 -14L30 4" stroke={WOOD} strokeWidth="0.9" />
        <path d="M-32 6H-12M30 6H46" stroke="#f6ecd6" strokeWidth="0.9" opacity=".8" />
      </g>
      <g fill="none" stroke={JADE_DEEP} strokeWidth="0.7" strokeLinecap="round" opacity=".8">
        <path d="M392 300Q394 288 390 280M396 300Q400 290 404 284M400 300Q399 292 396 286M408 300Q410 292 414 287" />
        <path d="M560 300Q562 290 558 283M566 300Q569 291 573 286" />
      </g>

      {/* the left bank: a rock mass with hanging strokes and a gnarled tree */}
      <path
        d="M-6 304L-6 196Q10 186 28 196Q46 204 52 224L58 252Q44 278 50 304Z"
        fill={`url(#${id('rock')})`}
        stroke={INK}
        strokeWidth="1.1"
        strokeLinejoin="round"
      />
      <g clipPath={`url(#${id('rockclip')})`}>
        <path
          d={cun(
            [
              [-6, 196],
              [28, 196],
              [52, 224]
            ],
            { count: 38, len: [20, 70], floor: 300, seed: 51, lean: 0.06 }
          )}
          fill="none"
          stroke={EARTH_DEEP}
          strokeWidth="0.55"
          opacity=".6"
        />
        <path
          d={moss(
            [
              [-6, 200],
              [28, 198],
              [52, 226]
            ],
            20,
            52,
            18
          )}
          fill="none"
          stroke={JADE_DEEP}
          strokeWidth="1.3"
          opacity=".6"
          strokeLinecap="round"
        />
      </g>
      <path
        d="M14 196Q10 178 18 166Q22 156 14 146M16 172Q30 166 36 158"
        fill="none"
        stroke={WOOD}
        strokeWidth="1.6"
        strokeLinecap="round"
      />
      <path
        d={needles(14, 146, 17, 22, 61, 240)}
        fill="none"
        stroke={JADE_DEEP}
        strokeWidth="0.6"
        strokeLinecap="round"
      />
      <path
        d={needles(36, 158, 13, 16, 62, 220)}
        fill="none"
        stroke={JADE_DEEP}
        strokeWidth="0.6"
        strokeLinecap="round"
      />

      <BridgePavilion id={id} />

      {/* the paved bank: flagstones, a path to the left, edge stones, grass */}
      <path
        d="M0 300Q70 292 150 298T300 296Q330 290 420 292T704 290V346H0Z"
        fill={`url(#${id('bank')})`}
        stroke={EARTH_DEEP}
        strokeWidth="0.8"
      />
      <path d={LEFT_STONES} fill="none" stroke={EARTH_DEEP} strokeWidth="0.55" opacity=".55" />
      <path d={STONES} fill="none" stroke={EARTH_DEEP} strokeWidth="0.55" opacity=".6" />
      <path
        d="M0 304Q70 296 150 302T300 300Q330 294 420 296T704 294"
        fill="none"
        stroke="#f6ecd6"
        strokeWidth="1"
        opacity=".6"
      />
      <g fill="none" stroke={JADE_DEEP} strokeWidth="0.8" strokeLinecap="round" opacity=".85">
        <path d="M118 302l-3 -9M121 302l1 -11M124 302l5 -8M300 300l-3 -8M304 300l1 -10M308 300l4 -7M640 296l-3 -9M644 296l1 -11M648 296l4 -8" />
      </g>
      {/* rocks and bamboo in the near right corner, a pine behind them */}
      <Pine x={672} y={302} s={1.05} seed={71} />
      <path
        d="M626 334Q630 316 650 314Q672 310 690 320Q704 328 704 346H620Z"
        fill={`url(#${id('rock')})`}
        stroke={INK}
        strokeWidth="1"
        strokeLinejoin="round"
      />
      <path
        d="M636 330Q650 324 664 330M652 340Q668 334 684 340"
        fill="none"
        stroke={EARTH_DEEP}
        strokeWidth="0.55"
        opacity=".7"
      />
      <path
        d={moss(
          [
            [630, 326],
            [680, 318]
          ],
          14,
          81,
          6
        )}
        fill="none"
        stroke={JADE_DEEP}
        strokeWidth="1.3"
        strokeLinecap="round"
        opacity=".7"
      />
      <Bamboo x={690} y={336} h={110} lean={-8} seed={1} />
      <Bamboo x={698} y={340} h={86} lean={-4} seed={2} />
      <Bamboo x={682} y={338} h={64} lean={-12} seed={3} />
    </svg>
  )
}

/** The scenery and the lights in one fragment, for callers that draw both without a raster slot. */
export function Backdrop(props: BackdropProps): React.JSX.Element {
  return (
    <>
      <Scenery />
      <Lights {...props} />
    </>
  )
}
