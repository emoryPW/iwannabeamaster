// Danqing BranchMark: a colour chip like a small lacquer inlay (the goal colour with its caisson motif), then the title.
// A row also carries the skill glyph (by goal index, as the pixel skin) on a lacquer plate over the chip.
// The title stays the accessible text (sr-only in a skill row, which prints its own name); the chip is decoration (the pattern also tells goals apart without colour).
import { Swatch } from '../charts/Swatch'
import { branchSlot } from '../charts/lattice'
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
    <span className={`pq-branch dqc-branch ${row ? 'dqc-branch-row' : 'dqc-branch-chip'}`}>
      {branch.color === null ? (
        <span aria-hidden="true" className="dqc-branch-none" />
      ) : (
        <Swatch slot={branchSlot(branch)} className="dqc-branch-swatch" />
      )}
      {row ? (
        <span className="dqc-branch-glyph" aria-hidden="true">
          <Icon name={glyph} size={16} />
        </span>
      ) : null}
      <span className={row ? 'sr-only' : undefined}>{branch.title}</span>
    </span>
  )
}

export const part = { name: 'BranchMark', component: BranchMark }
