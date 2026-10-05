import { lazy } from 'react'
import { createRouter, type RouteTable } from './router'

/** The real route table: every page is a lazy import of `features/<name>/index.tsx`. */
export const defaultRoutes: RouteTable = {
  home: lazy(() => import('@renderer/features/home')),
  plan: lazy(() => import('@renderer/features/plan')),
  masteries: lazy(() => import('@renderer/features/masteries')),
  'mastery/:id': lazy(() => import('@renderer/features/mastery')),
  benchmarks: lazy(() => import('@renderer/features/benchmarks')),
  achievements: lazy(() => import('@renderer/features/achievements')),
  stats: lazy(() => import('@renderer/features/stats')),
  log: lazy(() => import('@renderer/features/log')),
  settings: lazy(() => import('@renderer/features/settings')),
  honest: lazy(() => import('@renderer/features/honest')),
  about: lazy(() => import('@renderer/features/about')),
  onboarding: lazy(() => import('@renderer/features/onboarding')),
  results: lazy(() => import('@renderer/features/results'))
}

export const defaultRouter = createRouter({ routes: defaultRoutes })
