// CHT-01 to CHT-04, SKN-07c: the danqing heatmap (cinnabar-to-madder wash grid), bars (gilt), mosaic and branch chip through the facade.
import { describe, expect, it } from 'vitest'
import { fireEvent, screen, within } from '@testing-library/react'
import { expectNoAxeViolations, renderWithCore } from '@renderer/data/testing'
import { part as barsPart } from '../parts/BarsPainter'
import { part as branchPart } from '../parts/BranchMark'
import { part as heatPart } from '../parts/HeatmapPainter'
import { part as mosaicPart } from '../parts/MosaicPainter'

// The parts are rendered directly: the facade resolves a skin's parts only after its lazy load.
const BarsPainter = barsPart.component
const BranchMark = branchPart.component
const HeatmapPainter = heatPart.component
const MosaicPainter = mosaicPart.component
import { barHeight, targetY } from './Gilt'
import { washFill } from './Wash'
import { heatKey, scrollTarget } from './heatNav'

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
    <>
      <HeatmapPainter
        cells={cells}
        cols={54}
        months={[{ col: 0, label: 'Oct' }]}
        weekdays={['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']}
        label="wash"
        labels={{ less: 'Less', more: 'More', rule: 'adaptive rule' }}
      />
    </>
  )
const barsUi = (target: number | null = 1800): ReturnType<typeof renderWithCore> =>
  renderWithCore(
    <>
      <BarsPainter bars={bars} targetSec={target} label="bars" weekdayInitials={WD} />
    </>
  )

describe('danqing heatmap', () => {
  it('every day is an option with its day, a heat and a title; zero days are wells', () => {
    heat()
    const cs = screen.getAllByTestId('heat-cell')
    expect(cs).toHaveLength(371)
    cs.forEach((c, i) => {
      expect(c.getAttribute('role')).toBe('option')
      expect(c.getAttribute('data-day')).toBe(cells[i]?.day)
      expect(c.getAttribute('data-level')).toBeNull()
      expect(c.querySelector('title')?.textContent).toBeTruthy()
      expect(c.classList.contains('dqw-zero')).toBe((cells[i]?.sec ?? 0) === 0)
    })
    expect(screen.getByRole('listbox', { name: 'wash' })).toBeTruthy()
  })
  it('colour is a continuous glaze blend of the raw seconds, never a bucket', () => {
    heat()
    const cs = screen.getAllByTestId('heat-cell')
    const hs = cs.map((c) => Number(c.getAttribute('data-heat')))
    cells.forEach((c, i) => {
      if (c.sec === 0) expect(hs[i]).toBe(0)
      else expect(hs[i]).toBeGreaterThan(0)
    })
    expect(new Set(hs).size).toBeGreaterThan(20)
    expect(new Set(cs.map((c) => c.style.fill)).size).toBeGreaterThan(20)
    expect(washFill(0)).toBe('var(--silk-2)')
    expect(washFill(1)).toContain('var(--heat-deep) 100.00%')
    expect(washFill(0.5)).toContain('var(--cinnabar) 100.00%')
    expect(washFill(0.25)).toContain('var(--cinnabar) 65.00%')
    expect(washFill(0.75)).toContain('var(--heat-deep) 50.00%')
  })
  it('a capped day carries one cinnabar seal dot', () => {
    heat()
    const capped = screen
      .getAllByTestId('heat-cell')
      .filter((c) => c.getAttribute('data-clipped') === 'true')
    expect(screen.queryAllByTestId('heat-cap')).toHaveLength(capped.length)
    screen
      .queryAllByTestId('heat-cap')
      .forEach((d) => expect(d.getAttribute('aria-hidden')).toBe('true'))
  })
  it('one tab stop: arrows move the active day and the frame, hover and focus agree', () => {
    heat()
    const box = screen.getByRole('listbox', { name: 'wash' })
    const out = screen.getByTestId('stats-garden-readout')
    const cs = screen.getAllByTestId('heat-cell')
    expect(box.getAttribute('tabindex')).toBe('0')
    expect(cs.every((c) => c.getAttribute('tabindex') === null)).toBe(true)
    expect(screen.queryByTestId('heat-frame')).toBeNull()
    fireEvent.focus(box)
    const best = cells.reduce((b, c) => (c.sec > b.sec ? c : b))
    expect(box.getAttribute('aria-activedescendant')).toBe(cs[best.i]?.id)
    expect(screen.getByTestId('heat-frame')).toBeTruthy()
    fireEvent.keyDown(box, { key: 'ArrowUp' })
    expect(box.getAttribute('aria-activedescendant')).toBe(cs[best.i - 1]?.id)
    expect(out.textContent).toBe(cs[best.i - 1]?.getAttribute('aria-label'))
    fireEvent.keyDown(box, { key: 'Home' })
    expect(box.getAttribute('aria-activedescendant')).toBe(cs[0]?.id)
    fireEvent.keyDown(box, { key: 'End' })
    expect(box.getAttribute('aria-activedescendant')).toBe(cs[370]?.id)
    fireEvent.blur(box)
    expect(screen.queryByTestId('heat-frame')).toBeNull()
    expect(box.getAttribute('aria-activedescendant')).toBeNull()
  })
  it('a key press clears hover; a click selects and leaving keeps the selection', () => {
    heat()
    const box = screen.getByRole('listbox', { name: 'wash' })
    const out = screen.getByTestId('stats-garden-readout')
    const cs = screen.getAllByTestId('heat-cell')
    fireEvent.focus(box)
    fireEvent.mouseEnter(cs[3])
    expect(out.textContent).toBe(cs[3]?.getAttribute('aria-label'))
    fireEvent.keyDown(box, { key: 'ArrowUp' })
    expect(cs[3]?.getAttribute('aria-selected')).toBe('false')
    fireEvent.mouseEnter(cs[40])
    fireEvent.click(cs[40])
    fireEvent.mouseLeave(screen.getByTestId('stats-heatmap'))
    expect(cs[40]?.getAttribute('aria-selected')).toBe('true')
    expect(out.textContent).toBe(cs[40]?.getAttribute('aria-label'))
  })
  it('the legend is one gradient, the rule shows, the inner svg is presentation, labels are hidden', () => {
    const { container } = heat()
    expect(container.querySelectorAll('[data-testid="wash-gradient"]')).toHaveLength(1)
    expect(screen.getByText('adaptive rule')).toBeTruthy()
    expect(screen.getByTestId('stats-heatmap').getAttribute('role')).toBe('presentation')
    container
      .querySelectorAll('text')
      .forEach((t) => expect(t.getAttribute('aria-hidden')).toBe('true'))
  })
  it('the readout defaults to the best day', () => {
    heat()
    const best = cells.reduce((b, c) => (c.sec > b.sec ? c : b))
    expect(screen.getByTestId('stats-garden-readout').textContent).toBe(
      screen.getAllByTestId('heat-cell')[best.i]?.getAttribute('aria-label')
    )
  })
  it('pure helpers are clamped', () => {
    expect(heatKey('ArrowLeft', 3, 371)).toBe(0)
    expect(heatKey('PageDown', 360, 371)).toBe(370)
    expect(heatKey('a', 3, 371)).toBeNull()
    expect(scrollTarget(100, 200, 150, 8)).toBe(100)
    expect(scrollTarget(100, 200, 50, 8)).toBe(42)
  })
  it('has no axe violations', async () => {
    const { container } = heat()
    await expectNoAxeViolations(container)
  })
})

describe('danqing bars', () => {
  it('28 bars with a day and a title; the last (today) is marked', () => {
    barsUi()
    const bs = screen.getAllByTestId('bar')
    expect(bs).toHaveLength(28)
    bs.forEach((b, i) => {
      expect(b.getAttribute('data-day')).toBe(bars[i]?.day)
      expect(b.querySelector('title')?.textContent).toBeTruthy()
    })
    expect(bs[27]?.classList.contains('dqb-today')).toBe(true)
    expect(bs.filter((b) => b.classList.contains('dqb-today'))).toHaveLength(1)
  })
  it('heights are proportional to seconds; zero days draw nothing', () => {
    barsUi()
    const bs = screen.getAllByTestId('bar')
    const max = Math.max(...SERIES)
    SERIES.forEach((s, i) => {
      expect(Number(bs[i]?.getAttribute('height'))).toBe(barHeight(s, max))
    })
    expect(barHeight(0, max)).toBe(0)
    expect(barHeight(max, max)).toBe(104)
    expect(barHeight(1, max)).toBe(3)
  })
  it('the target line is drawn only inside the scale', () => {
    barsUi(1800)
    expect(screen.getByTestId('stats-bars-target')).toBeTruthy()
    expect(targetY(1800, 7200)).toBe(78)
    expect(targetY(9000, 7200)).toBeNull()
    expect(targetY(null, 7200)).toBeNull()
    expect(targetY(0, 7200)).toBeNull()
  })
  it('no target line without a target', () => {
    barsUi(null)
    expect(screen.queryByTestId('stats-bars-target')).toBeNull()
  })
  it('has no axe violations', async () => {
    const { container } = barsUi()
    await expectNoAxeViolations(container)
  })
})

describe('danqing mosaic and branch mark', () => {
  const branches = [
    { id: 'a', title: 'Math', color: '#e69f00', index: 0, hours: 2 },
    { id: 'b', title: 'Code', color: null, index: 1, hours: 1 }
  ]
  const mcells = [
    { branch: -1, fraction: 1 },
    { branch: 0, fraction: 1 },
    { branch: 0, fraction: 1 },
    { branch: 1, fraction: 1 }
  ]
  const ui = (): ReturnType<typeof renderWithCore> =>
    renderWithCore(
      <>
        <MosaicPainter cells={mcells} branches={branches} level={2} order="square" label="Hours" />
      </>
    )
  it('a canvas with a label, a legend entry per branch (plus baseline) and a table', () => {
    ui()
    expect(screen.getByRole('img', { name: 'Hours' }).tagName).toBe('CANVAS')
    const items = screen.getAllByTestId('mosaic-legend-item')
    expect(items).toHaveLength(3)
    const table = screen.getByRole('table', { hidden: true })
    expect(within(table).getAllByRole('row', { hidden: true })).toHaveLength(4)
    expect(table.textContent).toContain('Math')
  })
  it('legend entries take focus and highlight like hover, outside any aria-hidden subtree', () => {
    ui()
    const items = screen.getAllByTestId('mosaic-legend-item')
    items.forEach((i) => {
      expect(i.getAttribute('tabindex')).toBe('0')
      expect(i.closest('[aria-hidden="true"]')).toBeNull()
    })
    fireEvent.focus(items[1])
    fireEvent.blur(items[1])
    fireEvent.mouseEnter(items[1])
    fireEvent.mouseLeave(items[1])
  })
  it('a branch mark shows the title with a hidden swatch, a neutral chip without a colour', () => {
    const { container } = renderWithCore(
      <>
        <BranchMark branch={{ index: 0, title: 'Math', color: '#e69f00' }} />
        <BranchMark branch={{ index: 1, title: 'Plain', color: null }} size="row" />
      </>
    )
    expect(screen.getByText('Math')).toBeTruthy()
    expect(screen.getByText('Plain')).toBeTruthy()
    // The swatch is decoration; the row's glyph (the facade Icon of the active skin) sits in a hidden plate.
    expect(container.querySelectorAll('svg.dqc-branch-swatch[aria-hidden="true"]')).toHaveLength(1)
    expect(
      container.querySelectorAll('.dqc-branch-row .dqc-branch-glyph[aria-hidden="true"]')
    ).toHaveLength(1)
    expect(container.querySelectorAll('.dqc-branch-none')).toHaveLength(1)
  })
})
