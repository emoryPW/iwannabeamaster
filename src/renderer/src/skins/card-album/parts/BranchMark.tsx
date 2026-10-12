// Card Album BranchMark: a candy chip (the goal colour with its sticker shape), then the title.
// A skill row also carries the skill glyph (by goal index) inside the chip.
// The title stays the accessible text (sr-only in a skill row, which prints its own name); the chip is decoration
// (the shape also tells goals apart without colour).
import { Swatch } from '../charts/Swatch'
import { branchSlot } from '../charts/stickers'
import type { BranchMarkProps } from '../../types'
import type { IconName } from '@shared/iconNames'
import { Icon } from '../../parts'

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
    <span className={`pq-branch cac-branch ${row ? 'cac-branch-row' : 'cac-branch-chip'}`}>
      {branch.color === null ? (
        <span aria-hidden="true" className="cac-branch-none" />
      ) : (
        <Swatch slot={branchSlot(branch)} className="cac-branch-swatch" />
      )}
      {row ? (
        <span className="cac-branch-glyph" aria-hidden="true">
          <Icon name={glyph} size={14} />
        </span>
      ) : null}
      <span className={row ? 'sr-only' : undefined}>{branch.title}</span>
    </span>
  )
}

export const part = { name: 'BranchMark', component: BranchMark }
