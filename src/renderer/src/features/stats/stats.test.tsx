// STA-UI: the Stats page (T20).
import { describe, expect, it } from 'vitest'
import { fireEvent, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import type { Id } from '@shared/types'
import type { StatsView } from '@shared/views'
import { SkinProvider } from '@renderer/skins'
import {
  createTestCore,
  expectNoAxeViolations,
  renderWithCore,
  TEST_NOW,
  type TestCore
} from '@renderer/data/testing'
import StatsPage from './index'
import { Road } from './Road'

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
  it('the bars scroller and the breakdown list are focusable named regions', async () => {
    const core = await practice([30, 20])
    const root = [...core.store.toSaveData().nodes].find((n) => n.parentId === null)?.id as Id
    await core.dispatch({ t: 'node.create', parentId: root, title: 'Scales', targetMin: 600 })
    const child = [...core.store.toSaveData().nodes].find((n) => n.title === 'Scales')?.id as Id
    await core.dispatch({
      t: 'session.addManual',
      nodeId: child,
      startedAt: TEST_NOW - DAY,
      durationSec: 600
    })
    mount(core)
    for (const sel of ['.pq-st-scroll', '.pq-st-break-wrap']) {
      const el = document.querySelector<HTMLElement>(sel)
      expect(el, sel).toBeTruthy()
      expect(el?.tabIndex).toBe(0)
      expect(el?.getAttribute('role')).toBe('region')
      expect(el?.getAttribute('aria-label')).toBeTruthy()
    }
  })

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

describe('STA-UI-04 time equivalents', () => {
  it('prints hours as days nonstop and forty-hour weeks', async () => {
    const core = await practice([...Array<number>(34).fill(480), 60])
    mount(core)
    expect(screen.getByTestId('stats-equiv').textContent).toBe(
      '273.0 h is 11.4 days nonstop, or 6.8 forty-hour work weeks.'
    )
    expect(screen.getByTestId('stats-here').textContent).toContain('You are in:')
  })
})

describe('STA-UI-05 projection states', () => {
  const base: StatsView['road'] = {
    rolledSec: 600 * 3600,
    masterSec: 10000 * 3600,
    pct: 0.06,
    rank: {
      index: 5,
      name: { en: 'Adept', 'zh-CN': '熟手' },
      fraction: 0.2,
      nextName: { en: 'Expert', 'zh-CN': '专家' },
      remainingSec: 1,
      gold: false
    },
    ready: true,
    nextRankEtaDays: 40,
    masterEtaDays: 900,
    masterHidden: false,
    whatIfs: [1, 2, 3, 4, 6].map((h) => ({ hoursPerDay: h, etaDays: 4000 / h }))
  }
  const show = (road: StatsView['road']) =>
    renderWithCore(<Road road={road} today="2026-10-05" showTable={false} />, {
      core: createTestCore()
    })

  it('hides the projection until it is ready', () => {
    show({ ...base, ready: false, nextRankEtaDays: null, masterEtaDays: null, whatIfs: [] })
    expect(screen.getByTestId('projection-hidden')).toBeTruthy()
    expect(screen.queryByTestId('what-ifs')).toBeNull()
  })

  it('shows both lines when ready and a far-Master notice above 50 years', () => {
    const view = show(base)
    expect(screen.getByTestId('eta-next')).toBeTruthy()
    expect(screen.getByTestId('eta-master')).toBeTruthy()
    expect(screen.getByTestId('what-ifs').querySelectorAll('li')).toHaveLength(5)
    view.unmount()
    show({ ...base, masterEtaDays: null, masterHidden: true })
    expect(screen.getByTestId('eta-master-hidden')).toBeTruthy()
    expect(screen.queryByTestId('eta-master')).toBeNull()
  })

  it('shows no next-rank line and no what-ifs once Master is reached', () => {
    show({
      ...base,
      rolledSec: base.masterSec,
      pct: 1,
      rank: { ...base.rank, index: 11, nextName: null, fraction: 1, gold: true },
      nextRankEtaDays: null,
      masterEtaDays: null,
      whatIfs: []
    })
    expect(screen.queryByTestId('eta-next')).toBeNull()
    expect(screen.queryByTestId('eta-master')).toBeNull()
    expect(screen.queryByTestId('what-ifs')).toBeNull()
  })
})

describe('STA-UI-06 garden readout', () => {
  it('writes the hovered day into the readout in the pixel skin', async () => {
    const core = await practice([45])
    renderWithCore(
      <SkinProvider skin="pixel">
        <main>
          <StatsPage />
        </main>
      </SkinProvider>,
      { core }
    )
    const day = new Date(TEST_NOW - DAY).toISOString().slice(0, 10)
    const cell = screen.getAllByTestId('heat-cell').find((c) => c.getAttribute('data-day') === day)
    fireEvent.mouseEnter(cell as Element)
    expect(screen.getByTestId('stats-garden-readout').textContent).toContain('45 min')
  })
})
