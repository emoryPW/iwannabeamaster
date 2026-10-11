// PLN-UI-08..10: review cleanups, week pins and focus (T27) on the memory transport.
import { describe, expect, it, vi } from 'vitest'
import { fireEvent, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { settle } from '@renderer/data/testing'

import { TODAY, YESTERDAY, world, mount, addBlock, run, openEditor, chip } from './planTestKit'

describe('PLN-UI-08 cleanup of review findings', () => {
  it('the day card counts all logged time, not the time capped by the plan', async () => {
    const { core, a } = await world()
    await addBlock(core, a, TODAY, 60, 540)
    mount(core)
    await core.dispatch({ t: 'timer.start', nodeId: a, mode: 'stopwatch' })
    await settle()
    await run(core, 90)
    await settle(() => core.dispatch({ t: 'timer.stop' }))
    const text = screen.getByTestId(`plan-day-totals-${TODAY}`).textContent ?? ''
    expect(text).toMatch(/^1 ?h 30/)
    expect(text).toMatch(/of 1 ?h planned/)
  })

  it('the per-day add button is off for days Save would refuse', async () => {
    const { core, a } = await world()
    mount(core)
    expect(screen.getByTestId('plan-add-2026-03-03')).toBeDisabled()
    expect(screen.getByTestId(`plan-add-${YESTERDAY}`)).toBeEnabled()
    expect(screen.getByTestId(`plan-add-${TODAY}`)).toBeEnabled()
    expect(a).toBeTruthy()
  })

  it('warns when a later repeated day overlaps', async () => {
    const { core, a, b } = await world()
    await addBlock(core, b, '2026-03-11', 60, 600) // Wednesday
    mount(core)
    await openEditor(a, YESTERDAY) // Monday
    fireEvent.change(screen.getByLabelText('Start time (optional)'), { target: { value: '10:30' } })
    expect(screen.queryByTestId('plan-overlap-warning')).toBeNull()
    for (const d of [1, 3, 5]) fireEvent.click(chip(d))
    expect(screen.getByTestId('plan-overlap-warning')).toBeInTheDocument()
  })

  it('lists Today and ahead before Earlier', async () => {
    const { core, a } = await world()
    await addBlock(core, a, YESTERDAY, 30)
    mount(core)
    const ahead = screen.getByTestId('plan-group-plan-ahead')
    const earlier = screen.getByTestId('plan-group-plan-earlier')
    expect(ahead.compareDocumentPosition(earlier) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
  })
})

describe('PLN-UI-09 week pins', () => {
  it('shows seven pins in a toolbar with counts, one tab stop and roving keys', async () => {
    const { core, a } = await world()
    await addBlock(core, a, TODAY, 30, 600)
    await addBlock(core, a, TODAY, 30, 700)
    await addBlock(core, a, YESTERDAY, 30, 600)
    mount(core)
    const bar = screen.getByRole('toolbar')
    const pins = within(bar).getAllByRole('button')
    expect(pins).toHaveLength(7)
    expect(screen.getByTestId('plan-pin-2026-03-10')).toHaveAttribute('aria-current', 'date')
    expect(screen.getByTestId('plan-pin-2026-03-10').getAttribute('aria-label')).toContain(
      '2 blocks, 0 done'
    )
    expect(screen.getByTestId('plan-pin-2026-03-09').getAttribute('aria-label')).toContain(
      '1 block, 0 done'
    )
    expect(screen.getByTestId('plan-pin-2026-03-11').getAttribute('aria-label')).toContain(
      'nothing planned'
    )
    expect(screen.getByTestId('plan-week-summary')).toHaveTextContent(
      '0 of 3 blocks done this week'
    )
    expect(pins.filter((p) => p.tabIndex === 0)).toHaveLength(1)
    const user = userEvent.setup()
    pins[0]?.focus()
    await user.keyboard('{ArrowRight}')
    expect(pins[1]).toHaveFocus()
    await user.keyboard('{End}')
    expect(pins[6]).toHaveFocus()
    await user.keyboard('{ArrowRight}')
    expect(pins[0]).toHaveFocus()
    await user.keyboard('{ArrowLeft}')
    expect(pins[6]).toHaveFocus()
    await user.keyboard('{Home}')
    expect(pins[0]).toHaveFocus()
  })

  it('a click scrolls the day window to the top and focuses its heading', async () => {
    const { core } = await world()
    mount(core)
    const win = screen.getByTestId('plan-day-2026-03-12')
    const scroll = vi.fn()
    win.scrollIntoView = scroll
    await userEvent.setup().click(screen.getByTestId('plan-pin-2026-03-12'))
    expect(scroll).toHaveBeenCalledWith({ block: 'start' })
    expect(document.getElementById('plan-day-h-2026-03-12')).toHaveFocus()
    expect(screen.getByTestId('plan-board-empty')).toBeInTheDocument()
  })

  it('adds no id that starts with plan-block- or plan-overlap-', async () => {
    const { core, a } = await world()
    await addBlock(core, a, TODAY, 30, 600)
    mount(core)
    const own = [
      'plan-board',
      'plan-week',
      'plan-week-summary',
      'plan-board-empty',
      ...[...document.querySelectorAll('[data-testid^="plan-pin-"]')].map(
        (e) => e.getAttribute('data-testid') ?? ''
      )
    ]
    expect(own.filter((id) => /^plan-(block|overlap)-/.test(id))).toEqual([])
    expect(document.querySelectorAll('[data-testid^="plan-block-"]')).toHaveLength(1)
  })
})

describe('PLN-UI-10 focus after delete and move', () => {
  it('Delete moves focus to the next row, then to the day add button', async () => {
    const { core, a } = await world()
    const first = await addBlock(core, a, TODAY, 30, 600)
    const second = await addBlock(core, a, TODAY, 30, 700)
    mount(core)
    const user = userEvent.setup()
    await user.click(screen.getByTestId(`plan-delete-${first}`))
    await settle()
    const row = screen.getByTestId(`plan-block-${second}`)
    expect(row.contains(document.activeElement)).toBe(true)
    await user.click(screen.getByTestId(`plan-delete-${second}`))
    await settle()
    expect(screen.getByTestId(`plan-add-${TODAY}`)).toHaveFocus()
  })

  it('Move to today focuses the heading of today', async () => {
    const { core, a } = await world()
    const past = await addBlock(core, a, YESTERDAY, 30, 600)
    mount(core)
    await userEvent.setup().click(screen.getByTestId(`plan-move-${past}`))
    await settle()
    expect(document.getElementById(`plan-day-h-${TODAY}`)).toHaveFocus()
  })
})
