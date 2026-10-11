// Fallback StreakEmblem: the sentence "7 days, best 24" (SK 4.3).
import type { StreakEmblemProps } from '../types'

function StreakEmblem({ labels }: StreakEmblemProps): React.JSX.Element {
  return (
    <span data-testid="streak-emblem">
      <span data-testid="streak-days">{labels.days}</span>
      {labels.best ? <span data-testid="streak-best">{`, ${labels.best}`}</span> : null}
    </span>
  )
}

export const part = { name: 'StreakEmblem', component: StreakEmblem }
