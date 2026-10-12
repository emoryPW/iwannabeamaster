// Pixel Icon: generated or hand tone runs tinted by a tier ramp (DS 6; Appendix B).
import type { IconSize } from '@shared/iconNames'
import { ICON_REFS } from '../../_kit/icons'
import type { IconProps } from '../../types'
import { iconRuns } from '../icons'

const warned = new Set<string>()

/** The size declared by the icon closest to `size` (ties go to the larger). */
export function nearestOf(sizes: readonly number[], size: number): IconSize {
  let best = sizes[0]
  for (const s of sizes) {
    const d = Math.abs(s - size)
    const bd = Math.abs(best - size)
    if (d < bd || (d === bd && s > best)) best = s
  }
  return best as IconSize
}

function rampPrefix(tier: IconProps['tier']): string {
  if (tier === 'done') return '--pq-green'
  if (tier === undefined || tier === 'ui') return '--pq-ui'
  return `--pq-t${String(tier)}`
}

function Icon({ name, size = 16, tier = 'ui', label }: IconProps): React.JSX.Element | null {
  const sizes = (ICON_REFS as Record<string, { sizes: readonly number[] } | undefined>)[name]?.sizes
  const n = sizes?.length ? nearestOf(sizes, size) : undefined
  const runs = n === undefined ? null : iconRuns(name, n)
  if (!runs) {
    if (import.meta.env.DEV && !warned.has(name)) {
      warned.add(name)
      console.warn(`Icon: unknown pixel icon "${name}"`)
    }
    return null
  }
  const p = rampPrefix(tier)
  const a11y = label ? { role: 'img', 'aria-label': label } : { 'aria-hidden': true as const }
  const style = {
    width: `calc(${String(n)} * var(--px))`,
    height: `calc(${String(n)} * var(--px))`,
    '--ic-hi': `var(${p}-hi)`,
    '--ic-lt': `var(${p}-lt)`,
    '--ic-base': `var(${p}-base)`
  } as React.CSSProperties
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox={`0 0 ${String(n)} ${String(n)}`}
      shapeRendering="crispEdges"
      className="pq-icon"
      data-ui="icon"
      data-icon={name}
      data-size={n}
      data-tier={String(tier)}
      style={style}
      {...a11y}
    >
      {runs.outline ? <path d={runs.outline} fill="var(--pq-void)" /> : null}
      {runs.shade ? <path d={runs.shade} fill="var(--ic-base)" /> : null}
      {runs.base ? <path d={runs.base} fill="var(--ic-lt)" /> : null}
      {runs.hi ? <path d={runs.hi} fill="var(--ic-hi)" /> : null}
    </svg>
  )
}

export const part = { name: 'Icon', component: Icon }
