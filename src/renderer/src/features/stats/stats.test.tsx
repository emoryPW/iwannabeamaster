// STA-UI: the Stats page (T20).
import { describe, expect, it } from 'vitest'
import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import type { Id } from '@shared/types'
import {
  createTestCore,
  expectNoAxeViolations,
  renderWithCore,
  TEST_NOW,
  type TestCore
} from '@renderer/data/testing'
import StatsPage from './index'

const DAY = 24 * 3600_000

/** One mastery with `minutes[i]` practiced `i + 1` days ago (0 skips the day). */
async function practice(minutes: number[]): Promise<TestCore> {
  const core = createTestCore()
  await core.dispatch({ t: 'mastery.create', title: 'Piano', lang: 'en' })
  const root = [...core.store.toSaveData().nodes].find((n) => n.parentId === null)?.id as Id
  for (const [i, m] of minutes.entries()) {
    if (m === 0) continue
    await core.dispatch({
      t: 'session.addManual',
      nodeId: root,
      startedAt: TEST_NOW - (i + 1) * DAY,
      durationSec: m * 60
    })
  }
  return core
}

const mount = (core: TestCore) =>
  renderWithCore(
    <main>
      <StatsPage />
    </main>,
    { core }
  )

describe('STA-UI-01 charts', () => {
  it('draws 371 heatmap cells whose continuous heat follows the minutes', async () => {
    const core = await practice([5, 30, 90, 240, 0])
    mount(core)
    const cells = screen.getAllByTestId('heat-cell')
    expect(cells).toHaveLength(371)
    const level = (ago: number): number => {
      const day = new Date(TEST_NOW - ago * DAY).toISOString().slice(0, 10)
      return Number(
        cells.find((c) => c.getAttribute('data-day') === day)?.getAttribute('data-heat')
      )
    }
    expect(level(5)).toBe(0)
    expect(level(1)).toBeGreaterThan(0)
    expect(level(1)).toBeLessThanOrEqual(level(2))
    expect(level(2)).toBeLessThanOrEqual(level(3))
    expect(level(3)).toBeLessThanOrEqual(level(4))
    expect(level(4)).toBe(1)
  })

  it('draws 28 bars and lists them in a table', async () => {
    const core = await practice([60, 30])
    mount(core)
    expect(screen.getAllByTestId('bar')).toHaveLength(28)
    const user = userEvent.setup()
    expect(screen.queryByTestId('bars-table')).toBeNull()
    await user.click(screen.getByTestId('bars-table-toggle'))
    expect(screen.getByTestId('bars-table').querySelectorAll('tbody tr')).toHaveLength(28)
    await user.click(screen.getByTestId('heatmap-table-toggle'))
    expect(screen.getByTestId('heatmap-table').querySelectorAll('tbody tr')).toHaveLength(2)
  })

  it('shows the 7 and 30 day averages', async () => {
    const core = await practice([70, ...Array<number>(27).fill(0), 70])
    mount(core)
    expect(screen.getByTestId('avg-7').textContent).toContain('10 min')
    expect(screen.getByTestId('avg-30').textContent).toContain('5 min')
  })

  it('is axe clean with both tables open', async () => {
    const core = await practice([60, 30, 45, 20, 10, 50, 40, 30])
    const { container } = mount(core)
    const user = userEvent.setup()
    await user.click(screen.getByTestId('bars-table-toggle'))
    await user.click(screen.getByTestId('heatmap-table-toggle'))
    await expectNoAxeViolations(container)
  })
})

describe('STA-UI-02 road to 10,000', () => {
  it('hides the whole projection under 7 practiced days', async () => {
    const core = await practice([180, 180, 180, 180, 180, 180])
    mount(core)
    expect(screen.getByTestId('projection-hidden')).toBeTruthy()
    expect(screen.queryByTestId('projection')).toBeNull()
    expect(screen.queryByTestId('what-ifs')).toBeNull()
  })

  it('shows the next-rank ETA first, then Master and the what-ifs', async () => {
    const core = await practice([180, 180, 180, 180, 180, 180, 180, 180])
    mount(core)
    const projection = screen.getByTestId('projection')
    const next = screen.getByTestId('eta-next')
    const master = screen.getByTestId('eta-master')
    expect(next.compareDocumentPosition(master) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
    expect(projection.textContent).not.toMatch(/overdue|behind/i)
    expect(screen.getByTestId('what-ifs').querySelectorAll('li')).toHaveLength(5)
  })

  it('hides the Master ETA above 50 years but keeps the what-ifs', async () => {
    const core = await practice([20, 20, 20, 20, 20, 20, 20, 20])
    mount(core)
    expect(screen.getByTestId('projection')).toBeTruthy()
    expect(screen.queryByTestId('eta-master')).toBeNull()
    expect(screen.getByTestId('eta-master-hidden')).toBeTruthy()
    expect(screen.getByTestId('what-ifs')).toBeTruthy()
  })

  it('renders the demo world in Chinese, scoped by a mastery picker', async () => {
    const core = createTestCore({ demo: true, lang: 'zh-CN' })
    const { container } = mount(core)
    expect(screen.getByRole('heading', { name: '统计' })).toBeTruthy()
    const picker = screen.getByTestId<HTMLSelectElement>('stats-scope')
    await userEvent.setup().selectOptions(picker, picker.options[1]?.value ?? '')
    expect(screen.getAllByTestId('heat-cell')).toHaveLength(371)
    await expectNoAxeViolations(container)
  })
})

describe('STA-UI-03 cleanup', () => {
  it('lets keyboard users scroll an open table', async () => {
    const core = await practice([60, 30])
    mount(core)
    await userEvent.setup().click(screen.getByTestId('bars-table-toggle'))
    const region = screen.getByTestId('bars-table').closest('[role="region"]') as HTMLElement
    expect(region.tabIndex).toBe(0)
    expect(region.getAttribute('aria-label')).toBeTruthy()
  })

  it('names the mastery behind the Road when several exist', async () => {
    const core = await practice([60])
    await core.dispatch({ t: 'mastery.create', title: 'Go', lang: 'en' })
    mount(core)
    expect(screen.getByTestId('stats-road-card').textContent).toContain('Road to 10,000: Piano')
  })
})
