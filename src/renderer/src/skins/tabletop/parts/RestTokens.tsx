// Tabletop RestTokens: one triangular camp token per slot of the cap. A wax-red tent with an ink door is an available
// token, a dashed empty outline a spent slot; `data-full` says which.
import type { RestTokensProps } from '../../types'
import { INK, INK2, WAX } from '../scene/palette'

function Tent({ full }: { full: boolean }): React.JSX.Element {
  return (
    <svg className="tt-tent" viewBox="0 0 24 24" aria-hidden="true" focusable="false">
      {full ? (
        <>
          <path
            d="M2 21L12 3l10 18z"
            fill={WAX}
            stroke={INK}
            strokeWidth="1.8"
            strokeLinejoin="round"
          />
          <path d="M9 21l3-7 3 7z" fill={INK} />
        </>
      ) : (
        <path
          d="M2 21L12 3l10 18z"
          fill="none"
          stroke={INK2}
          strokeWidth="1.8"
          strokeDasharray="3 2"
          strokeLinejoin="round"
        />
      )}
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
      className="tt-rest"
    >
      {Array.from({ length: cap }, (_, i) => {
        const full = i < count
        return (
          <span
            key={i}
            data-testid="rest-pip"
            data-full={full ? 'true' : 'false'}
            aria-hidden="true"
            className="tt-rest-pip"
          >
            <Tent full={full} />
          </span>
        )
      })}
    </span>
  )
}

export const part = { name: 'RestTokens', component: RestTokens }
