// The chain flame with its Rest Token pips (PLAN 2.4, 8.1). Pips are absent while `RULES.restTokens.enabled` is false.
import { useTranslation } from 'react-i18next'
import type { HeaderView } from '@shared/views'
import { Flame } from '@renderer/visuals'

export interface ChainBadgeProps {
  header: HeaderView
  size?: number
  /** Show the pips next to the flame (the header does; Home lists them on their own line). */
  pips?: boolean
}

export function TokenPips({
  tokens
}: {
  tokens: NonNullable<HeaderView['tokens']>
}): React.JSX.Element {
  const { t } = useTranslation('home')
  return (
    <span
      data-testid="rest-pips"
      role="img"
      aria-label={t('home.tokens.summary', { count: tokens.count, cap: tokens.cap })}
      className="inline-flex items-center gap-1"
    >
      {tokens.pips.map((full, i) => (
        <span
          key={i}
          data-testid="rest-pip"
          data-full={full ? 'true' : 'false'}
          aria-hidden="true"
          className="inline-block h-2.5 w-2.5 rounded-full border border-jade"
          style={{ background: full ? 'var(--jade)' : 'transparent' }}
        />
      ))}
    </span>
  )
}

export function ChainBadge({ header, size = 28, pips = true }: ChainBadgeProps): React.JSX.Element {
  const { t } = useTranslation('home')
  return (
    <div data-testid="chain-badge" className="flex items-center gap-2">
      <Flame
        days={header.chain}
        size={size}
        label={t('home.chain.flame', { count: header.chain })}
      />
      <span className="font-semibold tabular-nums" data-testid="chain-days">
        {t('home.chain.days', { count: header.chain })}
      </span>
      {pips && header.tokens ? <TokenPips tokens={header.tokens} /> : null}
    </div>
  )
}
