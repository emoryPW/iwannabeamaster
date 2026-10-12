// Card album RestTokens: one gem token per slot of the cap. A mint cut gem is an available token, a dashed empty
// setting a spent slot; `data-full` says which.
import type { RestTokensProps } from '../../types'
import { Glyph } from '../scene/Glyph'

function RestTokens({ count, cap, size, label }: RestTokensProps): React.JSX.Element {
  return (
    <span
      data-testid="rest-pips"
      data-size={size}
      role="img"
      aria-label={label}
      title={label}
      className="ca-rest"
    >
      {Array.from({ length: cap }, (_, i) => {
        const full = i < count
        return (
          <span
            key={i}
            data-testid="rest-pip"
            data-full={full ? 'true' : 'false'}
            aria-hidden="true"
            className="ca-rest-pip"
          >
            <Glyph name="gem" className="ca-gem" />
          </span>
        )
      })}
    </span>
  )
}

export const part = { name: 'RestTokens', component: RestTokens }
