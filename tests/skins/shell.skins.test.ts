// @vitest-environment jsdom
// SKN-10 for every skin: the real Shell inside each availableSkins() entry passes the ShellContract on all
// eight navigation routes in both languages. SKN-04b keeps availableSkins() equal to BUILT_SKINS.
import { createElement } from 'react'
import { screen, waitFor } from '@testing-library/react'
import { afterEach, describe, expect, it } from 'vitest'
import { createRouter } from '@renderer/app/router'
import { defaultRoutes } from '@renderer/app/routes'
import { NAV_ITEMS, Shell } from '@renderer/app/Shell'
import { SkinProvider, availableSkins } from '@renderer/skins'
import { createTestCore, renderWithCore } from '@renderer/data/testing'
import { BUILT_SKINS } from '@shared/skins'
import '../setup-renderer'
import { assertShellContract } from './shellContract'

afterEach(() => {
  window.location.hash = ''
})

describe('SKN-10 shell contract for every available skin', () => {
  it('availableSkins() equals BUILT_SKINS (SKN-04b)', () => {
    expect([...availableSkins()].sort()).toEqual([...BUILT_SKINS].sort())
  })

  for (const skin of availableSkins())
    for (const lang of ['en', 'zh-CN'] as const)
      for (const { route } of NAV_ITEMS)
        it(`${skin} ${lang} ${route}: landmarks, nav order, one h1, one main`, async () => {
          window.location.hash = `#/${route}`
          const router = createRouter({ routes: defaultRoutes })
          const view = renderWithCore(
            createElement(SkinProvider, { skin, children: createElement(Shell, { router }) }),
            { core: createTestCore({ demo: true, lang }), lang }
          )
          // The first load of a lazy skin chunk can take longer than the 1s default.
          await waitFor(() => expect(screen.getByTestId(`nav-${route}`)).toBeInTheDocument(), {
            timeout: 10_000
          })
          await waitFor(() => expect(screen.queryByTestId('page-loading')).toBeNull(), {
            timeout: 4000
          })
          if (lang === 'en') {
            expect(() => assertShellContract(document.body, route)).not.toThrow()
          } else {
            // The helper looks the navigation up by its English name; here the structure alone is checked.
            expect(document.querySelectorAll('h1')).toHaveLength(1)
            expect(document.querySelectorAll('main')).toHaveLength(1)
            // Frames differ (the pixel skin has a menu window, the base frame a plain nav): find the links by test id.
            const links = NAV_ITEMS.map((n) => screen.getByTestId(`nav-${n.route}`))
            expect(links.map((a) => a.getAttribute('data-testid'))).toEqual(
              NAV_ITEMS.map((n) => `nav-${n.route}`)
            )
            links
              .slice(1)
              .forEach((a, i) =>
                expect(
                  links[i].compareDocumentPosition(a) & Node.DOCUMENT_POSITION_FOLLOWING
                ).toBeTruthy()
              )
            expect(screen.getByTestId(`nav-${route}`)).toHaveAttribute('aria-current', 'page')
            expect(
              document.querySelector('[data-testid="app-header"] [data-testid="timer-bar"]')
            ).not.toBeNull()
            expect(screen.queryByTestId('error-boundary')).toBeNull()
          }
          view.unmount()
        }, 20_000)
})
