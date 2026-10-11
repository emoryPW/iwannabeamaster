// CHT-01 to CHT-03, SKN-07c: pixel chart painters, rendered through the facade in the pixel skin.
import { describe, expect, it } from 'vitest'
import { fireEvent, screen } from '@testing-library/react'
import { statsView } from '@core/views'
import { createClockCtx } from '@renderer/dev/clockCtx'
import { createTestCore, expectNoAxeViolations, renderWithCore } from '@renderer/data/testing'
import { HeatmapPainter, BarsPainter } from '../../parts'
import { SkinProvider } from '../../SkinProvider'
import { barHeight, targetY } from './Bars'
import { gardenKey, scrollTarget } from './gardenNav'

const OFFSET = 3
const cells = Array.from({ length: 371 }, (_, i) => ({
  i,
  day: new Date(Date.UTC(2025, 9, 1 + i)).toISOString().slice(0, 10),
  sec: i % 5 === 0 ? 0 : i * 10,
  level: (i % 5) as 0 | 1 | 2 | 3 | 4,
  col: Math.floor((i + OFFSET) / 7),
  row: (i + OFFSET) % 7
}))
const WD = ['M', 'T', 'W', 'T', 'F', 'S', 'S']

// Pinned copy of a 28 day series like the demo's (seconds), last day is today.
const SERIES = [
  0, 1800, 3600, 5400, 0, 7200, 600, 2700, 3000, 0, 4500, 5100, 1200, 3300, 6000, 0, 900, 2400,
  3900, 4800, 300, 0, 6600, 1500, 2100, 3600, 4200, 3300
]
const bars = SERIES.map((sec, i) => ({
  day: new Date(Date.UTC(2026, 8, 11 + i)).toISOString().slice(0, 10),
  sec
}))

const heat = (): ReturnType<typeof renderWithCore> =>
  renderWithCore(
    <SkinProvider skin="pixel">
      <HeatmapPainter
        cells={cells}
        cols={54}
        months={[{ col: 0, label: 'Oct' }]}
        weekdays={['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']}
        label="garden"
      />
    </SkinProvider>
  )
const barsUi = (target: number | null = 1800): ReturnType<typeof renderWithCore> =>
  renderWithCore(
    <SkinProvider skin="pixel">
      <BarsPainter bars={bars} targetSec={target} label="bars" weekdayInitials={WD} />
    </SkinProvider>
  )

describe('pixel charts', () => {
  it('CHT-01 every cell and bar carries its attributes and a title', () => {
    heat()
    const cs = screen.getAllByTestId('heat-cell')
    expect(cs).toHaveLength(371)
    cs.forEach((c, i) => {
      expect(c.tagName.toLowerCase()).toBe('use')
      expect(c.getAttribute('data-day')).toBe(cells[i]?.day)
      expect(c.getAttribute('data-level')).toBeNull()
      expect(c.getAttribute('data-heat')).toBeTruthy()
      expect(c.querySelector('title')?.textContent).toBeTruthy()
    })
    expect(screen.getByRole('listbox', { name: 'garden' })).toBeTruthy()
  })
  it('CHT-01 bars: 28 with data-day and a title, the cap on the last', () => {
    const { container } = barsUi()
    const bs = screen.getAllByTestId('bar')
    expect(bs).toHaveLength(28)
    bs.forEach((b, i) => {
      expect(b.getAttribute('data-day')).toBe(bars[i]?.day)
      expect(b.querySelector('title')?.textContent).toBeTruthy()
    })
    const cap = screen.getByTestId('bar-today')
    expect(cap.getAttribute('x')).toBe(bs[27]?.getAttribute('x'))
    expect(cap.getAttribute('height')).toBe('1')
    expect(container.querySelector('svg')?.getAttribute('viewBox')).toBe('0 0 388 56')
  })
  it('every tile is the same square symbol; only the zero well, heat and cap differ', () => {
    heat()
    const hrefs = new Set(screen.getAllByTestId('heat-cell').map((c) => c.getAttribute('href')))
    expect(hrefs.size).toBeLessThanOrEqual(3)
    screen.getAllByTestId('heat-cell').forEach((c, i) => {
      const sec = cells[i]?.sec ?? 0
      expect(c.getAttribute('href')).toContain(sec > 0 ? 'pq-tile-' : 'pq-tile-zero')
      expect(c.style.color !== '').toBe(sec > 0)
    })
    expect(document.querySelectorAll('symbol')).toHaveLength(3)
  })
  it('colour comes from the raw seconds, not the legacy level, and varies continuously', () => {
    heat()
    const hs = screen.getAllByTestId('heat-cell').map((c) => Number(c.getAttribute('data-heat')))
    const secs = cells.map((c) => c.sec)
    hs.forEach((h, i) => {
      if (secs[i] === 0) expect(h).toBe(0)
      else expect(h).toBeGreaterThan(0)
    })
    // two days with different seconds but the same legacy level get different heat
    const pair = cells.filter((c) => c.sec > 0 && c.level === 1)
    const [x, y] = [pair[0], pair[1]]
    expect(x && y && x.sec !== y.sec).toBe(true)
    expect(hs[x?.i ?? 0]).not.toBe(hs[y?.i ?? 0])
    expect(new Set(hs).size).toBeGreaterThan(20)
  })
  it('CHT-04 one tab stop: arrows move the active day and the frame, hover and focus agree', () => {
    heat()
    const box = screen.getByRole('listbox', { name: 'garden' })
    const out = screen.getByTestId('stats-garden-readout')
    expect(box.getAttribute('tabindex')).toBe('0')
    expect(
      screen.getAllByTestId('heat-cell').every((c) => c.getAttribute('tabindex') === null)
    ).toBe(true)
    expect(screen.queryByTestId('garden-frame')).toBeNull()
    fireEvent.focus(box)
    const best = cells.reduce((b, c) => (c.sec > b.sec ? c : b))
    const idOf = (day: string): string | undefined =>
      screen.getAllByTestId('heat-cell').find((c) => c.getAttribute('data-day') === day)?.id
    expect(box.getAttribute('aria-activedescendant')).toBe(idOf(best.day))
    expect(screen.getByTestId('garden-frame')).toBeTruthy()
    fireEvent.keyDown(box, { key: 'ArrowUp' })
    const prev = cells[best.i - 1]?.day ?? ''
    expect(box.getAttribute('aria-activedescendant')).toBe(idOf(prev))
    expect(out.textContent).toBe(
      screen.getAllByTestId('heat-cell')[best.i - 1]?.querySelector('title')?.textContent
    )
    fireEvent.keyDown(box, { key: 'ArrowLeft' })
    expect(box.getAttribute('aria-activedescendant')).toBe(idOf(cells[best.i - 8]?.day ?? ''))
    fireEvent.keyDown(box, { key: 'Home' })
    expect(box.getAttribute('aria-activedescendant')).toBe(idOf(cells[0]?.day ?? ''))
    fireEvent.keyDown(box, { key: 'End' })
    expect(box.getAttribute('aria-activedescendant')).toBe(idOf(cells[370]?.day ?? ''))
    fireEvent.keyDown(box, { key: 'ArrowDown' })
    expect(box.getAttribute('aria-activedescendant')).toBe(idOf(cells[370]?.day ?? ''))
    fireEvent.blur(box)
    expect(screen.queryByTestId('garden-frame')).toBeNull()
    expect(box.getAttribute('aria-activedescendant')).toBeNull()
  })
  it('CHT-04 a key press clears hover so a stationary pointer cannot override the keyboard', () => {
    heat()
    const box = screen.getByRole('listbox', { name: 'garden' })
    const out = screen.getByTestId('stats-garden-readout')
    const cs = screen.getAllByTestId('heat-cell')
    fireEvent.focus(box)
    fireEvent.mouseEnter(cs[3])
    expect(out.textContent).toBe(cs[3]?.getAttribute('aria-label'))
    const best = cells.reduce((b, c) => (c.sec > b.sec ? c : b))
    fireEvent.keyDown(box, { key: 'ArrowUp' })
    expect(out.textContent).toBe(cs[best.i - 1]?.getAttribute('aria-label'))
    expect(box.getAttribute('aria-activedescendant')).toBe(cs[best.i - 1]?.id)
    expect(cs[best.i - 1]?.getAttribute('aria-selected')).toBe('true')
    expect(cs[3]?.getAttribute('aria-selected')).toBe('false')
  })
  it('CHT-04 a click selects the day and leaving the chart keeps it', () => {
    heat()
    const out = screen.getByTestId('stats-garden-readout')
    const cs = screen.getAllByTestId('heat-cell')
    fireEvent.mouseEnter(cs[40])
    fireEvent.click(cs[40])
    expect(cs[40]?.getAttribute('aria-selected')).toBe('true')
    fireEvent.mouseLeave(screen.getByTestId('stats-heatmap'))
    expect(out.textContent).toBe(cs[40]?.getAttribute('aria-label'))
  })
  it('CHT-04 the inner svg is presentation and the rule is shown when given', () => {
    renderWithCore(
      <SkinProvider skin="pixel">
        <HeatmapPainter
          cells={cells}
          cols={54}
          months={[]}
          weekdays={[]}
          label="garden"
          labels={{ rule: 'adaptive rule' }}
        />
      </SkinProvider>
    )
    expect(screen.getByTestId('stats-heatmap').getAttribute('role')).toBe('presentation')
    expect(screen.getByText('adaptive rule')).toBeTruthy()
  })
  it('CHT-04 scrollTarget moves the strip only as far as needed', () => {
    expect(scrollTarget(100, 200, 150, 8)).toBe(100)
    expect(scrollTarget(100, 200, 50, 8)).toBe(42)
    expect(scrollTarget(0, 200, 300, 8)).toBe(116)
    expect(scrollTarget(100, 200, 4, 8)).toBe(0)
  })
  it('CHT-04 gardenKey is pure and clamped', () => {
    expect(gardenKey('ArrowLeft', 3, 371)).toBe(0)
    expect(gardenKey('PageDown', 360, 371)).toBe(370)
    expect(gardenKey('a', 3, 371)).toBeNull()
    expect(gardenKey('Home', 3, 0)).toBeNull()
  })
  it('CHT-04 hover shows the frame and the legend is one continuous gradient', () => {
    const { container } = heat()
    fireEvent.mouseEnter(screen.getAllByTestId('heat-cell')[8])
    expect(screen.getByTestId('garden-frame')).toBeTruthy()
    expect(container.querySelectorAll('[data-testid="garden-legend-cell"]')).toHaveLength(0)
    expect(container.querySelectorAll('[data-testid="garden-gradient"]')).toHaveLength(1)
    fireEvent.mouseLeave(screen.getByTestId('stats-heatmap'))
    expect(screen.queryByTestId('garden-frame')).toBeNull()
  })
  it('CHT-01 the readout defaults to the best day, hover changes it, leaving restores it', () => {
    heat()
    const out = screen.getByTestId('stats-garden-readout')
    const best = cells.reduce((b, c) => (c.sec > b.sec ? c : b))
    const bestText = out.textContent
    expect(bestText).toContain(best.day === '' ? '' : 'min')
    const cs = screen.getAllByTestId('heat-cell')
    const other = cs[6] as Element
    fireEvent.mouseEnter(other)
    expect(out.textContent).not.toBe(bestText)
    expect(out.textContent).toBe(other.querySelector('title')?.textContent)
    fireEvent.mouseLeave(screen.getByTestId('stats-heatmap'))
    expect(out.textContent).toBe(bestText)
    expect(out.className).toContain('pq-figs')
  })
  it('CHT-02 bar heights for the series', () => {
    const max = Math.max(...SERIES)
    barsUi()
    const bs = screen.getAllByTestId('bar')
    SERIES.forEach((sec, i) => {
      const want = sec > 0 ? Math.max(2, Math.round((sec / max) * 56)) : 0
      expect(Number(bs[i]?.getAttribute('height'))).toBe(want)
      expect(barHeight(sec, max)).toBe(want)
    })
    expect(barHeight(0, 100)).toBe(0)
    expect(barHeight(1, 1000)).toBe(2)
    expect(barHeight(100, 100)).toBe(56)
  })
  it('CHT-02 bar heights for the demo series of createTestCore', () => {
    const core = createTestCore({ demo: true })
    const demo = statsView(core.store.state(), createClockCtx(core.clock, { tzOffsetMin: 0 })).bars
    expect(demo).toHaveLength(28)
    expect(demo[0]).toEqual({ day: '2026-02-11', sec: 1860 })
    expect(demo[27]).toEqual({ day: '2026-03-10', sec: 2700 })
    expect(Math.max(...demo.map((b) => b.sec))).toBe(6900)
    renderWithCore(
      <SkinProvider skin="pixel">
        <BarsPainter bars={demo} targetSec={null} label="demo" weekdayInitials={WD} />
      </SkinProvider>,
      { core }
    )
    const heights = screen.getAllByTestId('bar').map((b) => Number(b.getAttribute('height')))
    expect(heights).toEqual([
      15, 14, 33, 25, 36, 44, 25, 27, 41, 10, 56, 0, 37, 12, 49, 55, 22, 13, 0, 38, 29, 17, 17, 17,
      10, 17, 17, 22
    ])
  })
  it('labels: the words come through props, today words only when absent', () => {
    const lb = { less: 'Weniger', more: 'Mehr', rule: 'Regel', units: { h: 'Std', min: 'Min' } }
    const a = renderWithCore(
      <SkinProvider skin="pixel">
        <HeatmapPainter cells={cells} cols={54} months={[]} weekdays={WD} label="g" labels={lb} />
      </SkinProvider>
    )
    expect(a.container.textContent).toContain('Weniger')
    expect(a.container.textContent).toContain('Mehr')
    expect(a.container.textContent).toContain('Regel')
    expect(screen.getByTestId('stats-garden-readout').textContent).toMatch(/Min|Std/)
    a.unmount()
    renderWithCore(
      <SkinProvider skin="pixel">
        <BarsPainter bars={bars} targetSec={null} label="b" weekdayInitials={WD} labels={lb} />
      </SkinProvider>
    )
    expect(screen.getAllByTestId('bar')[1]?.querySelector('title')?.textContent).toMatch(/Min|Std/)
  })
  it('CHT-03 target line only inside the scale', () => {
    expect(targetY(200, 100)).toBeNull()
    expect(targetY(null, 100)).toBeNull()
    expect(targetY(50, 100)).toBe(28)
    barsUi(1800)
    expect(screen.getByTestId('stats-bars-target')).toBeTruthy()
  })
  it('CHT-03 no line when the target is above the tallest day', () => {
    barsUi(99999)
    expect(screen.queryByTestId('stats-bars-target')).toBeNull()
  })
  it('SKN-07c garden is the pixel part and axe clean', async () => {
    const { container } = heat()
    expect(container.querySelector('.pq-garden')).toBeTruthy()
    expect(container.querySelectorAll('symbol')).toHaveLength(3)
    await expectNoAxeViolations(container)
  })
  it('SKN-07c two gardens give unique symbol ids and axe clean', async () => {
    // Isolation needs two painters, not 371 cells each: small fixtures spanning all 5 levels over 3 columns.
    const small = (start: number): typeof cells =>
      Array.from({ length: 14 }, (_, i) => ({
        i,
        day: new Date(Date.UTC(2025, 9, start + i)).toISOString().slice(0, 10),
        sec: i % 5 === 0 ? 0 : i * 10,
        level: (i % 5) as 0 | 1 | 2 | 3 | 4,
        col: Math.floor((i + 2) / 7),
        row: (i + 2) % 7
      }))
    const { container } = renderWithCore(
      <SkinProvider skin="pixel">
        <HeatmapPainter cells={small(1)} cols={3} months={[]} weekdays={WD} label="a" />
        <HeatmapPainter cells={small(1)} cols={3} months={[]} weekdays={WD} label="b" />
      </SkinProvider>
    )
    const ids = [...container.querySelectorAll('symbol')].map((s) => s.id)
    expect(new Set(ids).size).toBe(6)
    const gardens = [...container.querySelectorAll('svg')].filter((g) => g.querySelector('symbol'))
    expect(gardens).toHaveLength(2)
    for (const g of gardens) {
      const own = new Set([...g.querySelectorAll('symbol')].map((s) => s.id))
      const uses = [...g.querySelectorAll('use[data-day]')]
      expect(uses).toHaveLength(14)
      for (const u of uses) expect(own.has((u.getAttribute('href') ?? '').slice(1))).toBe(true)
    }
    await expectNoAxeViolations(container)
  })
  it('SKN-07c bars are the pixel part and axe clean', async () => {
    const { container } = barsUi()
    expect(container.querySelector('.pq-bars')).toBeTruthy()
    await expectNoAxeViolations(container)
  })
})
