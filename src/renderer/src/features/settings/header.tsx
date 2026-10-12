// Header slot (PLAN 8.1): the Steam status dot.
import { createPortal } from 'react-dom'
import { useTranslation } from 'react-i18next'
import { Icon, useFrameLayout } from '@renderer/skins'
import { Tooltip } from '@renderer/ui'
import { buildHash } from '@renderer/app/router'
import { useSteamStatus } from '@renderer/data'
import { steamDotState } from './model'

export default function SteamDot(): React.JSX.Element {
  const { t } = useTranslation('settings')
  const { tier, railStatusTarget } = useFrameLayout()
  const state = steamDotState(useSteamStatus())
  const label = t(`settings.steam.dot.${state}`)
  const dot = (
    <Tooltip text={label} placement="auto">
      <a
        href={buildHash('settings')}
        aria-label={label}
        title={label}
        data-testid="steam-dot"
        data-state={state}
        className="inline-flex items-center justify-center"
        style={{ minWidth: 'var(--target)', minHeight: 'var(--target)' }}
      >
        <Icon name={`ui.led.${state}`} />
      </a>
    </Tooltip>
  )
  if (tier === 'compact' && railStatusTarget) {
    return createPortal(dot, railStatusTarget)
  }
  return dot
}
