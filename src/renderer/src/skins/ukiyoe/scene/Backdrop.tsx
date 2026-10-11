// The teahouse by the seigaiha waves: sky, sun, red Fuji, kasumi bands, sea, boat, shore, pine, teahouse, the lantern
// string (one lantern per chain log), the signpost post and seeded sakura petals. Static: no animation at all.
import { useId } from 'react'
import { LanternArt } from './Lantern'
import { VIEWBOX, VB, SIGN } from './layout'
import { rng, type LanternState } from '../model'
import { INK, INK2, MATSU, OCHRE, PRUS, SAKURA, SAND, SHU, SHUD, WASHI, WASHI3 } from './palette'

export interface BackdropProps {
  seed: number
  lanterns: readonly LanternState[]
  flameLevel: 1 | 2 | 3 | 4
  /** The signpost post (absent for the empty camp). */
  post: boolean
}

/** Sakura petals at seeded places in the sky (7 to 9 of them). */
export function petals(seed: number): { x: number; y: number; r: number }[] {
  const rand = rng(seed + 11)
  const n = 7 + Math.floor(rand() * 3)
  return Array.from({ length: n }, () => ({
    x: Math.round(40 + rand() * 640),
    y: Math.round(-14 + rand() * 210),
    r: Math.round(rand() * 50 - 25)
  }))
}

/** Where lantern i hangs: along a sagging cord across the top of the sky. */
export function lanternSlots(n: number): { x: number; y: number; s: number; cordY: number }[] {
  if (n <= 0) return []
  const pitch = Math.min(26, 640 / n)
  const s = Math.min(0.62, (pitch * 0.76) / 34)
  const x0 = 24
  const span = pitch * n
  const sag = (x: number): number => {
    const t = (x - x0) / Math.max(1, span)
    return -2 + 14 * Math.sin(Math.PI * Math.min(1, Math.max(0, t)))
  }
  return Array.from({ length: n }, (_, i) => {
    const x = x0 + pitch * (i + 0.5)
    return { x, y: sag(x), s, cordY: sag(x) }
  })
}

export function Backdrop({ seed, lanterns, flameLevel, post }: BackdropProps): React.JSX.Element {
  const uid = useId().replace(/[^a-zA-Z0-9]/g, '')
  const sky = `uk-sky-${uid}`
  const sea = `uk-seiga-${uid}`
  const slots = lanternSlots(lanterns.length)
  const cord =
    slots.length > 0
      ? `M16 ${slots[0].cordY - 1} ` +
        slots.map((p) => `L${p.x.toFixed(1)} ${p.cordY.toFixed(1)}`).join(' ') +
        ` L${(slots[slots.length - 1].x + 12).toFixed(1)} ${(slots[slots.length - 1].cordY - 1).toFixed(1)}`
      : ''
  return (
    <svg
      className="uk-scene-art"
      viewBox={VIEWBOX}
      preserveAspectRatio="xMidYMid slice"
      aria-hidden="true"
      focusable="false"
    >
      <defs>
        <linearGradient id={sky} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={SAKURA} />
          <stop offset=".45" stopColor="#F3D9BE" />
          <stop offset=".8" stopColor={WASHI} />
        </linearGradient>
        <pattern id={sea} width="36" height="18" patternUnits="userSpaceOnUse">
          <rect width="36" height="18" fill={PRUS} />
          <g fill="none" stroke={WASHI} strokeWidth="1.3">
            <circle cx="0" cy="18" r="16" />
            <circle cx="0" cy="18" r="11" />
            <circle cx="0" cy="18" r="6" />
            <circle cx="36" cy="18" r="16" />
            <circle cx="36" cy="18" r="11" />
            <circle cx="36" cy="18" r="6" />
            <circle cx="18" cy="9" r="16" />
            <circle cx="18" cy="9" r="11" />
            <circle cx="18" cy="9" r="6" />
          </g>
        </pattern>
      </defs>
      <rect x={VB.x} y={VB.y} width={VB.w} height={VB.h} fill={`url(#${sky})`} />
      <circle cx="590" cy="70" r="34" fill={OCHRE} stroke={INK} strokeWidth="2.5" />
      {/* Fuji */}
      <path
        d="M250 232 L420 78 Q440 66 460 78 L640 232Z"
        fill={SHU}
        stroke={INK}
        strokeWidth="2.5"
        strokeLinejoin="round"
      />
      <path
        d="M388 106 L420 78 Q440 66 460 78 L484 104 L468 98 L458 112 L444 100 L432 114 L418 100 L404 114Z"
        fill="#FFFFFF"
        stroke={INK}
        strokeWidth="2"
        strokeLinejoin="round"
      />
      <path
        d="M300 200 Q330 150 372 128 M560 190 Q530 160 500 134"
        stroke={SHUD}
        strokeWidth="2.5"
        fill="none"
      />
      {/* kasumi bands */}
      <rect
        x="150"
        y="150"
        width="520"
        height="16"
        rx="8"
        fill={WASHI3}
        stroke={OCHRE}
        strokeWidth="1.5"
      />
      <rect
        x="60"
        y="176"
        width="420"
        height="14"
        rx="7"
        fill={WASHI3}
        stroke={SAKURA}
        strokeWidth="1.5"
      />
      <rect
        x="360"
        y="206"
        width="330"
        height="12"
        rx="6"
        fill={WASHI3}
        stroke={OCHRE}
        strokeWidth="1.5"
      />
      <rect x="30" y="128" width="190" height="10" rx="5" fill={OCHRE} opacity=".55" />
      {/* sea */}
      <rect x="0" y="226" width="700" height="114" fill={`url(#${sea})`} />
      <path d="M0 226H700" stroke={INK} strokeWidth="2.5" />
      <g transform="translate(560 244)">
        <path d="M0 0v-30l24 26z" fill={WASHI3} stroke={INK} strokeWidth="2" />
        <path d="M-14 4h46l-6 8h-34z" fill={OCHRE} stroke={INK} strokeWidth="2" />
      </g>
      {/* shore */}
      <path
        d="M0 256 Q120 236 250 258 T470 290 Q500 340 480 340 H0Z"
        fill={MATSU}
        stroke={INK}
        strokeWidth="2.5"
      />
      <path
        d="M0 290 Q130 270 260 296 T470 322 L480 340 H0Z"
        fill={SAND}
        stroke={INK}
        strokeWidth="2"
      />
      <path d="M60 318 Q200 296 330 318" stroke={OCHRE} strokeWidth="2" fill="none" />
      {/* pine */}
      <g transform="translate(34 262)">
        <path d="M0 0 C-4-40 8-70 2-100" stroke={INK} strokeWidth="6" fill="none" />
        <path
          d="M-34 -78q34-26 70-6q-10 14-35 10q-20-10-35-4zM-30 -52q30-20 60-4q-8 12-30 8q-18-8-30-4z"
          fill={MATSU}
          stroke={INK}
          strokeWidth="2.4"
          strokeLinejoin="round"
        />
      </g>
      {/* teahouse */}
      <g transform="translate(96 214)">
        <rect x="10" y="24" width="150" height="58" fill={WASHI3} stroke={INK} strokeWidth="2.5" />
        <path
          d="M-10 26 L85 -8 L180 26 Q85 14 -10 26Z"
          fill={INK2}
          stroke={INK}
          strokeWidth="2.5"
          strokeLinejoin="round"
        />
        <path d="M-10 26 Q85 14 180 26" fill="none" stroke={OCHRE} strokeWidth="2" />
        <path d="M22 36h42v46H22z" fill={WASHI} stroke={INK} strokeWidth="2" />
        <path d="M43 36v46M22 59h42" stroke={INK2} strokeWidth="1.4" />
        <path d="M78 30h76v36H78z" fill={SHU} stroke={INK} strokeWidth="2" />
        <path d="M86 44v26M104 44v26M122 44v26M140 44v26" stroke={INK} strokeWidth="2" />
        <circle cx="116" cy="55" r="9" fill="#FFFFFF" stroke={INK} strokeWidth="1.6" />
        <rect x="111.5" y="50.5" width="9" height="9" fill={SHUD} />
      </g>
      {/* signpost post: the plate is HTML */}
      {post ? (
        <g transform={`translate(${SIGN.x} ${SIGN.foot})`}>
          <path d="M0 0V-76" stroke={INK} strokeWidth="5" />
          <path d="M-9 0h18" stroke={INK} strokeWidth="3" strokeLinecap="round" />
        </g>
      ) : null}
      {/* sakura petals */}
      <g fill={SAKURA} stroke={SHUD} strokeWidth="1">
        {petals(seed).map((p, i) => (
          <path
            key={i}
            d="M0 0q6-6 10 0q-4 8-10 0z"
            transform={`translate(${p.x} ${p.y}) rotate(${p.r})`}
          />
        ))}
      </g>
      {/* the lantern string: one per log of the chain */}
      {slots.length > 0 ? (
        <g data-testid="camp-lanterns" data-count={slots.length}>
          <path d={cord} fill="none" stroke={INK} strokeWidth="2" strokeLinejoin="round" />
          {slots.map((p, i) => (
            <g
              key={i}
              transform={`translate(${(p.x - 17 * p.s).toFixed(1)} ${p.y.toFixed(1)}) scale(${p.s.toFixed(3)})`}
            >
              <LanternArt state={lanterns[i]} level={flameLevel} />
            </g>
          ))}
        </g>
      ) : null}
    </svg>
  )
}
