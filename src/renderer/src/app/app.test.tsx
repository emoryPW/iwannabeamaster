import { render, screen, waitFor, within } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { App } from '@renderer/App'
import { applyAppearance, appearanceFromHash } from './appearance'
import { DialogHosts, HeaderSlots } from './hosts'
import { groupLocaleModules, loadResources, namespacesOf } from './i18n-glob'
import { createI18n } from './i18n'
import { createRouter, ROUTE_PATTERNS } from './router'
import { defaultRoutes } from './routes'
import { NAV_ITEMS, Shell } from './Shell'
import { CoreProvider } from './providers'
import { createTestCore, renderWithCore, settle } from '@renderer/data/testing'

const stubRoutes = {
  home: () => <p>stub home</p>,
  plan: () => <p>stub plan</p>,
  'mastery/:id': () => <p>stub mastery</p>
}

describe('SHL-01 shell', () => {
  beforeEach(() => {
    window.location.hash = '#/home'
  })
  afterEach(() => {
    window.location.hash = ''
  })

  it('lists the sidebar in order with nav-plan', async () => {
    renderWithCore(<Shell router={createRouter({ routes: stubRoutes })} />)
    const nav = screen.getByRole('navigation', { name: 'Main navigation' })
    const ids = within(nav)
      .getAllByRole('link')
      .map((a) => a.getAttribute('data-testid'))
    expect(ids).toEqual([
      'nav-home',
      'nav-plan',
      'nav-masteries',
      'nav-achievements',
      'nav-stats',
      'nav-benchmarks',
      'nav-log',
      'nav-settings'
    ])
    expect(NAV_ITEMS.map((i) => i.route)).toEqual(ids.map((i) => i?.slice(4)))
    expect(screen.getByTestId('nav-plan')).toHaveAttribute('href', '#/plan')
    expect(screen.getByTestId('nav-home')).toHaveAttribute('aria-current', 'page')
    expect(await screen.findByText('stub home')).toBeInTheDocument()
  })

  it('shows the header placeholders, header slots, dialog hosts and the toast region', () => {
    const Slot = (): React.JSX.Element => <span>flame</span>
    const Host = (): React.JSX.Element => <span>a host</span>
    renderWithCore(
      <Shell
        router={createRouter({ routes: stubRoutes })}
        headerModules={{ '../features/home/header.tsx': { default: Slot } }}
        hostModules={{ '../features/plan/host.tsx': { default: Host } }}
      />
    )
    const header = screen.getByTestId('app-header')
    expect(within(header).getByTestId('timer-bar')).toBeInTheDocument()
    expect(within(header).getByTestId('celebration-host')).toBeInTheDocument()
    expect(within(header).getByText('flame')).toBeInTheDocument()
    expect(screen.getByText('a host')).toBeInTheDocument()
    expect(screen.getByTestId('toast-region')).toBeInTheDocument()
  })

  it('navigates and highlights the mastery entry on a mastery page; Chinese labels', async () => {
    window.location.hash = '#/mastery/m1'
    renderWithCore(<Shell router={createRouter({ routes: stubRoutes })} />, { lang: 'zh-CN' })
    expect(await screen.findByText('stub mastery')).toBeInTheDocument()
    expect(screen.getByTestId('nav-masteries')).toHaveAttribute('aria-current', 'page')
    expect(screen.getByTestId('nav-plan').textContent).toBe('计划')
  })

  it('a failing page shows the error boundary and recovers on the next route', async () => {
    const Bad = (): React.JSX.Element => {
      throw new Error('bad page')
    }
    const { vi } = await import('vitest')
    const spy = vi.spyOn(console, 'error').mockImplementation(() => undefined)
    window.location.hash = '#/plan'
    renderWithCore(<Shell router={createRouter({ routes: { ...stubRoutes, plan: Bad } })} />)
    expect(await screen.findByTestId('error-boundary')).toBeInTheDocument()
    window.location.hash = '#/home'
    expect(await screen.findByText('stub home')).toBeInTheDocument()
    spy.mockRestore()
  })

  it('HeaderSlots and DialogHosts render their containers with no modules', () => {
    render(
      <>
        <HeaderSlots modules={{}} />
        <DialogHosts modules={{}} />
      </>
    )
    expect(screen.getByTestId('header-slots')).toBeInTheDocument()
    expect(screen.getByTestId('dialog-hosts')).toBeInTheDocument()
  })
})

describe('APP-01 app', () => {
  afterEach(() => {
    window.location.hash = ''
    delete document.documentElement.dataset.ready
    delete document.documentElement.dataset.theme
  })

  it('renders an injected home route, sets data-ready and applies hash appearance', async () => {
    window.location.hash = '#/home?lang=zh-CN&theme=dark'
    const home = (): React.JSX.Element => <p data-testid="page-home">首页</p>
    const core = createTestCore()
    render(
      <CoreProvider transport={core.transport}>
        <App router={createRouter({ routes: { ...stubRoutes, home } })} />
      </CoreProvider>
    )
    expect(await screen.findByTestId('page-home')).toHaveTextContent('首页')
    await waitFor(() => expect(document.documentElement.dataset.ready).toBe('1'))
    expect(document.documentElement.lang).toBe('zh-CN')
    expect(document.documentElement.dataset.theme).toBe('dark')
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('我想成为大师')
  })

  it('defaultRoutes has a page for every route pattern', () => {
    expect(Object.keys(defaultRoutes).sort()).toEqual([...ROUTE_PATTERNS].sort())
  })
})

describe('APP-02 appearance and i18n', () => {
  it('reads lang and theme from the hash query', () => {
    expect(appearanceFromHash('#/home?lang=zh-CN&theme=dark', 'en-US')).toMatchObject({
      lang: 'zh-CN',
      theme: 'dark'
    })
    expect(appearanceFromHash('#/home?theme=sepia', 'zh-TW')).toMatchObject({
      lang: 'zh-CN',
      theme: 'system'
    })
    expect(appearanceFromHash('#/home', undefined).lang).toBe('en')
  })
  it('applies attributes and clamps the UI scale', () => {
    const root = document.createElement('html')
    applyAppearance(root, { lang: 'zh-CN', theme: 'light', reduceMotion: 'on', uiScale: 3 })
    expect(root.dataset.theme).toBe('light')
    expect(root.dataset.reduceMotion).toBe('on')
    expect(root.style.getPropertyValue('--ui-scale')).toBe('2')
    applyAppearance(root, { lang: 'en', theme: 'system', reduceMotion: 'system', uiScale: 0.1 })
    expect(root.dataset.theme).toBeUndefined()
    expect(root.dataset.reduceMotion).toBeUndefined()
    expect(root.style.getPropertyValue('--ui-scale')).toBe('0.8')
  })
  it('loads the locale files by glob and translates in both languages', () => {
    const res = loadResources()
    expect(namespacesOf(res, 'en')).toEqual(expect.arrayContaining(['common', 'nav', 'errors']))
    expect(namespacesOf(res, 'zh-CN').sort()).toEqual(namespacesOf(res, 'en').sort())
    expect(namespacesOf(res, 'zh-CN').length).toBeGreaterThan(0)
    expect(groupLocaleModules({ '/x/locales/en/a.json': { k: 'v' }, '/other.json': {} })).toEqual({
      en: { a: { k: 'v' } }
    })
    expect(namespacesOf({}, 'en')).toEqual([])
    const en = createI18n('en')
    const zh = createI18n('zh-CN')
    expect(en.t('nav:nav.plan')).toBe('Plan')
    expect(zh.t('nav:nav.plan')).toBe('计划')
    expect(en.t('common:duration.minutes', { count: 1 })).toBe('1 minute')
    expect(en.t('common:duration.minutes', { count: 2 })).toBe('2 minutes')
    expect(zh.t('common:duration.minutes', { count: 1 })).toBe('1 分钟')
  })
})

describe('SHL-09 HUD data', () => {
  it('is not recomputed on timer ticks and the page has one h1', async () => {
    const hud = await import('@core/views/questHud')
    const spy = vi.spyOn(hud, 'hudView')
    window.location.hash = '#/home'
    const core = createTestCore({ demo: true })
    renderWithCore(<Shell router={createRouter({ routes: stubRoutes })} />, { core })
    await settle()
    expect(document.querySelectorAll('h1')).toHaveLength(1)
    await core.dispatch({
      t: 'timer.start',
      nodeId: core.store.toSaveData().nodes[0].id,
      mode: 'stopwatch'
    })
    await settle()
    const before = spy.mock.calls.length
    expect(before).toBeGreaterThan(0)
    for (let i = 0; i < 3; i++) {
      core.clock.advance(60_000)
      await settle(() => core.transport.tick())
    }
    expect(spy.mock.calls.length).toBe(before)
    spy.mockRestore()
    window.location.hash = ''
  })
})
