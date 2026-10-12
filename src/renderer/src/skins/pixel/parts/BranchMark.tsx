// Pixel BranchMark: `chip` is an 8 x 8 coloured shape, `row` a 20 x 20 skill icon on the biome pattern.
import { biomeOf } from '@core/views/questLists'
import type { IconName } from '@shared/iconNames'
import type { BranchMarkProps } from '../../types'
import { PixelSprite } from '../../_kit/PixelSprite'
import { swatchGrid } from '../fog/FogLegend'
import { toPaths, type ToneRuns } from '../../_kit/icons'
import { nav } from '../icons.generated/nav'
import { MARK_ICONS } from '../sprites/icons.marks'

const SHAPES = ['circle', 'square', 'triangle', 'diamond', 'plus', 'star', 'cross', 'bars'] as const
const SKILLS = [
  'skill.math',
  'skill.code',
  'skill.ml',
  'skill.stack',
  'skill.data',
  'skill.research'
] as const

/** Runs of the 8 x 8 swatch of a shape (hand matrices, no icon-registry glob) or a 20 x 20 skill icon. */
const swatchRuns = (shape: string): ToneRuns | undefined => {
  const m = MARK_ICONS[`swatch.${shape}@8`]
  return m ? toPaths(m) : undefined
}
const skillRuns = (name: IconName): ToneRuns | undefined => nav[`${name}@20`]

/** Shape name of a branch: none without a colour, else one of eight by palette slot. */
export function shapeOf(index: number, color: string | null): string {
  return color === null ? 'none' : SHAPES[biomeOf(index, color)]
}

function Runs({
  runs,
  size,
  color
}: {
  runs: ToneRuns
  size: number
  color?: string
}): React.JSX.Element {
  const tint = color
    ? ({
        '--pq-ui-hi': `color-mix(in srgb, ${color} 55%, white)`,
        '--pq-ui-base': color,
        '--pq-ui-shade': `color-mix(in srgb, ${color} 60%, black)`
      } as React.CSSProperties)
    : undefined
  return (
    <svg
      viewBox={`0 0 ${String(size)} ${String(size)}`}
      shapeRendering="crispEdges"
      aria-hidden="true"
      style={{
        width: `calc(${String(size)} * var(--px))`,
        height: `calc(${String(size)} * var(--px))`,
        ...tint
      }}
    >
      <path d={runs.outline} fill="var(--pq-void)" />
      <path d={runs.shade} fill="var(--pq-ui-shade)" />
      <path d={runs.base} fill="var(--pq-ui-base)" />
      <path d={runs.hi} fill="var(--pq-ui-hi)" />
    </svg>
  )
}

function BranchMark({ branch, size = 'chip', icon }: BranchMarkProps): React.JSX.Element {
  if (size === 'row') {
    const name: IconName = icon ?? SKILLS[((branch.index % 6) + 6) % 6]
    const runs = skillRuns(name)
    const tile = swatchGrid(
      branch.color === null ? 'baseline' : biomeOf(branch.index, branch.color)
    )
    return (
      <span className="pq-branch pq-branch-row" data-shape={shapeOf(branch.index, branch.color)}>
        <PixelSprite
          grid={Array.from({ length: 20 }, (_, y) => tile[y % 8].repeat(3).slice(0, 20))}
        />
        {runs ? <Runs runs={runs} size={20} /> : null}
        <span className="sr-only">{branch.title}</span>
      </span>
    )
  }
  const shape = shapeOf(branch.index, branch.color)
  const runs = swatchRuns(shape)
  return (
    <span className="pq-branch pq-branch-chip" data-shape={shape}>
      {runs ? <Runs runs={runs} size={8} color={branch.color ?? undefined} /> : null}
      <span>{branch.title}</span>
    </span>
  )
}

export const part = { name: 'BranchMark', component: BranchMark }
