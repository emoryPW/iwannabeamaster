// Header slot (PLAN 8.1): the Steam status dot.
import { useTranslation } from 'react-i18next'
import { buildHash } from '@renderer/app/router'
import { useSteamStatus } from '@renderer/data'
import { steamDotState, type SteamDotState } from './model'

const COLOR: Record<SteamDotState, string> = {
  ok: 'bg-jade',
  mock: 'bg-ink-soft',
  down: 'bg-danger'
}

export default function SteamDot(): React.JSX.Element {
  const { t } = useTranslation('settings')
  const state = steamDotState(useSteamStatus())
  const label = t(`settings.steam.dot.${state}`)
  return (
    <a
      href={buildHash('settings')}
      aria-label={label}
      title={label}
      data-testid="steam-dot"
      data-state={state}
      className="inline-flex h-6 w-6 items-center justify-center rounded-full"
    >
      <span aria-hidden="true" className={`h-2.5 w-2.5 rounded-full ${COLOR[state]}`} />
    </a>
  )
}
