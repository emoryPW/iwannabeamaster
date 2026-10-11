// WALL-01 to WALL-05, SKN-07c: the pixel AchievementWall part.
import { describe, expect, it, vi, afterEach } from 'vitest'
import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { I18nextProvider } from 'react-i18next'
import { createI18n } from '@renderer/app/i18n'
import { expectNoAxeViolations } from '@renderer/data/testing'
import zhAchievements from '@shared/locales/zh-CN/achievements.json'
import { SkinProvider } from '../../SkinProvider'
import { WallHarness, makeWallSets, runWallContract } from '../../_fallback/wallContract'
import { ICON_REFS } from '../../_kit/icons'
import { part } from '../parts/AchievementWall'
import { gridTarget, mapCells, mapTarget, metricsFor } from './keys'

const Wall = part.component
const wrap = (node: React.ReactNode, lang: 'en' | 'zh-CN'): React.JSX.Element => (
  <I18nextProvider i18n={createI18n(lang)}>
    <SkinProvider skin="pixel">{node}</SkinProvider>
  </I18nextProvider>
)

// WALL-01 / SKN-07c: the R2e2 contract suite against the pixel part, inside the pixel provider.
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
  wrap
})

afterEach(() => {
  vi.unstubAllGlobals()
  try {
    localStorage.clear()
  } catch {
    // ignore
  }
})

const mount = (): ReturnType<typeof render> => render(wrap(<WallHarness Wall={Wall} />, 'en'))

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
    // the days set has 22 tiles: the second row has 2, so Down from column 15 lands on column 1
    const last = cells.findIndex((c) => c.setId === 'days' && c.index === 19)
    expect(mapTarget(cells, last, 'ArrowDown', false)).toBe(cells.length - 1)
    expect(mapTarget(cells, 5, 'End', false)).toBe(11)
    expect(mapTarget(cells, 5, 'Home', true)).toBe(0)
    expect(mapTarget(cells, 5, 'End', true)).toBe(110)
  })

  it('picks layout tiers from the width in art px', () => {
    expect(metricsFor(518)).toEqual({ tier: 'full', cols: 6, defaultView: 'grid' })
    expect(metricsFor(358).tier).toBe('medium')
    expect(metricsFor(358).cols).toBe(5)
    expect(metricsFor(300).tier).toBe('compact')
    expect(metricsFor(299).tier).toBe('tight')
    expect(metricsFor(270).tier).toBe('tight')
    expect(metricsFor(199).defaultView).toBe('list')
    expect(metricsFor(200).defaultView).toBe('grid')
    expect(metricsFor(0).tier).toBe('full')
  })
})

describe('WALL-02 keyboard model (rendered)', () => {
  it('arrows move focus and selection, a move past the last slot turns the page', async () => {
    mount()
    const user = userEvent.setup()
    await user.click(screen.getByTestId('inv-tab-flame'))
    expect(screen.getByTestId('inv-grid').getAttribute('aria-label')).toMatch(/page 1 of 6/)
    const first = screen.getByTestId('achievement-FLAME_1')
    first.focus()
    await user.keyboard('{ArrowRight}')
    expect(document.activeElement).toBe(screen.getByTestId('achievement-FLAME_2'))
    expect(within(screen.getByTestId('inv-detail')).getByText('flame item 2')).toBeTruthy()
    await user.keyboard('{End}')
    expect(document.activeElement).toBe(screen.getByTestId('achievement-FLAME_6'))
    await user.keyboard('{Control>}{End}{/Control}')
    expect(screen.getByTestId('inv-grid').getAttribute('aria-label')).toMatch(/page 6 of 6/)
    expect(document.activeElement).toBe(screen.getByTestId('achievement-FLAME_65'))
    await user.keyboard('{PageUp}')
    expect(screen.getByTestId('inv-grid').getAttribute('aria-label')).toMatch(/page 5 of 6/)
    await user.keyboard('{Control>}{Home}{/Control}')
    expect(document.activeElement).toBe(screen.getByTestId('achievement-FLAME_1'))
    await user.keyboard('{PageDown}')
    expect(document.activeElement).toBe(screen.getByTestId('achievement-FLAME_13'))
    await user.keyboard('{ArrowLeft}')
    expect(document.activeElement).toBe(screen.getByTestId('achievement-FLAME_12'))
    expect(screen.getByTestId('inv-grid').getAttribute('aria-label')).toMatch(/page 1 of 6/)
  })

  it('the map selects on Enter, switches tab and page, and keeps focus on the tile', async () => {
    mount()
    const user = userEvent.setup()
    const tile = screen.getByTestId('inv-map-FLAME_30')
    tile.focus()
    await user.keyboard('{Enter}')
    expect(
      within(screen.getByTestId('inv-tabs')).getByRole('tab', { selected: true }).textContent
    ).toMatch(/^Flame/)
    expect(screen.getByTestId('inv-grid').getAttribute('aria-label')).toMatch(/page 3 of 6/)
    expect(document.activeElement).toBe(screen.getByTestId('inv-map-FLAME_30'))
    expect(screen.getByTestId('achievement-FLAME_30').getAttribute('aria-selected')).toBe('true')
    await user.keyboard('{ArrowRight}')
    expect(document.activeElement).toBe(screen.getByTestId('inv-map-FLAME_31'))
    await user.keyboard('{ArrowDown}')
    expect(document.activeElement?.getAttribute('data-testid')).toMatch(/^inv-map-FLAME_5/)
  })
})

describe('WALL-03 hidden slots', () => {
  it('shows ??? for the name and a heading ??? in the slot', () => {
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

  it('opens a set on the page that holds its next slot', () => {
    const sets = makeWallSets().map((s) =>
      s.id === 'flame'
        ? {
            ...s,
            items: s.items.map((i, n) => ({
              ...i,
              state:
                n === 30 ? ('next' as const) : n < 30 ? ('earned' as const) : ('locked' as const)
            }))
          }
        : s
    )
    render(
      wrap(
        <Wall
          sets={sets}
          activeSet="flame"
          selectedKey={null}
          onSelect={() => undefined}
          onSetChange={() => undefined}
          summary={{ earned: 3, total: 111 }}
          next={null}
          recent={[]}
        />,
        'en'
      )
    )
    expect(screen.getByTestId('inv-grid').getAttribute('aria-label')).toMatch(/page 3 of 6/)
    expect(screen.getByTestId('achievement-FLAME_31')).toBeTruthy()
    expect(screen.getByTestId('inv-recent')).toBeTruthy()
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

describe('R3e fixes', () => {
  it('shows the flame note, real pager chevrons, and the flip button at Tight', async () => {
    mount()
    const user = userEvent.setup()
    expect(screen.getByTestId('inv-wall').textContent).toMatch(
      /Best chain \d+ days\. Next at \d+\./
    )
    expect(ICON_REFS['ui.chevronL'].sizes).toContain(12)
    expect(ICON_REFS['ui.chevronR'].sizes).toContain(12)
    for (const id of ['inv-pager-prev', 'inv-pager-next']) {
      expect(screen.getByTestId(id).querySelector('[data-missing],[data-placeholder]')).toBeNull()
    }
    expect(screen.getByTestId('inv-next-pick')).toBeTruthy()
    await user.click(screen.getByTestId('inv-tab-flame'))
    expect(screen.getByTestId('inv-wall').textContent).not.toMatch(/ \/ \d+ of \d+ earned/)
  })
})

describe('SKN-07c pixel wall', () => {
  it('renders the windows, legend and map and passes axe in the pixel provider', async () => {
    const { container } = mount()
    expect(screen.getByTestId('inv-meter')).toBeTruthy()
    expect(screen.getByTestId('inv-pager')).toBeTruthy()
    expect(screen.getByTestId('inv-map').querySelectorAll('[role=gridcell]')).toHaveLength(111)
    expect(screen.getByTestId('inv-detail').textContent).toMatch(/How credit works/)
    expect(screen.getByTestId('inv-next').textContent).toMatch(/66 h to go/)
    expect(screen.getByTestId('inv-recent')).toBeTruthy()
    await expectNoAxeViolations(container)
  })
})
