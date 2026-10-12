// The card-album shell grid (SKINS.md section 6): HUD row on top, the menu column on the left, `main` in the middle
// and the timer bar with the goal cells below, on the green felt. Lives outside `parts/` because
// it reads the data layer (the practice day of the Today window); `parts/ShellFrame.tsx` only forwards to it.
import { useEffect, useMemo, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { usePrefs, useToday } from '@renderer/data'
import { FrameLayoutContext } from '../../FrameLayout'
import { Panel } from '../../parts'
import type { ShellFrameProps } from '../../types'
import { GoalChips } from './GoalChips'
import { HudRow, TodayWindow } from './HudWindows'
import { useFrameVars, useCaLayout } from './useFrameVars'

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
  const { tier, short } = useCaLayout()
  useFrameVars(tier, short)
  const day = useToday()
  const [prefs] = usePrefs()
  const quiet = prefs.quiet
  const { t } = useTranslation('hud')
  // Quiet withholds the skin's reward, detail and selection motion: the CSS gates on html[data-ca-quiet].
  useEffect(() => {
    const root = document.documentElement
    if (quiet) root.setAttribute('data-ca-quiet', '')
    else root.removeAttribute('data-ca-quiet')
    return () => root.removeAttribute('data-ca-quiet')
  }, [quiet])
  const main = useRef<HTMLElement>(null)
  const [railStatusTarget, setRailStatusTarget] = useState<HTMLElement | null>(null)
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
        className={`ca-shell ca-shell--${tier}`}
        data-testid="ca-shell"
        data-layout={tier}
        data-short={short ? '' : undefined}
      >
        <button
          type="button"
          className="ca-skip"
          data-testid="skip-main"
          onClick={() => main.current?.focus()}
        >
          {skipLabel}
        </button>
        <aside className="ca-side" aria-label={t('menu.title')}>
          <Panel
            as="div"
            level="none"
            win="menu"
            className="ca-menu"
            testId="menu-window"
            title={t('menu.title')}
          >
            <div className="ca-menu-nav">{nav}</div>
          </Panel>
          {!short && hud ? <TodayWindow today={hud.today} day={day} /> : null}
        </aside>
        <header className="ca-header" data-testid="app-header">
          <h1 className="sr-only">{title}</h1>
          <div className="ca-hud" data-testid="hud">
            {hud ? <HudRow hud={hud} tier={tier} /> : null}
            {status}
          </div>
          {celebrations}
          <div className="ca-bar">
            {timer}
            {goals}
          </div>
        </header>
        <main ref={main} id="main" tabIndex={-1} className="ca-main">
          {children}
        </main>
      </div>
      {overlays}
    </FrameLayoutContext.Provider>
  )
}
