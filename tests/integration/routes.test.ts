// @vitest-environment jsdom
// INT-02: every route renders against the demo world in both languages, inside the real Shell.
import '../setup-renderer'
import { createElement } from 'react'
import { screen, waitFor } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { createRouter } from '@renderer/app/router'
import { defaultRoutes } from '@renderer/app/routes'
import { Shell } from '@renderer/app/Shell'
import { renderWithCore } from '@renderer/data/testing'

const HASHES = [
  'home',
  'mastery/demo-m1',
  'plan',
  'masteries',
  'achievements',
  'stats',
  'log',
  'benchmarks',
  'settings',
  'honest',
  'about',
  'onboarding',
  'results'
]

afterEach(() => {
  window.location.hash = ''
})

describe('INT-02 every route renders in demo mode', () => {
  for (const lang of ['en', 'zh-CN'] as const) {
    it(`renders all routes without the error boundary (${lang})`, async () => {
      const spy = vi.spyOn(console, 'error').mockImplementation(() => undefined)
      for (const hash of HASHES) {
        window.location.hash = `#/${hash}`
        const view = renderWithCore(
          createElement(Shell, { router: createRouter({ routes: defaultRoutes }) }),
          {
            demo: true,
            lang
          }
        )
        await waitFor(
          () => expect(document.querySelector('main')?.children.length ?? 0).toBeGreaterThan(0),
          { timeout: 4000 }
        )
        await waitFor(() => expect(screen.queryByTestId('page-loading')).toBeNull(), {
          timeout: 4000
        })
        expect(screen.queryByTestId('error-boundary'), hash).toBeNull()
        expect(view.container.textContent ?? '', hash).not.toMatch(/\b[a-z]+\.[a-z]+\.[a-zA-Z]+\b/)
        view.unmount()
      }
      spy.mockRestore()
    }, 60_000)
  }
})
