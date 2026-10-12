// Fallback RestTokens: one pip per slot of the cap (SK 4.3).
import type { RestTokensProps } from '../types'

function RestTokens({ count, cap, label }: RestTokensProps): React.JSX.Element {
  return (
    <span
      data-testid="rest-pips"
      role="img"
      aria-label={label}
      className="inline-flex items-center gap-1"
    >
      {Array.from({ length: cap }, (_, i) => {
        const full = i < count
        return (
          <span
            key={i}
            data-testid="rest-pip"
            data-full={full ? 'true' : 'false'}
            aria-hidden="true"
            className="inline-block h-2.5 w-2.5 rounded-full border border-jade"
            style={{ background: full ? 'var(--jade)' : 'transparent' }}
          />
        )
      })}
    </span>
  )
}

export const part = { name: 'RestTokens', component: RestTokens }
