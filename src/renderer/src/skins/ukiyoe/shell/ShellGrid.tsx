// The ukiyoe shell grid (SKINS.md section 6): HUD row on top, the menu column on the left, `main` in the middle
// and the timer bar with the goal cells below, over the multicolour block strip. Lives outside `parts/` because
// it reads the data layer (the practice day of the Today window); `parts/ShellFrame.tsx` only forwards to it.
import { useEffect, useMemo, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { usePrefs, useToday } from '@renderer/data'
import { FrameLayoutContext } from '../../FrameLayout'
import { Panel } from '../../parts'
import type { ShellFrameProps } from '../../types'
import { GoalChips } from './GoalChips'
import { HudRow, TodayWindow } from './HudWindows'
import { useFrameVars, useUkLayout } from './useFrameVars'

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
  const { tier, short } = useUkLayout()
  useFrameVars(tier, short)
  const day = useToday()
  const [prefs] = usePrefs()
  const quiet = prefs.quiet
  const { t } = useTranslation('hud')
  const main = useRef<HTMLElement>(null)
  const [railStatusTarget, setRailStatusTarget] = useState<HTMLElement | null>(null)
  useEffect(() => {
    const root = document.documentElement
    if (quiet) root.setAttribute('data-uk-quiet', '')
    else root.removeAttribute('data-uk-quiet')
    return () => root.removeAttribute('data-uk-quiet')
  }, [quiet])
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
      <div
        className={`uk-shell uk-shell--${tier}`}
        data-testid="uk-shell"
        data-layout={tier}
        data-short={short ? '' : undefined}
      >
        <button
          type="button"
          className="uk-skip"
          data-testid="skip-main"
          onClick={() => main.current?.focus()}
        >
          {skipLabel}
        </button>
        <aside className="uk-side" aria-label={t('menu.title')}>
          <Panel
            as="div"
            level="none"
            win="menu"
            className="uk-menu"
            testId="menu-window"
            title={t('menu.title')}
          >
            <div className="uk-menu-nav">{nav}</div>
          </Panel>
          {!short && hud ? <TodayWindow today={hud.today} day={day} /> : null}
        </aside>
        <header className="uk-header" data-testid="app-header">
          <h1 className="sr-only">{title}</h1>
          <div className="uk-hud" data-testid="hud">
            {hud ? <HudRow hud={hud} tier={tier} /> : null}
            {status}
          </div>
          {celebrations}
          <div className="uk-bar">
            {timer}
            {goals}
          </div>
        </header>
        <main ref={main} id="main" tabIndex={-1} className="uk-main">
          {children}
        </main>
      </div>
      {overlays}
    </FrameLayoutContext.Provider>
  )
}
