// The pixel shell grid (scr/shell 1, 2.1, 2.5, 2.6, 4): stage, HUD row, menu column, `main` and the
// bottom bar zone, placed from the frame variables of `useFrameVars`. Lives outside `parts/` so it
// may read the data layer (the practice day of the Today window).
import { useMemo, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useToday } from '@renderer/data'
import { FrameLayoutContext } from '../../FrameLayout'
import type { ShellFrameProps } from '../../types'
import { GoalChips } from './GoalChips'
import { HudRow } from './HudRow'
import { Menu } from './Menu'
import { StarBackdrop } from './Stage'
import { TodayWindow } from './TodayWindow'
import { useFrameVars, useLayoutTier } from './useFrameVars'

export function ShellGrid({
  title,
  hud,
  nav,
  timer,
  celebrations,
  status,
  overlays,
  skipLabel,
  children
}: ShellFrameProps): React.JSX.Element {
  const { tier, short } = useLayoutTier()
  useFrameVars(tier, short)
  const day = useToday()
  const { t } = useTranslation('hud')
  const main = useRef<HTMLElement>(null)
  const [railStatusTarget, setRailStatusTarget] = useState<HTMLElement | null>(null)
  const small = tier === 'compact' || tier === 'tight'
  const goals = useMemo(
    () => <GoalChips goals={hud?.goals ?? null} hero={hud?.hero ?? null} />,
    [hud?.goals, hud?.hero]
  )
  const frameLayout = useMemo(
    () => ({ tier, short, goals, railStatusTarget, setRailStatusTarget }),
    [tier, short, goals, railStatusTarget]
  )
  return (
    <FrameLayoutContext.Provider value={frameLayout}>
      <StarBackdrop />
      <div
        className={`pq-shell pq-shell--${tier}`}
        data-testid="pq-shell"
        data-layout={tier}
        data-short={short ? '' : undefined}
      >
        <div className="pq-stage">
          <button
            type="button"
            className="pq-skip"
            data-testid="skip-main"
            onClick={() => main.current?.focus()}
          >
            {skipLabel}
          </button>
          <aside className="pq-side" aria-label={t('menu.title')}>
            <Menu nav={nav} />
            {tier === 'full' && !short && hud ? <TodayWindow today={hud.today} day={day} /> : null}
          </aside>
          <header className="pq-header" data-testid="app-header">
            <h1 className="sr-only">{title}</h1>
            <div className="pq-hud" data-testid="hud">
              {hud ? (
                <HudRow hud={hud} tier={tier === 'full' ? 'full' : 'medium'} compact={small} />
              ) : null}
              {status}
            </div>
            {celebrations}
            {timer}
            {!small ? goals : null}
          </header>
          <main ref={main} id="main" tabIndex={-1} className="pq-main">
            {children}
          </main>
        </div>
        {overlays}
      </div>
    </FrameLayoutContext.Provider>
  )
}
