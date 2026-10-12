// The atlas plate (the vector fallback of the `tabletop.home` ArtSlot): an engraved map on paper over one 700 x 360 box
// (the raster template is 1400 x 720). A hand-drawn coastline with a bay and islands, water-lining in the sea, a mountain
// range with graded contour rings and hachures, highland hatching, two rivers, roads with bridges, a harbour town, a walled
// town with fields, a castle, groves, a compass rose with rhumb lines and a blank scale bar. No words and no numbers: every
// label on the Home is HTML. The lower left of the sheet is open sea on purpose: the live camp inset sits there.
import { stipple, hatch } from '../../_kit/ink'
import {
  CONTOURS,
  COAST_FINE,
  COAST_LINES,
  FIELDS,
  GRATICULE,
  GROVES,
  HIGHLAND,
  HIGHLAND_CONTOURS,
  HUMPS,
  ISLES,
  LAKE,
  LAND,
  PEAKS,
  PLACES,
  RHUMB,
  RIVER_A,
  RIVER_A2,
  RIVER_B,
  RIVER_B2,
  ROAD_1,
  ROAD_2,
  ROAD_3,
  ROAD_4,
  SCALE,
  SEA_CLIP,
  SOUTH_HILLS,
  WAVES
} from './mapGeometry'
import { Bridge, Grove, Rose, Ship } from './MapMarks'
import { MAP_VIEWBOX } from './layout'
import { INK, INK2, OXBLOOD, PAPER_DK, PARCH_LT, SLATE } from './palette'

const f = (n: number): string => String(Math.round(n * 10) / 10)

export function MapArt(): React.JSX.Element {
  return (
    <svg
      className="tt-art-svg"
      viewBox={MAP_VIEWBOX}
      preserveAspectRatio="xMidYMid slice"
      aria-hidden="true"
      focusable="false"
    >
      <defs>
        <clipPath id="tt-map-land">
          <path d={LAND} />
        </clipPath>
        <clipPath id="tt-map-sea">
          <path d={SEA_CLIP} clipRule="evenodd" />
        </clipPath>
        <clipPath id="tt-map-frame">
          <rect x="12" y="12" width="676" height="336" />
        </clipPath>
        <clipPath id="tt-map-highland">
          <path d={HIGHLAND} />
        </clipPath>
        <clipPath id="tt-map-hills">
          <path d={SOUTH_HILLS} />
        </clipPath>
        <radialGradient id="tt-map-vig" cx=".5" cy=".5" r=".75">
          <stop offset=".55" stopColor={PAPER_DK} stopOpacity="0" />
          <stop offset="1" stopColor={PAPER_DK} stopOpacity=".55" />
        </radialGradient>
        <linearGradient id="tt-map-sea-wash" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#BFC8B8" />
          <stop offset="1" stopColor="#D2D5BC" />
        </linearGradient>
      </defs>

      {/* the sheet */}
      <rect width="700" height="360" fill="#EADCBA" />
      <path
        d={stipple({ x: 0, y: 0, w: 700, h: 360 }, { count: 420, r: [0.3, 0.7], seed: 3 })}
        fill="#B79F6C"
        opacity=".35"
      />
      <path
        d={stipple({ x: 0, y: 0, w: 700, h: 360 }, { count: 60, r: [0.9, 1.6], seed: 4 })}
        fill="#B79F6C"
        opacity=".22"
      />

      <g clipPath="url(#tt-map-frame)">
        {/* sea, water-lining that follows the coast, ripples */}
        <g clipPath="url(#tt-map-sea)">
          <rect x="-6" y="-6" width="716" height="372" fill="url(#tt-map-sea-wash)" />
          <g fill="none" stroke={SLATE}>
            {COAST_LINES.map(([dx, w, o]) => (
              <path
                key={dx}
                d={COAST_FINE}
                transform={`translate(${dx} 0)`}
                strokeWidth={w}
                opacity={o}
              />
            ))}
            <path d={WAVES} strokeWidth="0.55" opacity=".45" strokeLinecap="round" />
          </g>
          <path
            d={stipple({ x: 10, y: 10, w: 270, h: 340 }, { count: 160, r: [0.35, 0.8], seed: 9 })}
            fill={SLATE}
            opacity=".32"
          />
        </g>

        {/* islands and ships */}
        {ISLES.map((d, i) => (
          <g key={i}>
            <path
              d={d}
              fill="none"
              stroke={SLATE}
              strokeWidth="0.4"
              opacity=".5"
              transform="translate(-3 0)"
            />
            <path d={d} fill="#EDE0C0" stroke={INK} strokeWidth="0.9" strokeLinejoin="round" />
          </g>
        ))}
        <path
          d={hatch({ x: 64, y: 76, w: 40, h: 16 }, { angle: 70, gap: 2.4, seed: 7 })}
          stroke={INK2}
          strokeWidth="0.4"
          opacity=".5"
        />
        <Ship x={150} y={44} s={0.9} />
        <Ship x={96} y={150} s={0.7} />
        <Ship x={218} y={118} s={0.55} />

        {/* land */}
        <path d={LAND} fill="#EDE0C0" />
        <g clipPath="url(#tt-map-land)">
          <path
            d={stipple({ x: 150, y: 0, w: 560, h: 360 }, { count: 520, r: [0.3, 0.7], seed: 13 })}
            fill={INK2}
            opacity=".22"
          />
          <path
            d={COAST_FINE}
            fill="none"
            stroke={INK2}
            strokeWidth="0.4"
            opacity=".5"
            transform="translate(4 0)"
          />
          <path
            d={COAST_FINE}
            fill="none"
            stroke={INK2}
            strokeWidth="0.4"
            opacity=".35"
            transform="translate(8 0)"
          />

          {/* graded contour rings and hatching */}
          {CONTOURS.map((c, i) => (
            <path key={i} d={c.d} fill="none" stroke={INK2} strokeWidth={c.w} opacity={c.o} />
          ))}
          <path
            d={hatch(
              { x: 380, y: 40, w: 280, h: 110 },
              { angle: 58, gap: 3.6, breakup: 0.5, seed: 17 }
            )}
            stroke={INK2}
            strokeWidth="0.35"
            opacity=".32"
          />
          <g clipPath="url(#tt-map-highland)">
            <path d={HIGHLAND} fill="#E3D3AA" />
            <path
              d={hatch(
                { x: 280, y: 80, w: 130, h: 100 },
                { angle: 62, gap: 3.6, breakup: 0.35, seed: 19 }
              )}
              stroke={INK}
              strokeWidth="0.4"
              opacity=".55"
            />
            <path
              d={hatch(
                { x: 280, y: 80, w: 130, h: 100 },
                { angle: 118, gap: 5, breakup: 0.5, seed: 21 }
              )}
              stroke={INK}
              strokeWidth="0.35"
              opacity=".35"
            />
          </g>
          <path d={HIGHLAND} fill="none" stroke={INK} strokeWidth="0.7" />
          {HIGHLAND_CONTOURS.map((c, i) => (
            <path key={i} d={c.d} fill="none" stroke={INK} strokeWidth={c.w} opacity={c.o} />
          ))}
          <g clipPath="url(#tt-map-hills)">
            <path
              d={hatch(
                { x: 360, y: 280, w: 160, h: 80 },
                { angle: 30, gap: 3, breakup: 0.4, seed: 23 }
              )}
              stroke={INK2}
              strokeWidth="0.35"
              opacity=".4"
            />
          </g>
          <path d={SOUTH_HILLS} fill="none" stroke={INK2} strokeWidth="0.5" opacity=".6" />

          {/* the range */}
          {PEAKS.map((p, i) => (
            <g key={i}>
              <path d={p.fill} fill={PARCH_LT} stroke="none" />
              <path d={p.hach} fill="none" stroke={INK} strokeWidth="0.5" strokeLinecap="round" />
              <path
                d={p.edge}
                fill="none"
                stroke={INK}
                strokeWidth="0.9"
                strokeLinejoin="round"
                strokeLinecap="round"
              />
            </g>
          ))}
          {HUMPS.map((h, i) => (
            <g key={i} fill="none" stroke={INK} strokeLinecap="round">
              <path d={h.edge} strokeWidth="0.7" />
              <path d={h.hach} strokeWidth="0.4" />
            </g>
          ))}

          {/* fields */}
          {FIELDS.map((fl, i) => (
            <g key={i}>
              <rect {...fl.box} fill="#EFE3C4" stroke={INK2} strokeWidth="0.5" />
              <path
                d={hatch(fl.box, {
                  angle: fl.angle,
                  gap: fl.gap,
                  breakup: 0.1,
                  jitter: 0.2,
                  seed: 30 + i
                })}
                stroke={INK2}
                strokeWidth="0.35"
                opacity=".7"
              />
            </g>
          ))}

          {/* groves */}
          {GROVES.map((g, i) => (
            <Grove key={i} list={g} />
          ))}

          {/* rivers: a pale bed under a slate line, so they read as engraved channels */}
          <g fill="none" strokeLinecap="round" strokeLinejoin="round">
            {[RIVER_A, RIVER_A2, RIVER_B, RIVER_B2].map((d, i) => (
              <g key={i}>
                <path d={d} stroke={INK} strokeWidth={i % 2 ? 2.4 : 3.2} />
                <path d={d} stroke="#CBD3C0" strokeWidth={i % 2 ? 1.2 : 1.9} />
                <path d={d} stroke={SLATE} strokeWidth="0.4" opacity=".7" />
              </g>
            ))}
            <path d={LAKE} fill="#CBD3C0" stroke={INK} strokeWidth="1" />
            <path
              d="M505 238h22M512 243h26M518 233h18"
              stroke={SLATE}
              strokeWidth="0.5"
              opacity=".7"
            />
          </g>

          {/* roads */}
          <g fill="none" stroke={INK} strokeLinecap="round">
            <path d={ROAD_1} strokeWidth="0.9" strokeDasharray="4 2.2" />
            <path d={ROAD_2} strokeWidth="0.9" strokeDasharray="4 2.2" />
            <path d={ROAD_3} strokeWidth="0.7" strokeDasharray="2 2.4" />
            <path d={ROAD_4} strokeWidth="0.7" strokeDasharray="2 2.4" />
          </g>
          <Bridge x={440} y={128} a={-20} />
          <Bridge x={578} y={262} a={20} />
          <Bridge x={252} y={158} a={0} />

          {/* places */}
          {PLACES.map((h, k) => (
            <g key={k}>
              <path
                d={h.walls}
                fill={PARCH_LT}
                stroke={INK}
                strokeWidth="0.6"
                strokeLinejoin="round"
              />
              <path
                d={h.roofs}
                fill={OXBLOOD}
                fillOpacity=".78"
                stroke={INK}
                strokeWidth="0.6"
                strokeLinejoin="round"
              />
              <path d={h.lines} fill="none" stroke={INK} strokeWidth="0.45" />
            </g>
          ))}
          {/* castle in the range */}
          <g transform="translate(472 112)" stroke={INK} strokeLinejoin="round">
            <path d="M-9 0v-9h3v-3h3v3h3v-3h3v3h3v-3h3v3h3v12z" fill={PARCH_LT} strokeWidth="0.7" />
            <path d="M-3 0v-5q3-3 6 0v5" fill={INK} strokeWidth="0.5" />
            <path
              d="M-9 -12l3-6 3 6M6 -12l3-6 3 6"
              fill={OXBLOOD}
              fillOpacity=".78"
              strokeWidth="0.6"
            />
          </g>
          {/* a standing-stone ring */}
          <g fill={PARCH_LT} stroke={INK} strokeWidth="0.5">
            {Array.from({ length: 7 }, (_, i) => {
              const a = (i / 7) * Math.PI * 2
              return (
                <rect
                  key={i}
                  x={f(640 + Math.cos(a) * 8 - 1)}
                  y={f(244 + Math.sin(a) * 4 - 2.5)}
                  width="2"
                  height="5"
                />
              )
            })}
          </g>
        </g>

        {/* harbour: jetty and breakwater into the bay */}
        <path
          d="M208 184l-20 4M206 188l-16 4M204 192l-12 3"
          stroke={INK}
          strokeWidth="1"
          strokeLinecap="round"
        />
        <path
          d="M188 176q-8 8 -2 18"
          fill="none"
          stroke={INK}
          strokeWidth="0.8"
          strokeDasharray="1.4 1.6"
        />
        <Ship x={176} y={208} s={0.5} />

        {/* rhumb lines, very faint, over everything */}
        <path d={RHUMB} fill="none" stroke={INK2} strokeWidth="0.3" opacity=".22" />

        <Rose x={604} y={292} r={46} />

        {/* a blank scale bar: alternating bars, no digits */}
        <g transform="translate(262 34)" stroke={INK} strokeWidth="0.7">
          <path d="M0 0h96" />
          {SCALE.map((i) => (
            <rect key={i} x={i * 16} y={-3} width="16" height="3" fill={i % 2 ? PARCH_LT : INK} />
          ))}
          <path d="M0 -5v10M96 -5v10" />
        </g>
        <rect width="700" height="360" fill="url(#tt-map-vig)" />
      </g>

      {/* neatline: a double rule with graticule ticks between */}
      <path d={GRATICULE} stroke={INK} strokeWidth="0.6" />
      <rect x="12" y="12" width="676" height="336" fill="none" stroke={INK} strokeWidth="1.1" />
      <rect x="8" y="8" width="684" height="344" fill="none" stroke={INK} strokeWidth="0.5" />
      <path d="M8 8h6v6H8zM686 8h6v6h-6zM8 346h6v6H8zM686 346h6v6h-6z" fill={INK} />
    </svg>
  )
}
