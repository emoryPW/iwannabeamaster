// Card Album BranchMark: a candy chip (the goal colour with its sticker shape), then the title.
// The title stays the accessible text (sr-only in a skill row, which prints its own name); the chip is decoration
// (the shape also tells goals apart without colour).
import { Swatch } from '../charts/Swatch'
import { branchSlot } from '../charts/stickers'
import type { BranchMarkProps } from '../../types'

function BranchMark({ branch, size = 'chip' }: BranchMarkProps): React.JSX.Element {
  const row = size === 'row'
  return (
    <span className={`pq-branch cac-branch ${row ? 'cac-branch-row' : 'cac-branch-chip'}`}>
      {branch.color === null ? (
        <span aria-hidden="true" className="cac-branch-none" />
      ) : (
        <Swatch slot={branchSlot(branch)} className="cac-branch-swatch" />
      )}
      <span className={row ? 'sr-only' : undefined}>{branch.title}</span>
    </span>
  )
}

export const part = { name: 'BranchMark', component: BranchMark }
