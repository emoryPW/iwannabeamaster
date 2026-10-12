// Typed hash router: `#/<route>[?query]`. The query is parsed and exposed, never part of the route.
import {
  Suspense,
  createContext,
  useContext,
  useEffect,
  useMemo,
  useSyncExternalStore,
  type ComponentType,
  type LazyExoticComponent,
  type ReactNode
} from 'react'
import { useTranslation } from 'react-i18next'
import { Icon } from '@renderer/skins/parts'

function PageLoading(): React.JSX.Element {
  const { t } = useTranslation('common')
  return (
    <p role="status" data-testid="page-loading" data-ui="loading" className="text-ink-soft">
      <span className="pq-loading-icon" aria-hidden="true">
        <Icon name="glyph.hourglass" size={16} />
      </span>
      <span>{t('app.loading')}</span>
    </p>
  )
}

export const ROUTE_PATTERNS = [
  'home',
  'plan',
  'masteries',
  'mastery/:id',
  'benchmarks',
  'achievements',
  'stats',
  'log',
  'settings',
  'honest',
  'about',
  'onboarding',
  'results'
] as const
export type RoutePattern = (typeof ROUTE_PATTERNS)[number]

export type PageComponent = ComponentType | LazyExoticComponent<ComponentType>
/** A route table maps patterns to pages; tests inject a small one so they never import the real pages. */
export type RouteTable = Partial<Record<RoutePattern, PageComponent>>

export interface RouteMatch {
  /** The matching table pattern, or null when nothing matches. */
  pattern: RoutePattern | null
  /** First path segment: "mastery" for `#/mastery/abc`. */
  name: string
  params: Record<string, string>
  query: Record<string, string>
  /** Path without the query, normalised: "mastery/abc". */
  path: string
}

export function parseHash(hash: string): { path: string; query: Record<string, string> } {
  const raw = hash.replace(/^#\/?/, '')
  const q = raw.indexOf('?')
  const path = (q >= 0 ? raw.slice(0, q) : raw).replace(/\/+$/, '')
  const query: Record<string, string> = {}
  if (q >= 0) for (const [k, v] of new URLSearchParams(raw.slice(q + 1))) query[k] = v
  return { path: path || 'home', query }
}

export function buildHash(path: string, query?: Record<string, string>): string {
  const qs = query && Object.keys(query).length ? `?${new URLSearchParams(query).toString()}` : ''
  return `#/${path.replace(/^[#/]+/, '')}${qs}`
}

function safeDecode(s: string): string {
  try {
    return decodeURIComponent(s)
  } catch {
    return s
  }
}

export function matchRoute(hash: string, routes: RouteTable): RouteMatch {
  const { path, query } = parseHash(hash)
  const segments = path.split('/')
  for (const pattern of Object.keys(routes) as RoutePattern[]) {
    const parts = pattern.split('/')
    if (parts.length !== segments.length) continue
    const params: Record<string, string> = {}
    const ok = parts.every((part, i) => {
      const seg = segments[i] ?? ''
      if (part.startsWith(':')) {
        params[part.slice(1)] = safeDecode(seg)
        return seg !== ''
      }
      return part === seg
    })
    if (ok) return { pattern, name: segments[0] ?? '', params, query, path }
  }
  return { pattern: null, name: segments[0] ?? '', params: {}, query, path }
}

export function navigate(to: string, opts: { replace?: boolean } = {}): void {
  const target = to.startsWith('#') ? to : buildHash(to)
  if (opts.replace) window.location.replace(target)
  else window.location.hash = target
}

function subscribe(onChange: () => void): () => void {
  window.addEventListener('hashchange', onChange)
  window.addEventListener('popstate', onChange)
  return () => {
    window.removeEventListener('hashchange', onChange)
    window.removeEventListener('popstate', onChange)
  }
}
const snapshot = (): string => window.location.hash

interface RouterState {
  match: RouteMatch
  onRouteRendered?: () => void
}
const RouterContext = createContext<RouterState | null>(null)

/** The current route; only valid inside a router Provider. */
export function useRoute(): RouteMatch {
  const state = useContext(RouterContext)
  if (!state) throw new Error('useRoute must be used inside a router Provider')
  return state.match
}

function RouteRendered(): null {
  const cb = useContext(RouterContext)?.onRouteRendered
  useEffect(() => cb?.(), [cb])
  return null
}

export interface Router {
  routes: RouteTable
  Provider: (props: { children?: ReactNode; onRouteRendered?: () => void }) => React.JSX.Element
  Outlet: () => React.JSX.Element
}

export function createRouter({ routes }: { routes: RouteTable }): Router {
  function Provider({
    children,
    onRouteRendered
  }: {
    children?: ReactNode
    onRouteRendered?: () => void
  }): React.JSX.Element {
    const hash = useSyncExternalStore(subscribe, snapshot, () => '')
    const match = useMemo(() => matchRoute(hash, routes), [hash])
    const value = useMemo(() => ({ match, onRouteRendered }), [match, onRouteRendered])
    return <RouterContext.Provider value={value}>{children}</RouterContext.Provider>
  }

  function Outlet(): React.JSX.Element {
    const match = useRoute()
    const Page = match.pattern ? routes[match.pattern] : undefined
    useEffect(() => {
      // Unknown route: fall back to Home without adding a history entry.
      if (!Page && routes.home) window.location.replace(buildHash('home'))
    }, [Page])
    if (!Page) return <></>
    return (
      <Suspense fallback={<PageLoading />} key={match.path}>
        <Page />
        <RouteRendered />
      </Suspense>
    )
  }

  return { routes, Provider, Outlet }
}
