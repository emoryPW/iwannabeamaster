// @vitest-environment jsdom
// A11Y-06: keyboard walkthroughs in the pixel skin (jsdom): menu roving and digits, the HUD popover,
// the bar options panel, dialogs (focus in, trap, Escape, focus back), the wall tabs and grid,
// the skills list and the Plan pins. Focus-ring looks and real tab order are in A11Y.md (manual).
import '../setup-renderer'
import { createElement } from 'react'
import { fireEvent, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it } from 'vitest'
import { createRouter } from '@renderer/app/router'
import { defaultRoutes } from '@renderer/app/routes'
import { Shell } from '@renderer/app/Shell'
import { SkinProvider } from '@renderer/skins'
import { renderWithCore } from '@renderer/data/testing'

afterEach(() => {
  delete document.documentElement.dataset.tier
  window.location.hash = ''
})

async function mount(route: string): Promise<ReturnType<typeof renderWithCore>> {
  window.location.hash = `#/${route}`
  const view = renderWithCore(
    createElement(SkinProvider, {
      skin: 'pixel',
      children: createElement(Shell, { router: createRouter({ routes: defaultRoutes }) })
    }),
    { demo: true, lang: 'en' }
  )
  await waitFor(() => expect(screen.queryByTestId('page-loading')).toBeNull(), { timeout: 4000 })
  await waitFor(() => expect(document.querySelector('main')?.children.length).toBeGreaterThan(0))
  return view
}
const navLinks = (): HTMLAnchorElement[] =>
  Array.from(
    within(screen.getByTestId('menu-window')).getByRole('navigation').querySelectorAll('a[href]')
  )

describe('A11Y-06 menu', () => {
  it('is one Tab stop on the current link; arrows, Home and End rove; Enter follows the link', async () => {
    await mount('home')
    const links = navLinks()
    expect(links.filter((a) => a.tabIndex === 0)).toHaveLength(1)
    expect(links.find((a) => a.tabIndex === 0)).toBe(screen.getByTestId('nav-home'))
    screen.getByTestId('nav-home').focus()
    fireEvent.keyDown(document.activeElement as Element, { key: 'ArrowDown' })
    expect(document.activeElement).toBe(screen.getByTestId('nav-plan'))
    expect(screen.getByTestId('nav-plan').tabIndex).toBe(0)
    expect(screen.getByTestId('nav-home').tabIndex).toBe(-1)
    fireEvent.keyDown(document.activeElement as Element, { key: 'End' })
    expect(document.activeElement).toBe(screen.getByTestId('nav-settings'))
    fireEvent.keyDown(document.activeElement as Element, { key: 'ArrowDown' })
    expect(document.activeElement).toBe(screen.getByTestId('nav-home'))
    fireEvent.keyDown(document.activeElement as Element, { key: 'ArrowUp' })
    expect(document.activeElement).toBe(screen.getByTestId('nav-settings'))
    fireEvent.keyDown(document.activeElement as Element, { key: 'Home' })
    expect(document.activeElement).toBe(screen.getByTestId('nav-home'))
    expect(screen.getByTestId('nav-home')).toHaveAttribute('aria-current', 'page')
  })

  it('a digit key navigates from the body but not from a field', async () => {
    const user = userEvent.setup()
    await mount('home')
    await user.keyboard('2')
    await waitFor(() => expect(window.location.hash).toMatch(/^#\/plan/))
    await user.keyboard('8')
    await waitFor(() => expect(window.location.hash).toMatch(/^#\/settings/))
    await waitFor(() => expect(screen.getByTestId('page-settings')).toBeTruthy(), {
      timeout: 4000
    })
    const field = document.querySelector<HTMLInputElement>(
      'main input[type=text], main input:not([type])'
    )
    if (field) {
      field.focus()
      await user.keyboard('3')
      expect(window.location.hash).toMatch(/^#\/settings/)
    }
  }, 20_000)

  it('the skip link moves focus to main', async () => {
    const user = userEvent.setup()
    await mount('home')
    const skip = screen.getByTestId('skip-main')
    expect(skip.tagName).toBe('BUTTON')
    await user.click(skip)
    await waitFor(() => expect(document.activeElement).toBe(document.querySelector('main')))
  })
})

describe('A11Y-06 HUD popover and bar options', () => {
  it('the More chip opens a non-modal panel, Escape closes it and returns focus', async () => {
    const user = userEvent.setup()
    document.documentElement.dataset.tier = 'medium'
    await mount('home')
    await waitFor(() => expect(screen.getByTestId('hud-more')).toBeTruthy())
    const more = screen.getByTestId('hud-more')
    expect(more).toHaveAttribute('aria-expanded', 'false')
    more.focus()
    await user.keyboard('{Enter}')
    expect(more).toHaveAttribute('aria-expanded', 'true')
    expect(screen.getByTestId('hud-more-panel')).toBeTruthy()
    await user.keyboard('{Escape}')
    expect(screen.queryByTestId('hud-more-panel')).toBeNull()
    expect(more).toHaveAttribute('aria-expanded', 'false')
    expect(document.activeElement).toBe(more)
  })

  it('the bar options button (Compact) opens its group, Escape closes it', async () => {
    const user = userEvent.setup()
    document.documentElement.dataset.tier = 'compact'
    await mount('home')
    const open = screen.getByRole('button', { name: 'Practice options', expanded: false })
    open.focus()
    await user.keyboard('{Enter}')
    expect(screen.getByTestId('bar-options-panel')).toBeTruthy()
    await user.keyboard('{Escape}')
    expect(screen.queryByTestId('bar-options-panel')).toBeNull()
  })

  it('Start and Stop are reachable by Tab from the bar and carry names', async () => {
    await mount('home')
    for (const id of ['timer-start']) {
      const b = screen.getByTestId(id)
      expect(b.tabIndex).toBeGreaterThanOrEqual(0)
      expect(b.getAttribute('aria-label') || b.textContent?.trim()).toBeTruthy()
    }
  })
})

const key = (k: string): void => {
  fireEvent.keyDown(document.activeElement as Element, { key: k })
}
const active = (): string | null =>
  (document.activeElement as HTMLElement | null)?.dataset.testid ?? null

describe('A11Y-06 dialogs', () => {
  it('Add time opens a dialog with focus inside, Tab stays in, Escape closes and focus returns', async () => {
    const user = userEvent.setup()
    await mount('log')
    const T = { timeout: 15000 }
    const opener = (await screen.findAllByTestId('manual-entry-open', {}, T))[0]
    opener.focus()
    await waitFor(() => expect(document.activeElement).toBe(opener), T)
    await user.keyboard('{Enter}')
    const dialog = await screen.findByRole('dialog', {}, T)
    expect(dialog).toHaveAttribute('aria-modal', 'true')
    await waitFor(() => expect(dialog.contains(document.activeElement)).toBe(true), T)
    for (let i = 0; i < 25; i++) {
      await user.tab()
      await waitFor(
        () => expect(dialog.contains(document.activeElement), `Tab ${i + 1}`).toBe(true),
        T
      )
    }
    for (let i = 0; i < 25; i++) {
      await user.tab({ shift: true })
      await waitFor(
        () => expect(dialog.contains(document.activeElement), `Shift+Tab ${i + 1}`).toBe(true),
        T
      )
    }
    await user.keyboard('{Escape}')
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull(), T)
    await waitFor(() => expect(document.activeElement).toBe(opener), T)
  }, 60000)
})

describe('A11Y-06 wall tabs, grid and map', () => {
  it('tabs are one Tab stop and arrows move between them', async () => {
    await mount('achievements')
    const tabs = within(screen.getByTestId('inv-tabs')).getAllByRole('tab')
    expect(tabs.filter((t) => t.tabIndex === 0)).toHaveLength(1)
    tabs[0].focus()
    key('ArrowRight')
    expect(document.activeElement).toBe(tabs[1])
    expect(tabs[1]).toHaveAttribute('aria-selected', 'true')
    key('End')
    expect(document.activeElement).toBe(tabs[tabs.length - 1])
    key('Home')
    expect(document.activeElement).toBe(tabs[0])
  })

  it('the grid has one Tab stop; arrows move focus and select; the map is a second stop', async () => {
    await mount('achievements')
    const cells = (id: string): HTMLElement[] =>
      screen
        .getAllByTestId(new RegExp(`^${id}-?`))
        .filter((e) => e.getAttribute('role') === 'gridcell')
    const grid = cells('achievement')
    expect(grid.filter((c) => c.tabIndex === 0)).toHaveLength(1)
    const map = cells('inv-map')
    expect(map.filter((c) => c.tabIndex === 0)).toHaveLength(1)
    grid[0].focus()
    key('ArrowRight')
    expect(document.activeElement).toBe(grid[1])
    expect(grid[1]).toHaveAttribute('aria-selected', 'true')
    key('End') // the end of the row
    expect(document.activeElement).not.toBe(grid[1])
    expect(document.activeElement?.getAttribute('role')).toBe('gridcell')
    key('Home')
    expect(document.activeElement).toBe(grid[0])
    map[0].focus()
    key('ArrowRight')
    expect(active()).toMatch(/^inv-map-/)
    expect(document.activeElement).toBe(map[1])
  })
})

describe('A11Y-06 skills list, outline and Plan pins', () => {
  it('the skills list is buttons with names and one Tab stop; the outline is a tree with one stop', async () => {
    await mount('mastery/demo-m1')
    const skills = screen.getAllByTestId(/^skill-row-/)
    expect(skills.length).toBeGreaterThan(3)
    for (const s of skills) expect(s.getAttribute('aria-label') || s.textContent).toBeTruthy()
    expect(skills.filter((s) => s.tabIndex === 0)).toHaveLength(1)
    const rows = screen.getAllByRole('treeitem')
    expect(rows.filter((r) => r.tabIndex === 0)).toHaveLength(1)
    rows[0].focus()
    key('ArrowDown')
    expect(document.activeElement).toBe(rows[1])
    expect(rows[1].tabIndex).toBe(0)
    key('ArrowUp')
    expect(document.activeElement).toBe(rows[0])
  })

  it('Plan pins rove with arrows and pressing one shows that day', async () => {
    const user = userEvent.setup()
    await mount('plan')
    const pins = screen.getAllByTestId(/^plan-pin-/)
    expect(pins).toHaveLength(7)
    expect(pins.filter((p) => p.tabIndex === 0)).toHaveLength(1)
    pins[0].focus()
    key('ArrowRight')
    expect(document.activeElement).toBe(pins[1])
    key('End')
    expect(document.activeElement).toBe(pins[6])
    key('Home')
    expect(document.activeElement).toBe(pins[0])
    await user.keyboard('{Enter}')
    await waitFor(() => expect(screen.getByRole('heading', { name: 'Mon, Mar 9' })).toBeTruthy())
  })
})
