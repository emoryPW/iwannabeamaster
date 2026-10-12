// Tabletop BranchMark: a colour chip cut like a floor tile (the goal colour with its floor pattern), then the title.
// The title stays the accessible text (sr-only in a skill row, which prints its own name); the chip is decoration
// (the pattern also tells goals apart without colour). The pq-branch class lets the ported card rules hide the
// duplicate title.
import { Swatch } from '../charts/Swatch'
import { branchSlot } from '../charts/floor'
import type { BranchMarkProps } from '../../types'

function BranchMark({ branch, size = 'chip' }: BranchMarkProps): React.JSX.Element {
  const row = size === 'row'
  return (
    <span className={`pq-branch ttc-branch ${row ? 'ttc-branch-row' : 'ttc-branch-chip'}`}>
      {branch.color === null ? (
        <span aria-hidden="true" className="ttc-branch-none" />
      ) : (
        <Swatch slot={branchSlot(branch)} className="ttc-branch-swatch" />
      )}
      <span className={row ? 'sr-only' : undefined}>{branch.title}</span>
    </span>
  )
}

export const part = { name: 'BranchMark', component: BranchMark }
