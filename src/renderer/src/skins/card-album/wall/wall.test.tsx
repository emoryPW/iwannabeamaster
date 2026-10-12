// WALL-01 to WALL-05: the card-album AchievementWall part (the WALL-F1 contract plus the pixel wall's own checks).
import { describe, expect, it, vi, afterEach } from 'vitest'
import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { expectNoAxeViolations } from '@renderer/data/testing'
import zhAchievements from '@shared/locales/zh-CN/achievements.json'
import { WallHarness, makeWallSets, runWallContract } from '../../_fallback/wallContract'
import { part } from '../parts/AchievementWall'
import { gridTarget, mapCells, mapTarget, metricsFor } from './keys'
import { entryLabel, entryNo } from './entryNo'
import { wrapCardAlbum } from './testing'

const Wall = part.component

runWallContract(Wall, {
  describe,
  it,
  expect,
  render,
  screen,
  within,
  userEvent,
  zhSeeded: 'inv' in zhAchievements.achievements,
  axe: expectNoAxeViolations,
  wrap: wrapCardAlbum
})

afterEach(() => {
  vi.unstubAllGlobals()
  try {
    localStorage.clear()
  } catch {
    // ignore
  }
})

const mount = (): ReturnType<typeof render> =>
  render(wrapCardAlbum(<WallHarness Wall={Wall} />, 'en'))

describe('WALL-02 keyboard model (pure)', () => {
  it('moves by slot, row, page and set, and turns the page past a page edge', () => {
    expect(gridTarget('ArrowRight', false, 11, 65, 6)).toBe(12)
    expect(gridTarget('ArrowLeft', false, 12, 65, 6)).toBe(11)
    expect(gridTarget('ArrowDown', false, 0, 65, 6)).toBe(6)
    expect(gridTarget('ArrowDown', false, 6, 65, 6)).toBeNull()
    expect(gridTarget('Home', false, 8, 65, 6)).toBe(6)
    expect(gridTarget('End', false, 8, 65, 6)).toBe(11)
    expect(gridTarget('PageDown', false, 3, 65, 6)).toBe(15)
    expect(gridTarget('PageUp', false, 15, 65, 6)).toBe(3)
    expect(gridTarget('Home', true, 40, 65, 6)).toBe(0)
    expect(gridTarget('End', true, 3, 65, 6)).toBe(64)
    expect(gridTarget('ArrowRight', false, 64, 65, 6)).toBeNull()
  })

  it('walks the map: row ends, missing cells and the first and last tile', () => {
    const cells = mapCells(makeWallSets())
    expect(cells).toHaveLength(111)
    expect(Math.max(...cells.map((c) => c.row))).toBe(7)
    expect(mapTarget(cells, 0, 'ArrowDown', false)).toBe(12)
    const last = cells.findIndex((c) => c.setId === 'days' && c.index === 19)
    expect(mapTarget(cells, last, 'ArrowDown', false)).toBe(cells.length - 1)
    expect(mapTarget(cells, 5, 'End', false)).toBe(11)
    expect(mapTarget(cells, 5, 'Home', true)).toBe(0)
    expect(mapTarget(cells, 5, 'End', true)).toBe(110)
  })

  it('picks layout tiers and columns from the width in CSS px', () => {
    expect(metricsFor(1000)).toEqual({ tier: 'full', cols: 6, defaultView: 'grid' })
    expect(metricsFor(760).tier).toBe('full')
    expect(metricsFor(759).tier).toBe('medium')
    expect(metricsFor(759).cols).toBe(6)
    expect(metricsFor(520).tier).toBe('medium')
    expect(metricsFor(519).tier).toBe('compact')
    expect(metricsFor(380).tier).toBe('compact')
    expect(metricsFor(379).tier).toBe('tight')
    expect(metricsFor(379).cols).toBe(3)
    expect(metricsFor(319).defaultView).toBe('list')
    expect(metricsFor(320).defaultView).toBe('grid')
    expect(metricsFor(0).tier).toBe('full')
    for (const w of [300, 400, 520, 640, 760, 900, 1200]) {
      const { cols } = metricsFor(w)
      expect(cols).toBeGreaterThanOrEqual(3)
      expect(cols).toBeLessThanOrEqual(6)
    }
  })
})

describe('WALL-02 keyboard model (rendered)', () => {
  it('arrows move focus and selection, a move past the last slot turns the page', async () => {
    mount()
    const user = userEvent.setup()
    await user.click(screen.getByTestId('inv-tab-flame'))
    expect(screen.getByTestId('inv-grid').getAttribute('aria-label')).toMatch(/page 1 of 6/)
    screen.getByTestId('achievement-FLAME_1').focus()
    await user.keyboard('{ArrowRight}')
    expect(document.activeElement).toBe(screen.getByTestId('achievement-FLAME_2'))
    expect(within(screen.getByTestId('inv-detail')).getByText('flame item 2')).toBeTruthy()
    await user.keyboard('{End}')
    expect(document.activeElement).toBe(screen.getByTestId('achievement-FLAME_6'))
    await user.keyboard('{Control>}{End}{/Control}')
    expect(screen.getByTestId('inv-grid').getAttribute('aria-label')).toMatch(/page 6 of 6/)
    expect(document.activeElement).toBe(screen.getByTestId('achievement-FLAME_65'))
    await user.keyboard('{Control>}{Home}{/Control}')
    expect(document.activeElement).toBe(screen.getByTestId('achievement-FLAME_1'))
  })

  it('the map selects on Enter, switches tab and page, and keeps focus on the tile', async () => {
    mount()
    const user = userEvent.setup()
    screen.getByTestId('inv-map-FLAME_30').focus()
    await user.keyboard('{Enter}')
    expect(
      within(screen.getByTestId('inv-tabs')).getByRole('tab', { selected: true }).textContent
    ).toMatch(/^Flame/)
    expect(screen.getByTestId('inv-grid').getAttribute('aria-label')).toMatch(/page 3 of 6/)
    expect(document.activeElement).toBe(screen.getByTestId('inv-map-FLAME_30'))
    expect(screen.getByTestId('achievement-FLAME_30').getAttribute('aria-selected')).toBe('true')
    await user.keyboard('{ArrowRight}')
    expect(document.activeElement).toBe(screen.getByTestId('inv-map-FLAME_31'))
  })
})

describe('WALL-02 card numbers and tab stop', () => {
  const noOf = (key: string): string | null =>
    screen.getByTestId(`achievement-${key}`).querySelector('.ca-card-no')?.textContent ?? null

  it('prints the catalog number of a key, whatever page, set or view it is shown in', async () => {
    mount()
    const user = userEvent.setup()
    // the wall harness only uses real catalog keys for HOURS_1; its other keys are not in the catalog and show no number
    const before = noOf('HOURS_1')
    expect(before).toBe(entryLabel(entryNo('HOURS_1') as number))
    expect(before).toBe('001')
    await user.click(screen.getByTestId('inv-tab-flame'))
    await user.click(screen.getByTestId('inv-pager-next'))
    expect(screen.getAllByTestId(/^achievement-/)[0].querySelector('.ca-card-no')).toBeNull()
    await user.click(screen.getByTestId('inv-tab-hours'))
    expect(noOf('HOURS_1')).toBe(before)
    await user.click(screen.getByTestId('inv-view-list'))
    await user.click(screen.getByTestId('inv-view-grid'))
    expect(noOf('HOURS_1')).toBe(before)
  })

  it('keeps one tab stop in the grid and the same keyboard targets', async () => {
    mount()
    const user = userEvent.setup()
    await user.click(screen.getByTestId('inv-tab-flame'))
    const cells = within(screen.getByTestId('inv-grid')).getAllByRole('gridcell')
    expect(cells.filter((c) => c.getAttribute('tabindex') === '0')).toHaveLength(1)
    screen.getByTestId('achievement-FLAME_1').focus()
    await user.keyboard('{PageDown}')
    expect(document.activeElement).toBe(screen.getByTestId('achievement-FLAME_13'))
    await user.keyboard('{PageUp}')
    expect(document.activeElement).toBe(screen.getByTestId('achievement-FLAME_1'))
    await user.keyboard('{ArrowDown}')
    expect(screen.getByTestId('achievement-FLAME_7').getAttribute('aria-selected')).toBe('true')
  })
})

describe('WALL-03 hidden slots', () => {
  it('shows ??? for the name and no tier', () => {
    mount()
    const slot = screen.getByTestId('achievement-HOURS_12')
    expect(slot.querySelector('h4')?.textContent).toBe('???')
    expect(slot.getAttribute('aria-label')).toBe('???, Hours, hidden')
    expect(slot.getAttribute('data-tier')).toBeNull()
  })
})

describe('WALL-04 pages', () => {
  it('has 1, 1, 6 and 2 pages for the demo sizes and opens on the page of the next slot', async () => {
    mount()
    const user = userEvent.setup()
    const pages = async (tab: RegExp): Promise<string> => {
      await user.click(within(screen.getByTestId('inv-tabs')).getByRole('tab', { name: tab }))
      return screen.getByTestId('inv-pager').textContent ?? ''
    }
    expect(await pages(/^hours/i)).toMatch(/Page 1 of 1/)
    expect(await pages(/^water/i)).toMatch(/Page 1 of 1/)
    expect(await pages(/^flame/i)).toMatch(/Page 1 of 6/)
    expect(await pages(/^days/i)).toMatch(/Page 1 of 2/)
    expect(screen.getByTestId('achievement-DAYS_4')).toBeTruthy()
    expect(screen.getAllByTestId(/^achievement-/)).toHaveLength(12)
  })
})

describe('WALL-05 storage', () => {
  it('falls back to Grid when localStorage throws, and keeps the List choice otherwise', async () => {
    vi.stubGlobal('localStorage', {
      getItem: () => {
        throw new Error('blocked')
      },
      setItem: () => {
        throw new Error('blocked')
      },
      removeItem: () => undefined
    })
    mount()
    const user = userEvent.setup()
    expect(screen.getByTestId('inv-grid')).toBeTruthy()
    await user.click(screen.getByTestId('inv-view-list'))
    expect(screen.getByTestId('inv-table')).toBeTruthy()
    expect(screen.getByTestId('inv-view-list').getAttribute('aria-pressed')).toBe('true')
  })

  it('remembers List under iwbam.inv.view', async () => {
    const first = mount()
    await userEvent.setup().click(screen.getByTestId('inv-view-list'))
    expect(localStorage.getItem('iwbam.inv.view')).toBe('list')
    first.unmount()
    mount()
    expect(screen.getByTestId('inv-table')).toBeTruthy()
  })
})

describe('card-album wall', () => {
  it('renders the windows, legend and map, medals in every slot, and passes axe', async () => {
    const { container } = mount()
    expect(screen.getByTestId('inv-meter')).toBeTruthy()
    expect(screen.getByTestId('inv-pager')).toBeTruthy()
    expect(screen.getByTestId('inv-map').querySelectorAll('[role=gridcell]')).toHaveLength(111)
    expect(screen.getByTestId('inv-detail').textContent).toMatch(/How credit works/)
    expect(screen.getByTestId('inv-next').textContent).toMatch(/66 h to go/)
    expect(screen.getByTestId('inv-recent')).toBeTruthy()
    expect(screen.getByTestId('achievement-HOURS_1').querySelector('svg.ca-card-win')).toBeTruthy()
    expect(container.querySelector('.ca-wall')?.getAttribute('data-tier')).toBe('full')
    await expectNoAxeViolations(container)
  })
})
