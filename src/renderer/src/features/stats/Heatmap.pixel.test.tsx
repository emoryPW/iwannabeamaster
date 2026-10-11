// The real Stats heatmap routes through the HeatmapPainter facade: classic fallback and pixel garden.
import { describe, expect, it } from 'vitest'
import { act, fireEvent, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import type { StatsView } from '@shared/views'
import { SkinProvider } from '@renderer/skins'
import { createTestCore, expectNoAxeViolations, renderWithCore } from '@renderer/data/testing'
import { Heatmap } from './Heatmap'

// 371 days from Wed 2025-10-08; every 4th day practiced, the longest on day 100.
const cells: StatsView['heatmap'] = Array.from({ length: 371 }, (_, i) => {
  const sec = i === 100 ? 36000 : i % 4 === 1 ? 600 + (i % 7) * 300 : 0
  return {
    day: new Date(Date.UTC(2025, 9, 8 + i)).toISOString().slice(0, 10),
    sec,
    level: (sec === 0 ? 0 : i === 100 ? 4 : 1 + (sec > 1200 ? 1 : 0)) as 0 | 1 | 2 | 3 | 4,
    weekday: ((i + 2) % 7) + 1
  }
})
const practiced = cells.filter((c) => c.sec > 0).length

const pixel = (lang: 'en' | 'zh-CN' = 'en') =>
  renderWithCore(
    <SkinProvider skin="pixel">
      <Heatmap cells={cells} />
    </SkinProvider>,
    { core: createTestCore({ lang }) }
  )

describe('STA-PX heatmap through the facade', () => {
  it('draws the pixel garden with 371 cells, labels and the practiced count', () => {
    const { container } = pixel()
    expect(container.querySelector('.pq-garden')).toBeTruthy()
    const cs = screen.getAllByTestId('heat-cell')
    expect(cs).toHaveLength(371)
    cs.forEach((c, i) => {
      expect(c.getAttribute('data-day')).toBe(cells[i]?.day)
      expect(c.getAttribute('data-level')).toBeNull()
      expect(Number(c.getAttribute('data-heat'))).toBeGreaterThanOrEqual(0)
    })
    expect(screen.getByRole('listbox', { name: new RegExp(`${practiced} days`) })).toBeTruthy()
    expect(container.textContent).toContain('Mon')
    expect(container.textContent).toContain('Oct')
    expect(container.textContent).toContain('Less')
    expect(container.querySelectorAll('[data-testid="garden-legend-cell"]')).toHaveLength(0)
    expect(container.querySelector('[data-testid="garden-gradient"]')).toBeTruthy()
  })

  it('shows the same readout on hover, focus and keyboard, and zero days read 0', () => {
    pixel()
    const out = screen.getByTestId('stats-garden-readout')
    const cs = screen.getAllByTestId('heat-cell')
    expect(out.textContent).toContain('10 h')
    fireEvent.mouseEnter(cs[0])
    expect(out.textContent).toBe(cs[0]?.getAttribute('aria-label'))
    expect(out.textContent).toMatch(/0/)
    fireEvent.mouseLeave(screen.getByTestId('stats-heatmap'))
    const box = screen.getByRole('listbox')
    fireEvent.focus(box)
    fireEvent.keyDown(box, { key: 'ArrowDown' })
    expect(out.textContent).toBe(cs[101]?.getAttribute('aria-label'))
    fireEvent.keyDown(box, { key: 'ArrowRight' })
    expect(out.textContent).toBe(cs[108]?.getAttribute('aria-label'))
  })

  it('passes the localized adaptive rule into the garden', () => {
    pixel()
    expect(document.querySelector('.pq-garden-rule')?.textContent).toContain('relative heat')
  })

  it('keyboard selection wins over a stationary hover', () => {
    pixel()
    const out = screen.getByTestId('stats-garden-readout')
    const cs = screen.getAllByTestId('heat-cell')
    const box = screen.getByRole('listbox')
    fireEvent.focus(box)
    fireEvent.mouseEnter(cs[0])
    fireEvent.keyDown(box, { key: 'ArrowRight' })
    expect(out.textContent).toBe(cs[107]?.getAttribute('aria-label'))
  })

  it('readout shows exact time, relative heat and the cap notice; the 10 h day is capped', () => {
    pixel()
    const out = screen.getByTestId('stats-garden-readout')
    expect(out.textContent).toMatch(/10 h/)
    expect(out.textContent).toMatch(/relative heat \d+\.\d%/)
    expect(out.textContent).toContain('exact')
    const mid = screen.getAllByTestId('heat-cell')[1]
    expect(mid?.getAttribute('data-clipped')).toBe('false')
    expect(mid?.getAttribute('aria-label')).not.toContain('exact')
  })

  it('one huge day does not darken the ordinary days', () => {
    const huge = cells.map((c, i) => (i === 100 ? { ...c, sec: 1e9 } : c))
    renderWithCore(<Heatmap cells={huge} />)
    const hs = screen
      .getAllByTestId('heat-cell')
      .filter((_, i) => huge[i]?.sec !== 0 && i !== 100)
      .map((c) => Number(c.getAttribute('data-heat')))
    expect(Math.min(...hs)).toBeGreaterThan(0.3)
    expect(screen.getAllByTestId('heat-cell')[100]?.getAttribute('data-clipped')).toBe('true')
  })

  it('keeps the table alternative with only the practiced days', async () => {
    pixel()
    await userEvent.setup().click(screen.getByTestId('heatmap-table-toggle'))
    const rows = screen.getByTestId('heatmap-table').querySelectorAll('tbody tr')
    expect(rows).toHaveLength(practiced)
    expect(rows[0]?.querySelectorAll('td')).toHaveLength(3)
  })

  it('localizes the labels in Chinese and stays axe clean', async () => {
    const { container } = pixel('zh-CN')
    expect(container.textContent).toContain('周一')
    expect(container.textContent).toContain('10月')
    expect(container.textContent).toContain('少')
    expect(screen.getByRole('listbox').getAttribute('aria-label')).toContain(`${practiced}`)
    await expectNoAxeViolations(container)
  })

  it('keeps the classic fallback outside a skin provider', () => {
    renderWithCore(<Heatmap cells={cells} />)
    expect(screen.getAllByTestId('heat-cell')).toHaveLength(371)
    expect(screen.getByTestId('heatmap-table-toggle')).toBeTruthy()
    expect(document.querySelector('.pq-garden')).toBeNull()
  })

  it('renders an empty year without crashing', () => {
    renderWithCore(
      <SkinProvider skin="pixel">
        <Heatmap cells={[]} />
      </SkinProvider>
    )
    expect(screen.queryAllByTestId('heat-cell')).toHaveLength(0)
    expect(screen.getByTestId('stats-garden-readout').textContent).toBe('')
  })

  it('Tight draws the last 26 weeks until "Show the full year"; the table keeps every day', async () => {
    document.documentElement.dataset.tier = 'tight'
    try {
      const user = userEvent.setup()
      pixel()
      expect(screen.getAllByTestId('heat-cell')).toHaveLength(26 * 7)
      await user.click(screen.getByTestId('heatmap-full-year'))
      expect(screen.getAllByTestId('heat-cell')).toHaveLength(371)
      expect(screen.queryByTestId('heatmap-full-year')).toBeNull()
    } finally {
      delete document.documentElement.dataset.tier
    }
  })

  it('other tiers have no full-year button', () => {
    pixel()
    expect(screen.queryByTestId('heatmap-full-year')).toBeNull()
  })
})

describe('STA-PX Tight full year (G-14)', () => {
  it('forgets "Show the full year" once the tier leaves Tight', async () => {
    const root = document.documentElement
    root.dataset.tier = 'tight'
    try {
      pixel()
      expect(screen.getAllByTestId('heat-cell').length).toBeLessThan(371)
      await userEvent.click(screen.getByTestId('heatmap-full-year'))
      expect(screen.getAllByTestId('heat-cell')).toHaveLength(371)
      await act(async () => {
        root.dataset.tier = 'medium'
        await new Promise((r) => setTimeout(r, 0))
      })
      await act(async () => {
        root.dataset.tier = 'tight'
        await new Promise((r) => setTimeout(r, 0))
      })
      expect(screen.getAllByTestId('heat-cell').length).toBeLessThan(371)
      expect(screen.getByTestId('heatmap-full-year')).toBeTruthy()
    } finally {
      delete root.dataset.tier
    }
  })
})
