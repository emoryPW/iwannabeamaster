// Ukiyo-e BranchMark: a colour chip cut like a woodblock tile (the goal colour with its pattern), then the title.
// A row also carries the skill glyph (by goal index, as the pixel skin) on a washi plate over the tile.
// The title stays the accessible text (sr-only in a skill row, which prints its own name); the chip is decoration (the pattern also tells goals apart without colour).
import { Swatch } from '../charts/Swatch'
import { branchSlot } from '../charts/woodblock'
import type { BranchMarkProps } from '../../types'
import type { IconName } from '@shared/iconNames'
import { part as iconPart } from './Icon'

const Icon = iconPart.component
const SKILLS: readonly IconName[] = [
  'skill.math',
  'skill.code',
  'skill.ml',
  'skill.stack',
  'skill.data',
  'skill.research'
]

function BranchMark({ branch, size = 'chip', icon }: BranchMarkProps): React.JSX.Element {
  const row = size === 'row'
  const glyph: IconName = icon ?? SKILLS[((branch.index % 6) + 6) % 6]
  return (
    <span className={`pq-branch ukc-branch ${row ? 'ukc-branch-row' : 'ukc-branch-chip'}`}>
      {branch.color === null ? (
        <span aria-hidden="true" className="ukc-branch-none" />
      ) : (
        <Swatch slot={branchSlot(branch)} className="ukc-branch-swatch" />
      )}
      {row ? (
        <span className="ukc-branch-glyph" aria-hidden="true">
          <Icon name={glyph} size={16} />
        </span>
      ) : null}
      <span className={row ? 'sr-only' : undefined}>{branch.title}</span>
    </span>
  )
}

export const part = { name: 'BranchMark', component: BranchMark }
