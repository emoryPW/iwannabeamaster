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
import {
  useCallback,
  useId,
  useLayoutEffect,
  useRef,
  useState,
  useSyncExternalStore,
  type ComponentType
} from 'react'
import { createPortal } from 'react-dom'
import { useTranslation } from 'react-i18next'
import type { IconName } from '@shared/iconNames'
import { CelebrationHost } from '@renderer/features/celebrations/CelebrationHost'
import { TimerBar } from '@renderer/features/timer/TimerBar'
import { ErrorBoundary } from '@renderer/ui/ErrorBoundary'
import { DialogHosts, HeaderSlots, type SlotModules } from './hosts'
import { PracticeMotionBridge } from './PracticeMotionBridge'
import { Icon, ShellFrame, useFrameLayout } from '@renderer/skins'
import { useMenuKeys } from './menuKeys'
import { useHud } from './useHud'
import { buildHash, useRoute, type Router } from './router'

export const NAV_ITEMS = [
  { route: 'home', Icon: House, icon: 'nav.home' },
  { route: 'plan', Icon: CalendarDays, icon: 'nav.plan' },
  { route: 'masteries', Icon: Sprout, icon: 'nav.masteries' },
  { route: 'achievements', Icon: Trophy, icon: 'nav.achievements' },
  { route: 'stats', Icon: ChartColumn, icon: 'nav.stats' },
  { route: 'benchmarks', Icon: Flag, icon: 'nav.benchmarks' },
  { route: 'log', Icon: ScrollText, icon: 'nav.log' },
  { route: 'settings', Icon: Settings, icon: 'nav.settings' }
] as const satisfies readonly {
  route: string
  Icon: ComponentType<{ size?: number }>
  icon: IconName
}[]

function subscribeTier(cb: () => void): () => void {
  const mo = new MutationObserver(cb)
  mo.observe(document.documentElement, { attributes: true, attributeFilter: ['data-tier'] })
  return () => mo.disconnect()
}
const tierSnapshot = (): string => document.documentElement.dataset.tier ?? ''

function useEffectiveTier(): string {
  const domTier = useSyncExternalStore(subscribeTier, tierSnapshot, () => '')
  const { tier: frameTier } = useFrameLayout()
  return domTier || frameTier || ''
}

/** Menu icon size: 24 at the Full tier, 20 otherwise (Appendix B). */
export function useMenuIconSize(): 20 | 24 {
  return useEffectiveTier() === 'full' ? 24 : 20
}

interface ActiveNavTip {
  route: string
  label: string
  anchor: HTMLElement
  left: number
  top: number
}

function computeTipCoords(anchor: HTMLElement, tier: string): { left: number; top: number } {
  const r = anchor.getBoundingClientRect()
  if (tier === 'tight') {
    return { left: Math.round(r.left + r.width / 2), top: Math.round(r.bottom + 4) }
  }
  return { left: Math.round(r.right + 4), top: Math.round(r.top + r.height / 2) }
}

function NavMenu(): React.JSX.Element {
  const tier = useEffectiveTier()
  const iconSize: 20 | 24 = tier === 'full' ? 24 : 20
  const isRail = tier === 'compact' || tier === 'tight'
  const { t } = useTranslation(['common', 'nav'])
  const current = useRoute()
  const ref = useRef<HTMLElement>(null)
  const tipId = useId()
  const [tip, setTip] = useState<ActiveNavTip | null>(null)
  // A tier change invalidates any open tip: its coords and placement belong to the old tier.
  const [tipTier, setTipTier] = useState(tier)
  if (tipTier !== tier) {
    setTipTier(tier)
    setTip(null)
  }

  useMenuKeys(
    ref,
    NAV_ITEMS.map((i) => i.route)
  )

  const openTip = useCallback(
    (route: string, label: string, anchor: HTMLElement) => {
      if (!isRail) return
      const coords = computeTipCoords(anchor, tier)
      setTip({ route, label, anchor, ...coords })
    },
    [isRail, tier]
  )

  useLayoutEffect(() => {
    if (!isRail || !tip) return
    const onMove = (): void => {
      const coords = computeTipCoords(tip.anchor, tier)
      setTip((prev) => (prev ? { ...prev, ...coords } : null))
    }
    const onKey = (e: KeyboardEvent): void => {
      if (e.key === 'Escape') setTip(null)
    }
    window.addEventListener('scroll', onMove, true)
    window.addEventListener('resize', onMove)
    window.addEventListener('keydown', onKey)
    return () => {
      window.removeEventListener('scroll', onMove, true)
      window.removeEventListener('resize', onMove)
      window.removeEventListener('keydown', onKey)
    }
  }, [isRail, tip, tier])

  // A mastery page belongs to the Masteries entry.
  const active = current.name === 'mastery' ? 'masteries' : current.name
  const showTip = isRail && tip !== null && tipTier === tier
  return (
    <>
      <nav
        ref={ref}
        aria-label={t('nav:nav.label')}
        data-nav-tooltip="managed"
        className="flex flex-col gap-0.5"
      >
        {NAV_ITEMS.map(({ route, icon }) => {
          const label = t(`nav:nav.${route}`)
          const describedBy = showTip && tip.route === route ? tipId : undefined
          return (
            <a
              key={route}
              href={buildHash(route)}
              data-testid={`nav-${route}`}
              data-label={label}
              aria-current={active === route ? 'page' : undefined}
              aria-describedby={describedBy}
              onMouseEnter={(e) => openTip(route, label, e.currentTarget)}
              onMouseLeave={() => setTip((prev) => (prev?.route === route ? null : prev))}
              onFocus={(e) => openTip(route, label, e.currentTarget)}
              onBlur={() => setTip((prev) => (prev?.route === route ? null : prev))}
              onKeyDown={(e) => {
                if (e.key === 'Escape') setTip(null)
              }}
              className={`flex items-center gap-2 rounded-lg px-2 py-2 hover:bg-paper-sunken ${active === route ? 'bg-paper-sunken font-semibold' : 'text-ink-soft'}`}
            >
              <Icon name={icon} size={iconSize} />
              <span>{label}</span>
            </a>
          )
        })}
      </nav>
      {showTip && typeof document !== 'undefined'
        ? createPortal(
            <span
              id={tipId}
              role="tooltip"
              // The link already contains its label; this body-level copy is a sighted hint, so keep
              // it out of the landmark audit (aria-describedby may still point at a hidden node).
              aria-hidden="true"
              data-ui="tooltip"
              data-testid="nav-tooltip"
              data-placement={tier === 'tight' ? 'down' : 'right'}
              className="pq-nav-tooltip pointer-events-none fixed z-40 rounded bg-ink px-2 py-1 text-xs whitespace-nowrap text-paper"
              style={{
                left: `${String(tip.left)}px`,
                top: `${String(tip.top)}px`,
                transform: tier === 'tight' ? 'translateX(-50%)' : 'translateY(-50%)'
              }}
            >
              {t(`nav:nav.${tip.route}`)}
            </span>,
            document.body
          )
        : null}
    </>
  )
}

export interface ShellProps {
  router: Router
  onRouteRendered?: () => void
  /** Test seams: replace the globbed header and host modules. */
  headerModules?: SlotModules
  hostModules?: SlotModules
}

/** Builds the pieces (nav, timer, celebrations, status, overlays, HUD data); the skin's frame places them. */
export function Shell({
  router,
  onRouteRendered,
  headerModules,
  hostModules
}: ShellProps): React.JSX.Element {
  const { Provider, Outlet } = router
  return (
    <Provider onRouteRendered={onRouteRendered}>
      <Frame headerModules={headerModules} hostModules={hostModules}>
        <Outlet />
      </Frame>
    </Provider>
  )
}

function Frame({
  headerModules,
  hostModules,
  children
}: {
  headerModules?: SlotModules
  hostModules?: SlotModules
  children: React.ReactNode
}): React.JSX.Element {
  const { t } = useTranslation(['common', 'hud'])
  const hud = useHud()
  return (
    <>
      <PracticeMotionBridge />
      <ShellFrame
        title={t('common:app.title')}
        hud={hud}
        nav={<NavMenu />}
        timer={<TimerBar />}
        celebrations={<CelebrationHost />}
        status={<HeaderSlots modules={headerModules} />}
        overlays={<DialogHosts modules={hostModules} />}
        skipLabel={t('hud:skip')}
      >
        <ErrorBoundaryByRoute>{children}</ErrorBoundaryByRoute>
      </ShellFrame>
    </>
  )
}

/** Resets the boundary when the route changes, so one failed page does not block the others. */
function ErrorBoundaryByRoute({ children }: { children: React.ReactNode }): React.JSX.Element {
  const { path } = useRoute()
  return <ErrorBoundary key={path}>{children}</ErrorBoundary>
}
