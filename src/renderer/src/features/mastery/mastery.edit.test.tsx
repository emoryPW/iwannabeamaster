import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import { expectNoAxeViolations, settle } from '@renderer/data/testing'
import { setupWorkspace } from './testkit'

describe('MED-01 allocation bar of the edit window', () => {
  it('titles the window, shows the block caption and 24 solid and 16 open blocks for the AI root', async () => {
    const h = await setupWorkspace()
    // The template plans all 10,000 h; trim four goals by 4,000 h so 24 of 40 blocks stay solid.
    for (const [title, targetMin] of [
      ['Machine learning', 30000],
      ['Applied projects', 60000],
      ['Research reading and reproduction', 30000],
      ['Math', 30000]
    ] as const) {
      const r = await h.core.dispatch({ t: 'node.update', id: h.node(title).id, targetMin })
      expect(r.ok).toBe(true)
    }
    await settle()
    const panel = screen.getByTestId('node-panel')
    expect(panel).toHaveAccessibleName('Selected goal')
    expect(screen.getByRole('heading', { name: 'Edit goal' })).toBeInTheDocument()
    expect(screen.getByTestId('node-target-fixed')).toBeInTheDocument()
    expect(screen.getByText('1 block = 250 h')).toBeInTheDocument()
    const bar = screen.getByRole('img', { name: /^Allocation:/ })
    expect(bar).toHaveAccessibleName('Allocation: Planned 24, Unplanned 16')
    expect(screen.getByTestId('bar-segment-allocated')).toBeInTheDocument()
    expect(screen.getByTestId('bar-segment-unplanned')).toBeInTheDocument()
    expect(h.rootId).toBeTruthy()
    await expectNoAxeViolations(panel)
  })
})

describe('MED-02 colour swatches carry a shape', () => {
  it('names the shape in the title and keeps the radio semantics', async () => {
    const user = userEvent.setup()
    await setupWorkspace()
    const two = screen.getByTestId('node-color-2')
    expect(two).toHaveAttribute('title', 'Colour 2, square')
    expect(two).toHaveAttribute('data-shape', 'square')
    expect(screen.getByTestId('node-color-0')).toHaveAttribute('data-shape', 'none')
    const shapes = [1, 2, 3, 4, 5, 6, 7, 8].map((i) =>
      screen.getByTestId(`node-color-${i}`).getAttribute('data-shape')
    )
    expect(new Set(shapes).size).toBe(8)
    expect(two).toHaveAttribute('aria-checked', 'false')
    await user.click(two)
    expect(screen.getByTestId('node-color-2')).toHaveAttribute('aria-checked', 'true')
  })
})
