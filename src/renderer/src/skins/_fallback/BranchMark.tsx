// Fallback BranchMark: a colour dot (SK 4.3). The title stays the accessible text.
import type { BranchMarkProps } from '../types'

function BranchMark({ branch, size = 'chip' }: BranchMarkProps): React.JSX.Element {
  return (
    <span className="inline-flex items-center gap-1.5">
      <span
        aria-hidden
        className={`inline-block rounded-full border border-line ${size === 'row' ? 'h-3 w-3' : 'h-2.5 w-2.5'}`}
        style={{ backgroundColor: branch.color ?? 'currentColor' }}
      />
      <span>{branch.title}</span>
    </span>
  )
}

export const part = { name: 'BranchMark', component: BranchMark }
