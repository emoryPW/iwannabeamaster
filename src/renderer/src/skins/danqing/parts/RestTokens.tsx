// Danqing RestTokens: one token per slot of the cap, drawn like the double-gourd jade pendants of the mockup. A gilt-bronze
// token with a cinnabar bead is an available one, a dashed empty outline a slot not earned; `data-full` says which.
import type { RestTokensProps } from '../../types'
import { CIN_FILL, DIM, GILT, GILT_LIGHT } from '../scene/palette'

const TOKEN = 'M0 3C8 3 9 11 5 14C9 17 8 25 0 25C-8 25 -9 17 -5 14C-9 11 -8 3 0 3Z'

function Token({ full }: { full: boolean }): React.JSX.Element {
  return (
    <svg className="dq-token" viewBox="-10 1 20 26" aria-hidden="true" focusable="false">
      <path
        d={TOKEN}
        fill={full ? GILT : 'none'}
        stroke={full ? GILT_LIGHT : DIM}
        strokeWidth="1.6"
        strokeDasharray={full ? undefined : '3 2'}
      />
      {full ? <circle cx="0" cy="14" r="3" fill={CIN_FILL} /> : null}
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
      className="dq-rest"
    >
      {Array.from({ length: cap }, (_, i) => {
        const full = i < count
        return (
          <span
            key={i}
            data-testid="rest-pip"
            data-full={full ? 'true' : 'false'}
            aria-hidden="true"
            className="dq-rest-pip"
          >
            <Token full={full} />
          </span>
        )
      })}
    </span>
  )
}

export const part = { name: 'RestTokens', component: RestTokens }
