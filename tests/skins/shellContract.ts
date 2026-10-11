// ShellContract (SK 6): walks the rendered shell and throws on a missing id or landmark.
import { within } from '@testing-library/react'

const ROUTES = [
  'home',
  'plan',
  'masteries',
  'achievements',
  'stats',
  'benchmarks',
  'log',
  'settings'
]

export function assertShellContract(root: HTMLElement = document.body, active = 'home'): void {
  const fail = (why: string): never => {
    throw new Error(`ShellContract: ${why}`)
  }
  const h1 = root.querySelectorAll('h1')
  if (h1.length !== 1) fail(`expected one h1, found ${h1.length}`)
  if (!h1[0].textContent?.trim()) fail('h1 is empty')
  const nav = within(root).getByRole('navigation', { name: 'Main navigation' })
  const links = Array.from(nav.querySelectorAll('a'))
  const ids = links.map((a) => a.getAttribute('data-testid'))
  if (ids.join() !== ROUTES.map((r) => `nav-${r}`).join()) fail(`nav order ${ids.join()}`)
  links.forEach((a, i) => {
    if (a.getAttribute('href') !== `#/${ROUTES[i]}`) fail(`href of ${ROUTES[i]}`)
    if (!a.textContent?.trim()) fail(`label of ${ROUTES[i]}`)
    const current = a.getAttribute('aria-current') === 'page'
    if (current !== (ROUTES[i] === active)) fail(`aria-current of ${ROUTES[i]}`)
  })
  const header = root.querySelector('[data-testid="app-header"]')
  if (!header) return fail('app-header missing')
  if (!header.querySelector('[data-testid="timer-bar"]')) fail('timer-bar outside app-header')
  if (!header.querySelector('[data-testid="celebration-host"]'))
    fail('celebration-host outside app-header')
  if (!header.querySelector('[data-testid="header-slots"]')) fail('header-slots outside app-header')
  const mains = root.querySelectorAll('main')
  if (mains.length !== 1) fail(`expected one main, found ${mains.length}`)
  if (root.querySelector('[data-testid="error-boundary"]')) fail('error boundary shown')
}
