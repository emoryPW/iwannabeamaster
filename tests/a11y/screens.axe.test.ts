// @vitest-environment jsdom
// A11Y-02: component-level axe (colour contrast is covered by run-axe.mjs and the token tests).
import '../setup-renderer'
import { createElement } from 'react'
import { screen, waitFor } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { createRouter } from '@renderer/app/router'
import { defaultRoutes } from '@renderer/app/routes'
import { Shell } from '@renderer/app/Shell'
import { expectNoAxeViolations, renderWithCore } from '@renderer/data/testing'

const ROUTES = ['home', 'plan', 'mastery/demo-m1', 'log', 'achievements', 'settings']
const PAGE_ID: Record<string, string> = {
  home: 'page-home',
  plan: 'page-plan',
  'mastery/demo-m1': 'page-mastery',
  log: 'page-log',
  achievements: 'page-achievements',
  settings: 'page-settings'
}

afterEach(() => {
  window.location.hash = ''
})

describe('A11Y-02 axe on the six main screens', () => {
  for (const lang of ['en', 'zh-CN'] as const) {
    for (const route of ROUTES) {
      it(`${route} (${lang}) has no axe violations`, async () => {
        const spy = vi.spyOn(console, 'error').mockImplementation(() => undefined)
        window.location.hash = `#/${route}`
        const view = renderWithCore(
          createElement(Shell, { router: createRouter({ routes: defaultRoutes }) }),
          { demo: true, lang }
        )
        await waitFor(() => expect(screen.queryByTestId('page-loading')).toBeNull(), {
          timeout: 4000
        })
        await waitFor(
          () => expect(document.querySelector('main')?.children.length ?? 0).toBeGreaterThan(0),
          { timeout: 4000 }
        )
        await waitFor(() => expect(screen.getByTestId(PAGE_ID[route])).toBeTruthy(), {
          timeout: 4000
        })
        expect(screen.queryByTestId('error-boundary')).toBeNull()
        await expectNoAxeViolations(view.container)
        view.unmount()
        spy.mockRestore()
      }, 30_000)
    }
  }
})
