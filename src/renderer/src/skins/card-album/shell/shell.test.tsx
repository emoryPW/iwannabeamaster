// SHELL-01 to SHELL-03 for the card-album frame: landmarks and ids, frame variables, goals, skip, layouts.
import { act, screen, waitFor, within } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { createRouter } from '@renderer/app/router'
import { Shell } from '@renderer/app/Shell'
import { createTestCore, expectNoAxeViolations, renderWithCore } from '@renderer/data/testing'
import type { Lang } from '@shared/types'
import { SkinProvider } from '../../SkinProvider'
import { MEDIUM_BELOW, SHORT_BELOW, caInsets, caMetrics } from './useFrameVars'

const stub = {
  home: () => <p>stub home</p>,
  plan: () => <p>stub plan</p>,
  'mastery/:id': () => <p>stub mastery</p>
}

function mount(lang: Lang = 'en'): ReturnType<typeof renderWithCore> {
  return renderWithCore(
    <SkinProvider skin="card-album">
      <Shell router={createRouter({ routes: stub })} />
    </SkinProvider>,
    { core: createTestCore({ demo: true, lang }), lang }
  )
}

// Generous bounds: a full-suite run loads the machine; nothing here depends on wall-clock time.
const READY = { timeout: 15_000 }
const TEST_TIMEOUT = 30_000
const ready = (): Promise<HTMLElement> => screen.findByText('stub home', {}, READY)

function setSize(w: number, h: number): void {
  Object.defineProperty(window, 'innerWidth', { configurable: true, value: w })
  Object.defineProperty(window, 'innerHeight', { configurable: true, value: h })
  window.dispatchEvent(new Event('resize'))
}

describe('SHELL card-album frame', { timeout: TEST_TIMEOUT }, () => {
  beforeEach(() => {
    window.location.hash = '#/home'
    setSize(1280, 800)
  })
  afterEach(() => {
    window.location.hash = ''
    setSize(1024, 768)
  })

  it.each<Lang>(['en', 'zh-CN'])('SHELL-01 landmarks and ids (%s)', async (lang) => {
    mount(lang)
    await ready()
    expect(document.querySelectorAll('h1')).toHaveLength(1)
    const header = screen.getByTestId('app-header')
    expect(header).toContainElement(document.querySelector('h1'))
    expect(document.querySelector('.ca-side')?.tagName).toBe('ASIDE')
    expect(document.querySelector('.ca-side')).toHaveAccessibleName()
    const nav = screen.getByRole('navigation')
    expect(within(nav).getAllByRole('link')).toHaveLength(8)
    for (const id of ['timer-bar', 'celebration-host', 'header-slots', 'hud', 'bar-goals']) {
      expect(within(header).getByTestId(id)).toBeInTheDocument()
    }
    expect(document.querySelectorAll('main')).toHaveLength(1)
    expect(document.querySelector('main')).toHaveAttribute('tabindex', '-1')
    expect(screen.getByTestId('dialog-hosts')).toBeInTheDocument()
    expect(screen.getByTestId('menu-window')).toContainElement(nav)
    for (const id of ['hud-today', 'hud-hero', 'hud-practice', 'hud-portrait', 'skip-main']) {
      expect(screen.getByTestId(id)).toBeInTheDocument()
    }
    expect(screen.getByTestId('ca-shell')).toHaveAttribute('data-layout')
  })

  it('SHELL-01b the skip button focuses main; order is skip, menu, header, main', async () => {
    mount()
    await ready()
    screen.getByTestId('skip-main').click()
    expect(document.activeElement).toBe(document.querySelector('main'))
    const order = [
      screen.getByTestId('skip-main'),
      screen.getByTestId('menu-window'),
      screen.getByTestId('hud'),
      document.querySelector('main') as HTMLElement
    ]
    order
      .slice(1)
      .forEach((el, i) =>
        expect(order[i].compareDocumentPosition(el) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
      )
  })

  it('SHELL-02 publishes --frame-* in CSS px and removes them on unmount', async () => {
    const view = mount()
    await ready()
    const style = document.documentElement.style
    const full = caInsets('full', false)
    await waitFor(() => {
      expect(style.getPropertyValue('--frame-top')).toBe(`${String(full.top)}px`)
      expect(style.getPropertyValue('--frame-left')).toBe(`${String(full.left)}px`)
      expect(style.getPropertyValue('--frame-right')).toBe(`${String(full.right)}px`)
      expect(style.getPropertyValue('--frame-bottom')).toBe(`${String(full.bottom)}px`)
    }, READY)
    view.unmount()
    await waitFor(() => {
      for (const k of ['top', 'right', 'bottom', 'left'])
        expect(style.getPropertyValue(`--frame-${k}`)).toBe('')
    }, READY)
  })

  it('SHELL-03 layouts: medium below 1180 wide, short below 720 high', async () => {
    mount()
    await ready()
    const shell = screen.getByTestId('ca-shell')
    expect(shell).toHaveAttribute('data-layout', 'full')
    act(() => setSize(MEDIUM_BELOW - 1, SHORT_BELOW - 1))
    await waitFor(() => {
      expect(shell).toHaveAttribute('data-layout', 'medium')
      expect(shell).toHaveAttribute('data-short')
    }, READY)
    // The Today window leaves the menu column when short; the HUD keeps its windows.
    await waitFor(() => {
      expect(screen.queryByTestId('hud-today')).toBeNull()
      expect(screen.getByTestId('hud-hero')).toBeInTheDocument()
      expect(document.documentElement.style.getPropertyValue('--hud-h')).toBe(
        `${String(caMetrics('medium', true).hud)}px`
      )
    }, READY)
    act(() => setSize(1280, 800))
    await waitFor(() => {
      expect(shell).toHaveAttribute('data-layout', 'full')
      expect(shell).not.toHaveAttribute('data-short')
      expect(screen.getByTestId('hud-today')).toBeInTheDocument()
    }, READY)
  })

  it('SHELL-04 the three goal cells say what they are', async () => {
    mount()
    await ready()
    const goals = screen.getByTestId('bar-goals')
    for (const id of ['goal-level', 'goal-rank', 'goal-item']) {
      const cell = within(goals).getByTestId(id)
      expect(cell).toHaveAttribute('role', 'group')
      expect(cell.getAttribute('aria-label')).toBeTruthy()
    }
  })

  it('SHELL-05 passes axe', async () => {
    const view = mount()
    await ready()
    await expectNoAxeViolations(view.container)
  })
})

describe('card-album frame metrics', () => {
  it('insets cover the HUD, the menu column and the bar', () => {
    const m = caMetrics('full', false)
    const i = caInsets('full', false)
    expect(i.top).toBe(m.gap + m.hud + m.gap)
    expect(i.left).toBe(m.pad + m.menu + m.gap)
    expect(i.right).toBe(m.pad)
    expect(i.bottom).toBe(m.gap + m.bar + m.gap)
    expect(caMetrics('full', true).hud).toBeLessThan(m.hud)
    expect(caMetrics('medium', false).menu).toBeLessThan(m.menu)
  })
})

describe('card-album Quiet gate', { timeout: TEST_TIMEOUT }, () => {
  const mountQuiet = (quiet: boolean): ReturnType<typeof renderWithCore> =>
    renderWithCore(
      <SkinProvider skin="card-album">
        <Shell router={createRouter({ routes: stub })} />
      </SkinProvider>,
      { core: createTestCore({ demo: true, lang: 'en', prefs: { quiet } }), lang: 'en' }
    )
  beforeEach(() => {
    window.location.hash = '#/home'
  })
  afterEach(() => {
    window.location.hash = ''
  })

  it('sets html[data-ca-quiet] under Quiet and clears it on unmount', async () => {
    const view = mountQuiet(true)
    await ready()
    await waitFor(() => expect(document.documentElement).toHaveAttribute('data-ca-quiet'), READY)
    view.unmount()
    expect(document.documentElement).not.toHaveAttribute('data-ca-quiet')
  })

  it('leaves the attribute off when Quiet is off', async () => {
    mountQuiet(false)
    await ready()
    expect(document.documentElement).not.toHaveAttribute('data-ca-quiet')
  })
})
