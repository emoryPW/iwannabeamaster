// Ukiyoe Icon: woodblock-cut line icons, bold ink strokes in currentColor (shapes in ../icon-paths.ts).
// Decorative unless `label` is given. `tier` tints through `data-tier`, set in css/icons.css.
import type { IconProps } from '../../types'
import { ICON_SHAPES } from '../icon-paths'

const warned = new Set<string>()

function Icon({ name, size = 18, tier = 'ui', label }: IconProps): React.JSX.Element | null {
  const shape = ICON_SHAPES[name]
  if (!shape) {
    if (import.meta.env.DEV && !warned.has(name)) {
      warned.add(name)
      console.warn(`Icon: unknown ukiyoe icon "${name}"`)
    }
    return null
  }
  const vb = shape.vb ?? 24
  // Line weight in CSS px: heavier at small sizes, like a cut block (1.6 at 18), between 1.4 and 2.2.
  const sw = (Math.max(1.4, Math.min(2.2, size * 0.09)) * vb) / size
  const a11y = label ? { role: 'img', 'aria-label': label } : { 'aria-hidden': true as const }
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox={`0 0 ${String(vb)} ${String(vb)}`}
      width={size}
      height={size}
      fill="none"
      stroke="currentColor"
      strokeWidth={Number(sw.toFixed(2))}
      strokeLinecap="round"
      strokeLinejoin="round"
      className="uk-icon"
      data-ui="icon"
      data-icon={name}
      data-tier={String(tier)}
      {...a11y}
    >
      {shape.d ? <path d={shape.d} /> : null}
      {shape.solid ? <path d={shape.solid} fill="currentColor" /> : null}
    </svg>
  )
}

export const part = { name: 'Icon', component: Icon }
