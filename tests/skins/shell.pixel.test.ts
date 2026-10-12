// @vitest-environment jsdom
// SKN-10 (pixel frame): the real Shell on the pixel parts passes ShellContract.
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { createElement } from 'react'
import { act, fireEvent, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { createRouter } from '@renderer/app/router'
import { defaultRoutes } from '@renderer/app/routes'
import { NAV_ITEMS, Shell } from '@renderer/app/Shell'
import { SkinProvider, type FrameTier } from '@renderer/skins'
import { createTestCore, renderWithCore } from '@renderer/data/testing'
import type { Lang } from '@shared/types'
import '../setup-renderer'
import { assertShellContract } from './shellContract'

const NAV_ROUTES = NAV_ITEMS.map((item) => item.route)

const UNIQUE_SHELL_TEST_IDS =
  'pq-shell skip-main menu-window app-header hud hud-today hud-hero header-slots steam-dot celebration-host timer-bar timer-start timer-elapsed timer-pause timer-resume timer-stop timer-node timer-mode timer-custom bar-options bar-options-panel bar-goals goal-level goal-rank goal-item dialog-hosts'.split(
    ' '
  )

function assertNoDuplicateTestIds(root: HTMLElement): void {
  for (const id of UNIQUE_SHELL_TEST_IDS) {
    expect(root.querySelectorAll(`[data-testid="${id}"]`).length).toBeLessThanOrEqual(1)
  }
  for (const route of NAV_ROUTES) {
    expect(root.querySelectorAll(`[data-testid="nav-${route}"]`)).toHaveLength(1)
  }
}

async function setLayoutAttrs(tier: FrameTier, short = false): Promise<void> {
  await act(async () => {
    document.documentElement.dataset.tier = tier
    if (short) {
      document.documentElement.dataset.short = ''
    } else {
      delete document.documentElement.dataset.short
    }
    await Promise.resolve()
  })
}

describe('SKN-10 shell contract on the pixel frame', () => {
  beforeEach(() => {
    window.location.hash = '#/settings'
  })
  afterEach(() => {
    window.location.hash = ''
    delete document.documentElement.dataset.tier
    delete document.documentElement.dataset.short
    delete document.documentElement.dataset.readable
  })

  it('keeps the landmarks, ids and one h1 and adds the pixel ids', async () => {
    const router = createRouter({ routes: defaultRoutes })
    renderWithCore(
      createElement(SkinProvider, { skin: 'pixel', children: createElement(Shell, { router }) }),
      { core: createTestCore({ demo: true }) }
    )
    await waitFor(() => expect(screen.getByTestId('nav-settings')).toBeInTheDocument())
    expect(() => assertShellContract(document.body, 'settings')).not.toThrow()
    for (const id of ['skip-main', 'menu-window', 'hud', 'bar-goals', 'goal-level', 'goal-rank']) {
      expect(document.querySelector(`[data-testid="${id}"]`)).not.toBeNull()
    }
    expect(document.querySelector('main')).toHaveAttribute('tabindex', '-1')
  })

  it('SHELL-03 toast and celebration offsets read --frame-*', () => {
    const css = readFileSync(
      join(process.cwd(), 'src/renderer/src/skins/pixel/css/overlays.css'),
      'utf8'
    )
    expect(css).toMatch(/bottom: calc\(var\(--frame-bottom\) \+ 4 \* var\(--px\)\)/)
    expect(css).toMatch(/right: calc\(var\(--frame-right\) \+ 4 \* var\(--px\)\)/)
    // G-09: toasts sit bottom-left, the light celebration region bottom-right; both off the title bars
    expect(css).toMatch(/left: calc\(var\(--frame-left\) \+ 4 \* var\(--px\)\)/)
    expect(css).not.toMatch(/top: calc\(var\(--frame-top\)/)
  })

  it('SHELL-04 Compact bounds the column with a nav scroller; the HUD flame targets its SVG', () => {
    const css = readFileSync(
      join(process.cwd(), 'src/renderer/src/skins/pixel/css/shell-tiers.css'),
      'utf8'
    )
    expect(css).toMatch(/--compact \.pq-side \{\s*overflow: hidden;/)
    expect(css).toMatch(/--compact \.pq-menu-nav \{[^}]*overflow-y: auto;/)
    expect(css).toMatch(/--tight \.pq-hud \.pq-emblem-flame > svg/)
    expect(css).not.toMatch(/pq-emblem-flame\s*> span/)
  })

  it.each<Lang>(['en', 'zh-CN'])(
    'preserves landmarks, single instances and no duplicate test IDs across full/medium/compact/tight and short layouts (%s)',
    async (lang) => {
      const router = createRouter({ routes: defaultRoutes })
      renderWithCore(
        createElement(SkinProvider, { skin: 'pixel', children: createElement(Shell, { router }) }),
        { core: createTestCore({ demo: true, lang }), lang }
      )
      await waitFor(() => expect(screen.getByTestId('nav-settings')).toBeInTheDocument())
      if (lang === 'en') {
        expect(() => assertShellContract(document.body, 'settings')).not.toThrow()
      }

      const layouts = (['full', 'medium', 'compact', 'tight'] as const).flatMap((tier) =>
        [false, true].map((short) => ({ tier, short }))
      )

      for (const { tier, short } of layouts) {
        await setLayoutAttrs(tier, short)
        const shell = screen.getByTestId('pq-shell')
        await waitFor(() => expect(shell).toHaveAttribute('data-layout', tier))
        expect(shell).toHaveClass(`pq-shell--${tier}`)
        if (short) {
          expect(shell).toHaveAttribute('data-short')
        } else {
          expect(shell).not.toHaveAttribute('data-short')
        }

        // Landmarks and single instances
        expect(document.querySelectorAll('h1')).toHaveLength(1)
        expect(document.querySelectorAll('main')).toHaveLength(1)
        expect(document.querySelector('main')).toHaveAttribute('tabindex', '-1')
        expect(document.querySelectorAll('[data-testid="timer-bar"]')).toHaveLength(1)
        expect(document.querySelectorAll('[data-testid="steam-dot"]')).toHaveLength(1)
        assertNoDuplicateTestIds(document.body)

        // Menu and 8 nav links
        const menuWindow = screen.getByTestId('menu-window')
        const nav = within(menuWindow).getByRole('navigation')
        expect(nav.getAttribute('aria-label')).toBeTruthy()
        const links = within(nav).getAllByRole('link')
        expect(links).toHaveLength(8)
        for (const route of NAV_ROUTES) {
          const link = within(nav).getByTestId(`nav-${route}`)
          expect(link).toHaveAttribute('href', `#/${route}`)
          expect(link.getAttribute('data-label')).toBeTruthy()
          expect(link.textContent).toBe(link.getAttribute('data-label'))
          if (route === 'settings') {
            expect(link).toHaveAttribute('aria-current', 'page')
          } else {
            expect(link).not.toHaveAttribute('aria-current')
          }
        }

        // Header landmark nesting and main-bar transport controls across all tiers
        const header = screen.getByTestId('app-header')
        const timerBar = within(header).getByTestId('timer-bar')
        expect(within(header).getByTestId('hud')).toBeInTheDocument()
        expect(within(header).getByTestId('header-slots')).toBeInTheDocument()
        expect(within(header).getByTestId('celebration-host')).toBeInTheDocument()
        for (const id of ['timer-start', 'timer-elapsed', 'timer-pause', 'timer-stop']) {
          expect(within(timerBar).getByTestId(id)).toBeInTheDocument()
        }

        // Today window only at Full when not short
        if (tier === 'full' && !short) {
          expect(screen.getByTestId('hud-today')).toBeInTheDocument()
        } else {
          expect(screen.queryByTestId('hud-today')).toBeNull()
        }

        // Inline vs practice options panel by tier
        const compactBar = tier === 'compact' || tier === 'tight'
        if (!compactBar) {
          expect(within(timerBar).queryByTestId('bar-options')).toBeNull()
          expect(screen.queryByTestId('bar-options-panel')).toBeNull()
          expect(within(timerBar).getByTestId('timer-node')).toBeInTheDocument()
          expect(within(timerBar).getByTestId('timer-mode')).toBeInTheDocument()
          const goals = within(header).getByTestId('bar-goals')
          const goalLevel = within(goals).getByTestId('goal-level')
          expect(goalLevel).toBeInTheDocument()
          expect(within(goals).getByTestId('goal-rank')).toBeInTheDocument()
          expect(within(goals).getByTestId('goal-item')).toBeInTheDocument()
          for (const id of ['goal-level', 'goal-rank', 'goal-item']) {
            const chip = within(goals).getByTestId(id)
            const marker = chip.querySelector('svg.pq-goal-marker')
            expect(marker).not.toBeNull()
            expect(marker).toHaveAttribute('viewBox', '0 0 8 8')
            expect(marker).toHaveAttribute('data-size', '8')
            const value = chip.querySelector('.pq-goal-value') as HTMLElement
            expect(value.getAttribute('data-kind')).toMatch(/^(quantity|text|empty)$/)
            expect(value.childElementCount).toBe(0)
            expect(value.childNodes).toHaveLength(1)
          }
          const levelValue = goalLevel.querySelector('.pq-goal-value') as HTMLElement
          if (levelValue.getAttribute('data-kind') === 'quantity') {
            if (tier === 'full') {
              expect(levelValue.textContent).toMatch(lang === 'zh-CN' ? /小时$/ : /h$/)
            } else {
              // Medium shows the bare quantity: digits only, no unit in either language
              expect(levelValue.textContent).toMatch(/^[\d.,\s]+$/)
            }
          }
        } else {
          const optsBtn = within(timerBar).getByTestId('bar-options')
          expect(optsBtn).toHaveAttribute('aria-expanded', 'false')
          expect(screen.queryByTestId('bar-options-panel')).toBeNull()
          expect(screen.queryByTestId('timer-node')).toBeNull()
          expect(screen.queryByTestId('timer-mode')).toBeNull()
          expect(screen.queryByTestId('bar-goals')).toBeNull()
        }
      }
    },
    20_000
  )

  it('relocates node, mode, custom duration and goals into the options panel at Compact and Tight without duplication', async () => {
    const router = createRouter({ routes: defaultRoutes })
    renderWithCore(
      createElement(SkinProvider, { skin: 'pixel', children: createElement(Shell, { router }) }),
      { core: createTestCore({ demo: true }) }
    )
    await waitFor(() => expect(screen.getByTestId('nav-settings')).toBeInTheDocument())

    for (const tier of ['compact', 'tight'] as const) {
      await setLayoutAttrs(tier, false)
      await waitFor(() =>
        expect(screen.getByTestId('pq-shell')).toHaveAttribute('data-layout', tier)
      )

      const timerBar = screen.getByTestId('timer-bar')
      const optsBtn = within(timerBar).getByTestId('bar-options')
      expect(optsBtn).toHaveAttribute('aria-expanded', 'false')
      expect(screen.queryByTestId('timer-node')).toBeNull()
      expect(screen.queryByTestId('timer-mode')).toBeNull()
      expect(screen.queryByTestId('bar-goals')).toBeNull()

      optsBtn.focus()
      fireEvent.click(optsBtn)
      expect(optsBtn).toHaveAttribute('aria-expanded', 'true')

      const panel = within(timerBar).getByTestId('bar-options-panel')
      expect(within(panel).getByTestId('timer-node')).toBeInTheDocument()
      expect(within(panel).getByTestId('timer-mode')).toBeInTheDocument()
      const goals = within(panel).getByTestId('bar-goals')
      expect(within(goals).getByTestId('goal-level')).toBeInTheDocument()
      expect(within(goals).getByTestId('goal-rank')).toBeInTheDocument()
      expect(within(goals).getByTestId('goal-item')).toBeInTheDocument()
      assertNoDuplicateTestIds(document.body)

      // Open custom mode inside the options panel: Escape closes inner custom panel first, then outer options panel
      const modeSelect = within(panel).getByTestId('timer-mode')
      fireEvent.change(modeSelect, { target: { value: 'custom' } })
      expect(within(panel).getByTestId('bar-custom')).toBeInTheDocument()
      expect(within(panel).getByTestId('timer-custom')).toBeInTheDocument()
      assertNoDuplicateTestIds(document.body)

      fireEvent.keyDown(document, { key: 'Escape' })
      expect(within(panel).queryByTestId('bar-custom')).toBeNull()
      expect(screen.getByTestId('bar-options-panel')).toBeInTheDocument()

      // Switch back to sw for next iteration and close options panel with Escape, returning focus to bar-options
      fireEvent.change(modeSelect, { target: { value: 'sw' } })
      fireEvent.keyDown(document, { key: 'Escape' })
      expect(screen.queryByTestId('bar-options-panel')).toBeNull()
      expect(optsBtn).toHaveAttribute('aria-expanded', 'false')
      expect(document.activeElement).toBe(optsBtn)
    }
  })

  it('preserves selected node, timer mode and custom duration across tier switches', async () => {
    const user = userEvent.setup()
    const core = createTestCore({ demo: true })
    const handleSpy = vi.spyOn(core.transport.timer, 'handle')
    const router = createRouter({ routes: defaultRoutes })
    renderWithCore(
      createElement(SkinProvider, { skin: 'pixel', children: createElement(Shell, { router }) }),
      { core }
    )
    await waitFor(() => expect(screen.getByTestId('nav-settings')).toBeInTheDocument())

    await setLayoutAttrs('full', false)
    const nodeInput = screen.getByTestId<HTMLInputElement>('timer-node')
    const initialLabel = nodeInput.value
    await user.click(nodeInput)
    const options = within(screen.getByRole('listbox')).getAllByRole('option')
    expect(options.length).toBeGreaterThan(1)
    await user.click(options[1])
    const chosenLabel = nodeInput.value
    expect(chosenLabel).toBeTruthy()
    expect(chosenLabel).not.toBe(initialLabel)

    const modeSelect = screen.getByTestId<HTMLSelectElement>('timer-mode')
    fireEvent.change(modeSelect, { target: { value: 'custom' } })
    const customInput = within(screen.getByTestId('timer-custom')).getByTestId<HTMLInputElement>(
      'duration-input'
    )
    fireEvent.change(customInput, { target: { value: '40' } })
    fireEvent.keyDown(document, { key: 'Escape' })
    expect(screen.getByTestId('bar-mode-face')).toHaveTextContent('40 min')

    // Switch Full -> Compact -> Tight -> Medium -> Full
    for (const tier of ['compact', 'tight'] as const) {
      await setLayoutAttrs(tier, false)
      await waitFor(() =>
        expect(screen.getByTestId('pq-shell')).toHaveAttribute('data-layout', tier)
      )
      const optsBtn = screen.getByTestId('bar-options')
      if (optsBtn.getAttribute('aria-expanded') !== 'true') {
        fireEvent.click(optsBtn)
      }
      const panel = screen.getByTestId('bar-options-panel')
      expect(within(panel).getByTestId<HTMLInputElement>('timer-node').value).toBe(chosenLabel)
      expect(within(panel).getByTestId<HTMLSelectElement>('timer-mode').value).toBe('custom')
      expect(within(panel).getByTestId('bar-mode-face')).toHaveTextContent('40 min')
      fireEvent.keyDown(document, { key: 'Escape' })
    }

    for (const tier of ['medium', 'full'] as const) {
      await setLayoutAttrs(tier, false)
      await waitFor(() =>
        expect(screen.getByTestId('pq-shell')).toHaveAttribute('data-layout', tier)
      )
      expect(screen.getByTestId<HTMLInputElement>('timer-node').value).toBe(chosenLabel)
      expect(screen.getByTestId<HTMLSelectElement>('timer-mode').value).toBe('custom')
      expect(screen.getByTestId('bar-mode-face')).toHaveTextContent('40 min')
    }

    // Starting after tier switches dispatches timer.start once with the preserved 40 min countdown
    handleSpy.mockClear()
    await user.click(screen.getByTestId('timer-start'))
    const startCalls = handleSpy.mock.calls.filter(([cmd]) => cmd.t === 'timer.start')
    expect(startCalls).toHaveLength(1)
    expect(startCalls[0][0]).toMatchObject({
      t: 'timer.start',
      mode: 'countdown',
      targetSec: 40 * 60
    })
    expect(core.transport.timer.view()).toMatchObject({
      kind: 'running',
      mode: 'countdown',
      targetSec: 40 * 60
    })
  })

  it('moves SteamDot into menu-window only at Compact without duplication and portals rail tooltips outside the rail', async () => {
    const router = createRouter({ routes: defaultRoutes })
    renderWithCore(
      createElement(SkinProvider, { skin: 'pixel', children: createElement(Shell, { router }) }),
      { core: createTestCore({ demo: true }) }
    )
    await waitFor(() => expect(screen.getByTestId('nav-settings')).toBeInTheDocument())

    const hud = screen.getByTestId('hud')
    const menuWindow = screen.getByTestId('menu-window')

    // Full: steam-dot is in hud, not in menu-window
    await setLayoutAttrs('full', false)
    expect(document.querySelectorAll('[data-testid="steam-dot"]')).toHaveLength(1)
    expect(within(hud).getByTestId('steam-dot')).toBeInTheDocument()
    expect(within(menuWindow).queryByTestId('steam-dot')).toBeNull()

    // Medium: steam-dot stays in hud
    await setLayoutAttrs('medium', false)
    await waitFor(() =>
      expect(screen.getByTestId('pq-shell')).toHaveAttribute('data-layout', 'medium')
    )
    expect(document.querySelectorAll('[data-testid="steam-dot"]')).toHaveLength(1)
    expect(within(hud).getByTestId('steam-dot')).toBeInTheDocument()
    expect(within(menuWindow).queryByTestId('steam-dot')).toBeNull()

    // Compact: steam-dot moves into menu-window (menu-rail-status), not duplicated in hud
    await setLayoutAttrs('compact', false)
    await waitFor(() =>
      expect(screen.getByTestId('pq-shell')).toHaveAttribute('data-layout', 'compact')
    )
    expect(document.querySelectorAll('[data-testid="steam-dot"]')).toHaveLength(1)
    expect(within(menuWindow).getByTestId('steam-dot')).toBeInTheDocument()
    expect(within(hud).queryByTestId('steam-dot')).toBeNull()

    // Compact rail focus tooltip portals to document.body outside menu-window
    const navHome = screen.getByTestId('nav-home')
    fireEvent.focus(navHome)
    const tip = await screen.findByTestId('nav-tooltip')
    expect(tip).toHaveAttribute('role', 'tooltip')
    expect(tip).toHaveTextContent(navHome.getAttribute('data-label') ?? '')
    expect(menuWindow.contains(tip)).toBe(false)
    fireEvent.blur(navHome)

    // Tight: steam-dot returns to hud (where CSS hides it), not in menu-window
    await setLayoutAttrs('tight', false)
    await waitFor(() =>
      expect(screen.getByTestId('pq-shell')).toHaveAttribute('data-layout', 'tight')
    )
    expect(document.querySelectorAll('[data-testid="steam-dot"]')).toHaveLength(1)
    expect(within(hud).getByTestId('steam-dot')).toBeInTheDocument()
    expect(within(menuWindow).queryByTestId('steam-dot')).toBeNull()

    // Back to Full: still a single instance in hud
    await setLayoutAttrs('full', false)
    await waitFor(() =>
      expect(screen.getByTestId('pq-shell')).toHaveAttribute('data-layout', 'full')
    )
    expect(document.querySelectorAll('[data-testid="steam-dot"]')).toHaveLength(1)
    expect(within(hud).getByTestId('steam-dot')).toBeInTheDocument()
    expect(within(menuWindow).queryByTestId('steam-dot')).toBeNull()
  })
})
