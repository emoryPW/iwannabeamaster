// Card Album Icon: rounded line icons (shapes in ../shell/icon-paths.ts). The navigation, skill, class, glyph and set
// names sit on a candy tile with an ink edge, like a sticker on a card; the other names are bare ink lines.
// Decorative unless `label` is given. `tier` tints through `data-tier`, set in css/icons.css.
import type { IconProps } from '../../types'
import { ICON_SHAPES, tileOf } from '../shell/icon-paths'

const warned = new Set<string>()

/** The glyph is drawn at this share of the tile. */
const GLYPH = 0.68

function Icon({ name, size = 18, tier = 'ui', label }: IconProps): React.JSX.Element | null {
  const shape = ICON_SHAPES[name]
  if (!shape) {
    if (import.meta.env.DEV && !warned.has(name)) {
      warned.add(name)
      console.warn(`Icon: unknown card-album icon "${name}"`)
    }
    return null
  }
  const vb = shape.vb ?? 24
  const candy = tileOf(name)
  // The glyph shrinks inside a tile; bare contexts (buttons) reset that scale in css/icons.css.
  const k = candy ? GLYPH : 1
  // Line weight in CSS px: heavier at small sizes, between 1.5 and 2.3.
  const sw = (Math.max(1.5, Math.min(2.3, size * 0.1)) * vb) / size / k
  const a11y = label ? { role: 'img', 'aria-label': label } : { 'aria-hidden': true as const }
  const off = (vb * (1 - k)) / 2
  const glyph = (
    <g
      className="ca-glyph"
      fill="none"
      stroke="currentColor"
      strokeWidth={Number(sw.toFixed(2))}
      strokeLinecap="round"
      strokeLinejoin="round"
      transform={
        candy ? `translate(${off.toFixed(2)} ${off.toFixed(2)}) scale(${String(k)})` : undefined
      }
    >
      {shape.d ? <path d={shape.d} /> : null}
      {shape.solid ? <path d={shape.solid} fill="currentColor" /> : null}
    </g>
  )
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox={`0 0 ${String(vb)} ${String(vb)}`}
      width={size}
      height={size}
      className="ca-icon"
      data-ui="icon"
      data-icon={name}
      data-tier={String(tier)}
      data-tiled={candy ?? undefined}
      {...a11y}
    >
      {candy ? <rect className="ca-tile" x="1" y="1" width="22" height="22" rx="6" /> : null}
      {glyph}
    </svg>
  )
}

export const part = { name: 'Icon', component: Icon }
