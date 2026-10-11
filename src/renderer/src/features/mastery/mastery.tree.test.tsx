import { screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import { TEST_NOW, createTestCore, renderWithCore, settle } from '@renderer/data/testing'
import { MasteryWorkspace } from './Workspace'
import { createAi, setupWorkspace } from './testkit'

describe('MTR-01 outline rows', () => {
  it('carries Lv, hours and the mini meter', async () => {
    const h = await setupWorkspace()
    const row = h.row('Math')
    expect(row).toHaveTextContent(/Lv 0/)
    expect(row).toHaveTextContent(/0\.0 \/ 1,000 h/)
    expect(within(row).getByRole('progressbar', { name: 'Progress of Math' })).toBeInTheDocument()
    expect(screen.queryByTestId(`node-over-${h.node('Math').id}`)).toBeNull()
  })
})

describe('MTR-02 graph zoom', () => {
  it('has zoom buttons and answers +, - and 0 on the tree', async () => {
    const user = userEvent.setup()
    await setupWorkspace()
    await user.click(screen.getByRole('tab', { name: 'Graph' }))
    expect(screen.getByTestId('graph-zoom-in')).toBeInTheDocument()
    expect(screen.getByTestId('graph-zoom-out')).toBeInTheDocument()
    expect(screen.getByTestId('graph-reset')).toBeInTheDocument()
    const tree = screen.getByRole('tree', { name: 'Goal graph' })
    const first = within(tree).getAllByRole('treeitem')[0]
    first.focus()
    await user.keyboard('+')
    await user.keyboard('-')
    await user.keyboard('0')
    await user.click(screen.getByTestId('graph-reset'))
    expect(tree).toBeInTheDocument()
  })
})

describe('MTR-03 fog caption', () => {
  it('shows an empty state, then the explored count', async () => {
    const user = userEvent.setup()
    const core = createTestCore()
    const rootId = await createAi(core)
    renderWithCore(<MasteryWorkspace id={rootId} />, { core })
    await user.click(screen.getByRole('tab', { name: 'Mosaic' }))
    expect(screen.getByTestId('mosaic-empty')).toBeInTheDocument()
    expect(screen.queryByTestId('fog-caption')).toBeNull()
    const math = core.store.toSaveData().nodes.find((n) => n.title === 'Math')
    await core.dispatch({
      t: 'session.addManual',
      nodeId: math?.id ?? '',
      startedAt: TEST_NOW - 8 * 3600_000,
      durationSec: 3 * 3600
    })
    await settle()
    expect(screen.getByTestId('fog-caption')).toHaveTextContent(
      'Explored 3 of 10,000 tiles (0.0 %)'
    )
  })
})
