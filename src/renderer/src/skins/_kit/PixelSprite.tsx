// PixelSprite: renders a Grid as an SVG with one <path> per palette colour.
// Colours use CSS variables so a skin or theme change needs no redraw.
import { memo } from 'react'
import { RAMP_PREFIX, RAMP_TONE_VAR, SPRITE_VAR, type RampId } from './palette'
import { type Grid, gridWidth, memoRunsOf } from './sprite'

export interface PixelSpriteProps {
  /** The sprite grid (rows of palette letters). */
  grid: Grid
  /** Accessible label; when set the SVG has role="img" and a <title>. */
  label?: string
  /**
   * Ramp to use for h/l/b/s letters. Required when the grid contains
   * ramp letters; without it they throw.
   */
  ramp?: RampId
  /** Extra CSS class. */
  className?: string
  /** Extra inline styles. */
  style?: React.CSSProperties
  /** Test id. */
  'data-testid'?: string
}

function fillVar(letter: string, ramp: RampId | undefined): string {
  const fixed = SPRITE_VAR[letter]
  if (fixed) return `var(${fixed})`

  const suffix = RAMP_TONE_VAR[letter]
  if (suffix) {
    if (!ramp) {
      throw new Error(`Ramp letter '${letter}' requires a ramp prop (e.g. 't1')`)
    }
    const prefix = RAMP_PREFIX[ramp]
    return `var(${prefix}${suffix})`
  }

  throw new Error(`Unknown sprite letter '${letter}'`)
}

/**
 * Render a pixel grid as a crisp SVG.
 *
 * Width and height are `calc(W * var(--px))` and `calc(H * var(--px))`.
 * Each palette letter becomes one `<path>` with `fill: var(--pq-*)`.
 * Ramp letters (h, l, b, s) require the `ramp` prop.
 */
export const PixelSprite = memo(function PixelSprite(props: PixelSpriteProps) {
  const { grid, label, ramp, className, style, 'data-testid': testId } = props
  const w = gridWidth(grid)
  const h = grid.length
  if (w === 0 || h === 0) return null

  const runs = memoRunsOf(grid)
  const paths: React.JSX.Element[] = []
  for (const [letter, d] of runs) {
    paths.push(<path key={letter} d={d} fill={fillVar(letter, ramp)} />)
  }

  const isLabelled = label != null && label.length > 0
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox={`0 0 ${w} ${h}`}
      shapeRendering="crispEdges"
      style={{
        width: `calc(${w} * var(--px))`,
        height: `calc(${h} * var(--px))`,
        ...style
      }}
      className={className}
      role={isLabelled ? 'img' : undefined}
      aria-hidden={isLabelled ? undefined : true}
      data-testid={testId}
    >
      {isLabelled && <title>{label}</title>}
      {paths}
    </svg>
  )
})
