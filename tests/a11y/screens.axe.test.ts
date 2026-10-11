// @vitest-environment jsdom
// A11Y-02: component-level axe (colour contrast is covered by run-axe.mjs and the token tests).
// Pixel skin: all 13 routes x en and zh-CN inside <SkinProvider skin="pixel">.
// Fallback frame (no provider): the six original routes.
import '../setup-renderer'
import { createElement } from 'react'
import { screen, waitFor } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { createRouter } from '@renderer/app/router'
import { defaultRoutes } from '@renderer/app/routes'
import { Shell } from '@renderer/app/Shell'
import { SkinProvider } from '@renderer/skins'
import { createDemoWorld } from '@core/demo'
import type { DocState } from '@shared/types'
import { expectNoAxeViolations, renderWithCore, TEST_NOW } from '@renderer/data/testing'

/** route (hash path) -> test id of the page root. */
export const PAGE_ID: Record<string, string> = {
  home: 'page-home',
  plan: 'page-plan',
  masteries: 'page-masteries',
  'mastery/demo-m1': 'page-mastery',
  benchmarks: 'page-benchmarks',
  achievements: 'page-achievements',
  stats: 'page-stats',
  log: 'page-log',
  settings: 'page-settings',
  honest: 'page-honest',
  about: 'page-about',
  onboarding: 'page-onboarding',
  results: 'results-screen'
}
const ALL_ROUTES = Object.keys(PAGE_ID)
const OLD_ROUTES = ['home', 'plan', 'mastery/demo-m1', 'log', 'achievements', 'settings']

afterEach(() => {
  window.location.hash = ''
})

/**
 * The log route renders up to 200 rows (about 40 day windows); axe over that DOM takes seconds and
 * times out under load. A trimmed demo world keeps one pair of rows per row kind (source x badge x
 * flags) plus the newest rows, so every row variant, the day headers and the badges stay covered.
 */
function trimmedLogWorld(lang: 'en' | 'zh-CN'): DocState {
  const world = createDemoWorld({ lang, now: TEST_NOW, scale: 'normal', tzOffsetMin: 0 })
  const sorted = [...world.sessions.values()].sort((a, b) => b.startedAt - a.startedAt)
  const seen = new Map<string, number>()
  const keep = new Set(sorted.slice(0, 12).map((s) => s.id))
  for (const s of sorted) {
    const kind = `${s.source}|${s.credit}|${Object.entries(s.flags)
      .filter(([, v]) => v)
      .map(([k]) => k)
      .join(',')}`
    const n = seen.get(kind) ?? 0
    if (n < 2) keep.add(s.id)
    seen.set(kind, n + 1)
  }
  return {
    ...world,
    sessions: new Map([...world.sessions].filter(([id]) => keep.has(id)))
  }
}

async function axeRoute(route: string, lang: 'en' | 'zh-CN', pixel: boolean): Promise<void> {
  const spy = vi.spyOn(console, 'error').mockImplementation(() => undefined)
  window.location.hash = `#/${route}`
  const shell = createElement(Shell, { router: createRouter({ routes: defaultRoutes }) })
  const view = renderWithCore(
    pixel ? createElement(SkinProvider, { skin: 'pixel', children: shell }) : shell,
    route === 'log' ? { world: trimmedLogWorld(lang), lang } : { demo: true, lang }
  )
  await waitFor(() => expect(screen.queryByTestId('page-loading')).toBeNull(), { timeout: 4000 })
  await waitFor(
    () => expect(document.querySelector('main')?.children.length ?? 0).toBeGreaterThan(0),
    { timeout: 4000 }
  )
  await waitFor(() => expect(screen.getByTestId(PAGE_ID[route])).toBeTruthy(), { timeout: 4000 })
  expect(screen.queryByTestId('error-boundary')).toBeNull()
  await expectNoAxeViolations(view.container)
  view.unmount()
  spy.mockRestore()
}

describe('A11Y-02 axe on every route in the pixel skin', () => {
  for (const lang of ['en', 'zh-CN'] as const)
    for (const route of ALL_ROUTES)
      it(
        `pixel ${route} (${lang}) has no axe violations`,
        () => axeRoute(route, lang, true),
        30_000
      )
})

describe('A11Y-02 axe on the six original routes in the fallback frame', () => {
  for (const lang of ['en', 'zh-CN'] as const)
    for (const route of OLD_ROUTES)
      it(
        `fallback ${route} (${lang}) has no axe violations`,
        () => axeRoute(route, lang, false),
        30_000
      )
})
