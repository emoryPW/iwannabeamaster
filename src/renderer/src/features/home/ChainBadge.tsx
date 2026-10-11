// The chain emblem with its Rest Token bedrolls (skin parts) (PLAN 2.4, 8.1). Bedrolls are absent while `RULES.restTokens.enabled` is false.
import { useTranslation } from 'react-i18next'
import type { HeaderView } from '@shared/views'
import { flameLevel } from '@renderer/visuals/flame'
import { RestTokens, StreakEmblem } from '@renderer/skins/parts'

export interface ChainBadgeProps {
  header: HeaderView
  /** @deprecated The skin part owns the drawing size. */
  size?: number
  /** Show the pips next to the flame (the header does; Home lists them on their own line). */
  pips?: boolean
  /** Alias of `pips`. */
  showPips?: boolean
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

export function ChainBadge({
  header,
  pips = true,
  showPips = pips
}: ChainBadgeProps): React.JSX.Element {
  const { t } = useTranslation('home')
  const tokens = showPips ? header.tokens : undefined
  return (
    <div data-testid="chain-badge" className="contents">
      <span data-testid="chain-days" className="contents">
        <StreakEmblem
          days={header.chain}
          best={header.best}
          flameLevel={flameLevel(header.chain)}
          size="hud"
          labels={{
            days:
              header.chain === 0
                ? t('home.chain.none')
                : t('home.chain.days', { count: header.chain }),
            // Best shows in the HUD use only; the Home panel prints its own line.
            best: showPips && header.best > 0 ? t('home.chain.best', { count: header.best }) : null,
            flame: t('home.chain.flame', { count: header.chain })
          }}
        />
      </span>
      {tokens ? (
        <RestTokens
          count={tokens.count}
          cap={tokens.cap}
          size="hud"
          label={t('home.tokens.summary', { count: tokens.count, cap: tokens.cap })}
        />
      ) : null}
    </div>
  )
}
