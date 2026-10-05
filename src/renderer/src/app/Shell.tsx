import {
  CalendarDays,
  ChartColumn,
  Flag,
  House,
  ScrollText,
  Settings,
  Sprout,
  Trophy
} from 'lucide-react'
import type { ComponentType } from 'react'
import { useTranslation } from 'react-i18next'
import { CelebrationHost } from '@renderer/features/celebrations/CelebrationHost'
import { TimerBar } from '@renderer/features/timer/TimerBar'
import { ErrorBoundary } from '@renderer/ui/ErrorBoundary'
import { DialogHosts, HeaderSlots, type SlotModules } from './hosts'
import { buildHash, useRoute, type Router } from './router'

export const NAV_ITEMS = [
  { route: 'home', Icon: House },
  { route: 'plan', Icon: CalendarDays },
  { route: 'masteries', Icon: Sprout },
  { route: 'achievements', Icon: Trophy },
  { route: 'stats', Icon: ChartColumn },
  { route: 'benchmarks', Icon: Flag },
  { route: 'log', Icon: ScrollText },
  { route: 'settings', Icon: Settings }
] as const satisfies readonly { route: string; Icon: ComponentType<{ size?: number }> }[]

function Sidebar(): React.JSX.Element {
  const { t } = useTranslation(['common', 'nav'])
  const current = useRoute()
  // A mastery page belongs to the Masteries entry.
  const active = current.name === 'mastery' ? 'masteries' : current.name
  return (
    <aside className="flex w-52 shrink-0 flex-col gap-4 border-r border-line bg-paper-raised p-3">
      <h1 className="px-2 pt-1 text-base font-semibold">{t('common:app.title')}</h1>
      <nav aria-label={t('nav:nav.label')} className="flex flex-col gap-0.5">
        {NAV_ITEMS.map(({ route, Icon }) => (
          <a
            key={route}
            href={buildHash(route)}
            data-testid={`nav-${route}`}
            aria-current={active === route ? 'page' : undefined}
            className={`flex items-center gap-2 rounded-lg px-2 py-2 hover:bg-paper-sunken ${active === route ? 'bg-paper-sunken font-semibold' : 'text-ink-soft'}`}
          >
            <Icon size={18} />
            <span>{t(`nav:nav.${route}`)}</span>
          </a>
        ))}
      </nav>
    </aside>
  )
}

export interface ShellProps {
  router: Router
  onRouteRendered?: () => void
  /** Test seams: replace the globbed header and host modules. */
  headerModules?: SlotModules
  hostModules?: SlotModules
}

/** Sidebar, header (timer bar, celebrations, feature slots), page outlet, dialog hosts. */
export function Shell({
  router,
  onRouteRendered,
  headerModules,
  hostModules
}: ShellProps): React.JSX.Element {
  const { Provider, Outlet } = router
  return (
    <Provider onRouteRendered={onRouteRendered}>
      <div className="flex h-full bg-paper text-ink">
        <Sidebar />
        <div className="flex min-w-0 flex-1 flex-col">
          <header
            className="flex items-center gap-4 border-b border-line px-4 py-2"
            data-testid="app-header"
          >
            <TimerBar />
            <CelebrationHost />
            <div className="ml-auto">
              <HeaderSlots modules={headerModules} />
            </div>
          </header>
          <main className="min-h-0 flex-1 overflow-auto p-6">
            <ErrorBoundaryByRoute>
              <Outlet />
            </ErrorBoundaryByRoute>
          </main>
        </div>
      </div>
      <DialogHosts modules={hostModules} />
    </Provider>
  )
}

/** Resets the boundary when the route changes, so one failed page does not block the others. */
function ErrorBoundaryByRoute({ children }: { children: React.ReactNode }): React.JSX.Element {
  const { path } = useRoute()
  return <ErrorBoundary key={path}>{children}</ErrorBoundary>
}
