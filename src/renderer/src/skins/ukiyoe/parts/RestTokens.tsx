// Ukiyo-e RestTokens: one round hanko seal per slot of the cap. An inked ochre seal is an available token,
// a dashed empty impression a spent slot; `data-full` says which.
import type { RestTokensProps } from '../../types'
import { INK, INK2, OCHRE, WASHI2, WASHI3 } from '../scene/palette'

function Seal({ full }: { full: boolean }): React.JSX.Element {
  return (
    <svg className="uk-hanko" viewBox="0 0 24 24" aria-hidden="true" focusable="false">
      <circle
        cx="12"
        cy="12"
        r="10"
        fill={full ? OCHRE : WASHI2}
        stroke={full ? INK : INK2}
        strokeWidth="2"
        strokeDasharray={full ? undefined : '3 3'}
      />
      <rect
        x="9"
        y="9"
        width="6"
        height="6"
        fill={full ? WASHI3 : 'none'}
        stroke={full ? INK : INK2}
        strokeWidth="1.6"
      />
    </svg>
  )
}

function RestTokens({ count, cap, size, label }: RestTokensProps): React.JSX.Element {
  return (
    <span
      data-testid="rest-pips"
      data-size={size}
      role="img"
      aria-label={label}
      title={label}
      className="uk-rest"
    >
      {Array.from({ length: cap }, (_, i) => {
        const full = i < count
        return (
          <span
            key={i}
            data-testid="rest-pip"
            data-full={full ? 'true' : 'false'}
            aria-hidden="true"
            className="uk-rest-pip"
          >
            <Seal full={full} />
          </span>
        )
      })}
    </span>
  )
}

export const part = { name: 'RestTokens', component: RestTokens }
