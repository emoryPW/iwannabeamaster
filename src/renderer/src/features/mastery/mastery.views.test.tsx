import { screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import { TEST_NOW, expectNoAxeViolations, settle } from '@renderer/data/testing'
import { renderWithCore, createTestCore } from '@renderer/data/testing'
import { createRouter } from '@renderer/app/router'
import { SkinProvider } from '@renderer/skins'
import MasteryPage from './index'
import { MasteryWorkspace } from './Workspace'
import { createAi, setupWorkspace } from './testkit'

describe('MST-07b header, graph and mosaic', () => {
  it('shows the header and a not-found state', async () => {
    const h = await setupWorkspace()
    expect(screen.getByTestId('mastery-title')).toHaveTextContent('AI')
    expect(screen.getByTestId('mastery-hours')).toHaveTextContent('0 h of 10,000 h')
    h.unmount()
    renderWithCore(<MasteryWorkspace id="nope" />)
    expect(screen.getByRole('link', { name: 'Back to Masteries' })).toHaveAttribute(
      'href',
      '#/masteries'
    )
  })

  it('graph tab focuses a node and keeps a table alternative', async () => {
    const user = userEvent.setup()
    const h = await setupWorkspace()
    await user.click(screen.getByRole('tab', { name: 'Graph' }))
    const tree = screen.getByRole('tree', { name: 'Goal graph' })
    await user.click(within(tree).getByRole('treeitem', { name: /^Computer Science/ }))
    await settle()
    expect(screen.getByTestId('node-title')).toHaveValue('Computer Science')
    expect(
      screen.getByRole('table', { name: 'Goals with practice and target' })
    ).toBeInTheDocument()
    await expectNoAxeViolations(h.container)
  })

  it('pixel graph opens one level of rooms (a third column would be cut), the pixel tabs carry icons', async () => {
    const user = userEvent.setup()
    const h = await setupWorkspace((_c, id) => (
      <SkinProvider skin="pixel">
        <MasteryWorkspace id={id} />
      </SkinProvider>
    ))
    for (const name of ['Outline', 'Graph', 'Mosaic'])
      expect(screen.getByRole('tab', { name }).querySelector('[data-ui="tab-icon"]')).not.toBeNull()
    await user.click(screen.getByRole('tab', { name: 'Graph' }))
    const items = within(screen.getByRole('tree', { name: 'Goal graph' })).getAllByRole('treeitem')
    expect(items.length).toBeLessThan(h.nodes().length)
    expect(items.some((i) => /^Computer Science/.test(i.getAttribute('aria-label') ?? ''))).toBe(
      true
    )
  })

  it('mosaic tab is empty without hours and tabulates hours (MST-08)', async () => {
    const user = userEvent.setup()
    const core = createTestCore()
    const rootId = await createAi(core)
    renderWithCore(<MasteryWorkspace id={rootId} />, { core })
    await user.click(screen.getByRole('tab', { name: 'Mosaic' }))
    expect(screen.getByTestId('mosaic-empty')).toBeInTheDocument()
    expect(screen.getByTestId('mosaic-empty').querySelector('[data-empty-icon]')).not.toBeNull()
    const math = core.store.toSaveData().nodes.find((n) => n.title === 'Math')
    await core.dispatch({
      t: 'session.addManual',
      nodeId: math?.id ?? '',
      startedAt: TEST_NOW - 8 * 3600_000,
      durationSec: 3 * 3600
    })
    await core.dispatch({ t: 'session.addBaseline', nodeId: rootId, durationSec: 2 * 3600 })
    await settle()
    expect(screen.getByRole('table', { name: 'Hours by top-level goal' })).toBeInTheDocument()
    expect(screen.getByRole('img', { name: /Hour mosaic, 5 hours/ })).toBeInTheDocument()
    expect(screen.getByText('Prior experience: 2 h')).toBeInTheDocument()
  })

  it('renders in Chinese with the glossary words', async () => {
    const core = createTestCore({ lang: 'zh-CN' })
    const rootId = await createAi(core, '人工智能')
    renderWithCore(<MasteryWorkspace id={rootId} />, { core })
    expect(screen.getByRole('tab', { name: '大纲' })).toBeInTheDocument()
    expect(screen.getByRole('tab', { name: '导图' })).toBeInTheDocument()
    expect(screen.getByRole('tab', { name: '小时方格' })).toBeInTheDocument()
  })
})

describe('MST-08 route', () => {
  it('reads the mastery id from the route', async () => {
    const core = createTestCore()
    const rootId = await createAi(core)
    window.location.hash = `#/mastery/${rootId}`
    const { Provider, Outlet } = createRouter({ routes: { 'mastery/:id': MasteryPage } })
    renderWithCore(
      <Provider>
        <Outlet />
      </Provider>,
      { core }
    )
    expect(await screen.findByTestId('mastery-title')).toHaveTextContent('AI')
    window.location.hash = ''
  })
})
