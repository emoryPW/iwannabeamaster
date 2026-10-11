// BEN-UI: the Benchmarks page and editor (T20).
import { useEffect } from 'react'
import { describe, expect, it } from 'vitest'
import { fireEvent, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import type { Id } from '@shared/types'
import {
  createTestCore,
  expectNoAxeViolations,
  renderWithCore,
  settle,
  TEST_NOW,
  type TestCore
} from '@renderer/data/testing'
import { CoreContext, emitIntent, useCore } from '@renderer/data'
import BenchmarkHost from './host'
import BenchmarksPage from './index'

const HOUR = 3600_000

async function world(): Promise<{ core: TestCore; root: Id; child: Id }> {
  const core = createTestCore()
  await core.dispatch({ t: 'mastery.create', title: 'Piano', lang: 'en' })
  const root = [...core.store.toSaveData().nodes].find((n) => n.parentId === null)?.id as Id
  await core.dispatch({ t: 'node.create', parentId: root, title: 'Scales', targetMin: 6000 })
  const child = [...core.store.toSaveData().nodes].find((n) => n.title === 'Scales')?.id as Id
  return { core, root, child }
}

const bench = (
  core: TestCore,
  nodeId: Id,
  thresholdMin: number,
  extra: { targetDate?: string } = {}
) =>
  core.dispatch({
    t: 'benchmark.create',
    nodeId,
    label: `B${thresholdMin}`,
    thresholdMin,
    ...extra
  })

const mount = (core: TestCore) =>
  renderWithCore(
    <main>
      <BenchmarksPage />
      <BenchmarkHost />
    </main>,
    { core }
  )

const rowOf = (label: string): HTMLElement =>
  screen.getByRole('heading', { name: label }).closest('li') as HTMLElement

describe('BEN-UI-01 editor', () => {
  it('rejects a threshold above the node target', async () => {
    const { core, child } = await world()
    mount(core)
    await settle(() => emitIntent('benchmarkEditor', { nodeId: child }))
    const user = userEvent.setup()
    await user.type(screen.getByLabelText('Label'), 'Too far')
    await user.type(screen.getByTestId('duration-input'), '101')
    expect(screen.getByRole('alert')).toBeTruthy()
    expect(screen.getByTestId<HTMLButtonElement>('benchmark-editor-save').disabled).toBe(true)
    expect(core.store.toSaveData().benchmarks).toHaveLength(0)
  })

  it('offers the 100/200/300 h chips only when they fit and saves from a chip', async () => {
    const { core, root, child } = await world()
    mount(core)
    await settle(() => emitIntent('benchmarkEditor', { nodeId: child }))
    expect(screen.getByTestId('benchmark-chip-100')).toBeTruthy()
    expect(screen.queryByTestId('benchmark-chip-200')).toBeNull()
    await settle(() => emitIntent('benchmarkEditor', { nodeId: root }))
    expect(screen.getByTestId('benchmark-chip-300')).toBeTruthy()
    const user = userEvent.setup()
    await user.type(screen.getByLabelText('Label'), 'First hundred')
    await user.click(screen.getByTestId('benchmark-chip-100'))
    await user.click(screen.getByTestId('benchmark-editor-save'))
    await settle()
    expect(core.store.toSaveData().benchmarks.map((b) => b.thresholdMin)).toEqual([6000])
    expect(screen.queryByTestId('benchmark-editor')).toBeNull()
  })

  it('does not save the label on Enter during IME composition', async () => {
    const { core, root } = await world()
    mount(core)
    await settle(() => emitIntent('benchmarkEditor', { nodeId: root }))
    const user = userEvent.setup()
    const label = screen.getByLabelText('Label')
    await user.type(label, '练习')
    await user.click(screen.getByTestId('benchmark-chip-100'))
    fireEvent.keyDown(label, { key: 'Enter', isComposing: true })
    fireEvent.keyDown(label, { key: 'Enter', keyCode: 229 })
    await settle()
    expect(core.store.toSaveData().benchmarks).toHaveLength(0)
    fireEvent.keyDown(label, { key: 'Enter' })
    await settle()
    expect(core.store.toSaveData().benchmarks).toHaveLength(1)
  })

  it('shows BENCHMARK_LIMIT when a node is full', async () => {
    const { core, root } = await world()
    for (let i = 1; i <= 20; i++) await bench(core, root, 60 * i)
    mount(core)
    await settle(() => emitIntent('benchmarkEditor', { nodeId: root }))
    const user = userEvent.setup()
    await user.type(screen.getByLabelText('Label'), 'One more')
    await user.click(screen.getByTestId('benchmark-chip-100'))
    await user.click(screen.getByTestId('benchmark-editor-save'))
    await settle()
    expect(screen.getByText(/as many benchmarks as it can hold/)).toBeTruthy()
    expect(core.store.toSaveData().benchmarks).toHaveLength(20)
  })

  it('edits an existing benchmark', async () => {
    const { core, root } = await world()
    await bench(core, root, 120)
    const id = core.store.toSaveData().benchmarks[0]?.id ?? ''
    mount(core)
    await settle(() => emitIntent('benchmarkEditor', { benchmarkId: id }))
    const user = userEvent.setup()
    const label = screen.getByLabelText('Label')
    await user.clear(label)
    await user.type(label, 'Renamed')
    await user.click(screen.getByTestId('benchmark-editor-save'))
    await settle()
    expect(core.store.toSaveData().benchmarks[0]?.label).toBe('Renamed')
  })
})

describe('BEN-UI-02 list', () => {
  it('shows an empty state and opens the editor from the add button', async () => {
    const { core } = await world()
    mount(core)
    expect(screen.getByTestId('benchmarks-empty')).toBeTruthy()
    expect(screen.getByTestId('benchmarks-empty').querySelector('[data-empty-icon]')).not.toBeNull()
    await userEvent.setup().click(screen.getAllByTestId('benchmark-add')[0])
    expect(screen.getByTestId('benchmark-editor')).toBeTruthy()
  })

  it('shows status badges and words a past date gently', async () => {
    const { core, root } = await world()
    await core.dispatch({ t: 'session.addBaseline', nodeId: root, durationSec: 3600 })
    await core.dispatch({ t: 'benchmark.create', nodeId: root, label: 'Done', thresholdMin: 30 })
    await bench(core, root, 6000, { targetDate: '2026-04-01' })
    await core.dispatch({
      t: 'benchmark.create',
      nodeId: root,
      label: 'Late',
      thresholdMin: 12000,
      targetDate: '2026-03-01'
    })
    mount(core)
    expect(within(rowOf('Done')).getByTestId('benchmark-status').textContent).toBe('Reached')
    expect(within(rowOf('B6000')).getByTestId('benchmark-status').textContent).toBe('Upcoming')
    const late = rowOf('Late')
    expect(within(late).getByTestId('benchmark-status').textContent).toBe('Past target date')
    expect(late.textContent).not.toMatch(/overdue/i)
    expect(within(rowOf('B6000')).getByTestId('benchmark-target').textContent).toMatch(/a day/)
  })

  it('explains whether it counts for Steam, with the reason', async () => {
    const { core, root } = await world()
    await bench(core, root, 1) // under 1 h above the start
    await bench(core, root, 300) // fine, not reached yet
    await bench(core, root, 120) // fine, reached below
    await core.dispatch({
      t: 'session.addManual',
      nodeId: root,
      startedAt: TEST_NOW - 5 * HOUR,
      durationSec: 3 * 3600
    })
    mount(core)
    const tooClose = within(rowOf('B1')).getByTestId('benchmark-steam')
    expect(tooClose.dataset.counts).toBe('false')
    expect(tooClose.textContent).toContain('Counts for Steam: no')
    expect(tooClose.textContent).toContain('less than 1 h above')
    const notYet = within(rowOf('B300')).getByTestId('benchmark-steam')
    expect(notYet.textContent).toContain('Counts for Steam: no')
    expect(notYet.textContent).toContain('counts once you reach it')
    const yes = within(rowOf('B120')).getByTestId('benchmark-steam')
    expect(yes.dataset.counts).toBe('true')
    expect(yes.textContent).toContain('Counts for Steam: yes')
    expect(yes.textContent).toContain('at least 1 h above')
  })

  it('notes the HOURS rung on a mastery root only', async () => {
    const { core, root, child } = await world()
    await core.dispatch({
      t: 'benchmark.create',
      nodeId: root,
      label: 'Hundred',
      thresholdMin: 6000
    })
    await core.dispatch({
      t: 'benchmark.create',
      nodeId: child,
      label: 'Child',
      thresholdMin: 6000
    })
    await core.dispatch({ t: 'benchmark.create', nodeId: root, label: 'Odd', thresholdMin: 6001 })
    mount(core)
    expect(within(rowOf('Hundred')).getByTestId('benchmark-rung').textContent).toContain(
      'The First Percent'
    )
    expect(within(rowOf('Child')).queryByTestId('benchmark-rung')).toBeNull()
    expect(within(rowOf('Odd')).queryByTestId('benchmark-rung')).toBeNull()
  })

  it('deletes with Undo', async () => {
    const { core, root } = await world()
    await bench(core, root, 120)
    mount(core)
    const user = userEvent.setup()
    await user.click(within(rowOf('B120')).getByRole('button', { name: 'Delete' }))
    expect(screen.queryByRole('heading', { name: 'B120' })).toBeNull()
    await user.click(screen.getByRole('button', { name: 'Undo' }))
    await settle()
    expect(screen.getByRole('heading', { name: 'B120' })).toBeTruthy()
  })

  it('is axe clean, page and editor', async () => {
    const { core, root } = await world()
    await bench(core, root, 6000, { targetDate: '2026-03-01' })
    const { container } = mount(core)
    await expectNoAxeViolations(container)
    await settle(() => emitIntent('benchmarkEditor', { nodeId: root }))
    await expectNoAxeViolations(screen.getByTestId('benchmark-editor'))
  })
})

describe('BEN-UI-03 cleanup', () => {
  it('words the reached date in the local time zone', async () => {
    const { core, root } = await world()
    await core.dispatch({ t: 'session.addBaseline', nodeId: root, durationSec: 3600 })
    await core.dispatch({ t: 'benchmark.create', nodeId: root, label: 'Done', thresholdMin: 30 })
    const Shifted = (): React.JSX.Element => {
      const base = useCore()
      const value = { ...base, ctx: { ...base.ctx, tzOffsetMin: () => 14 * 60 } }
      return (
        <CoreContext.Provider value={value}>
          <BenchmarksPage />
        </CoreContext.Provider>
      )
    }
    renderWithCore(
      <main>
        <Shifted />
      </main>,
      { core }
    )
    const utc = new Date(TEST_NOW).toISOString().slice(0, 10)
    const local = new Date(TEST_NOW + 14 * HOUR).toISOString().slice(0, 10)
    const text = rowOf('Done').textContent ?? ''
    const day = (iso: string): string => String(Number(iso.slice(8)))
    if (utc !== local) expect(text).toContain(`${day(local)}`)
    expect(text).toMatch(/Reached on/)
  })

  it('does not say a reached benchmark counts once reached', async () => {
    const { core, root } = await world()
    await core.dispatch({ t: 'session.addBaseline', nodeId: root, durationSec: 3 * 3600 })
    await core.dispatch({ t: 'benchmark.create', nodeId: root, label: 'Early', thresholdMin: 120 })
    mount(core)
    const steam = within(rowOf('Early')).getByTestId('benchmark-steam')
    expect(within(rowOf('Early')).getByTestId('benchmark-status').textContent).toBe('Reached')
    expect(steam.textContent).not.toContain('counts once you reach it')
    expect(steam.textContent).toContain('Only time that counts for Steam')
  })

  it('does not offer sub-goals of an archived mastery', async () => {
    const { core, root } = await world()
    const other = await core.dispatch({ t: 'mastery.create', title: 'Chess', lang: 'en' })
    expect(other.ok).toBe(true)
    await core.dispatch({ t: 'node.archive', id: root, archived: true })
    mount(core)
    await userEvent.setup().click(screen.getAllByTestId('benchmark-add')[0])
    const editor = screen.getByTestId('benchmark-editor')
    await userEvent.setup().click(within(editor).getAllByRole('combobox')[0])
    expect(screen.queryByText('Scales')).toBeNull()
    expect(screen.queryByText('Piano')).toBeNull()
  })
})

describe('BEN-UI-04 read-only', () => {
  it('disables add, edit and delete and shows the read-only line', async () => {
    const { core, root } = await world()
    await bench(core, root, 120)
    const Flip = (): null => {
      const base = useCore()
      useEffect(() => {
        base.mirror.setState({ readonly: true })
      }, [base])
      return null
    }
    renderWithCore(
      <main>
        <BenchmarksPage />
        <Flip />
      </main>,
      { core }
    )
    await settle()
    expect(screen.getByText('This save is read-only, so benchmarks cannot change.')).toBeTruthy()
    expect(screen.getByTestId<HTMLButtonElement>('benchmark-add').disabled).toBe(true)
    const row = rowOf('B120')
    expect(within(row).getByRole<HTMLButtonElement>('button', { name: 'Edit' }).disabled).toBe(true)
    expect(within(row).getByRole<HTMLButtonElement>('button', { name: 'Delete' }).disabled).toBe(
      true
    )
  })
})

describe('BEN-UI-05 status chips and sprites', () => {
  it('words and draws each status', async () => {
    const { core, root } = await world()
    await core.dispatch({ t: 'session.addBaseline', nodeId: root, durationSec: 3600 })
    await core.dispatch({ t: 'benchmark.create', nodeId: root, label: 'Done', thresholdMin: 30 })
    await bench(core, root, 6000)
    await core.dispatch({
      t: 'benchmark.create',
      nodeId: root,
      label: 'Late',
      thresholdMin: 12000,
      targetDate: '2026-03-01'
    })
    mount(core)
    const list = screen.getByTestId('benchmark-list')
    expect(list.getAttribute('aria-label')).toBe('Your benchmarks')
    const expected: Record<string, [string, string]> = {
      Done: ['reached', 'Reached'],
      B6000: ['upcoming', 'Upcoming'],
      Late: ['overdue', 'Past target date']
    }
    for (const [label, [status, text]] of Object.entries(expected)) {
      const row = rowOf(label)
      expect(row.dataset.status).toBe(status)
      const chip = within(row).getByTestId('benchmark-status')
      expect(chip.textContent).toBe(text)
      expect(chip.querySelector('svg, [data-icon]')).toBeNull()
      expect(row.querySelector('.pq-bm-sprite')?.getAttribute('aria-hidden')).toBe('true')
      expect(row.querySelector('.pq-bm-sprite')?.getAttribute('data-status')).toBe(status)
    }
    expect(list.textContent).not.toMatch(/overdue/i)
  })
})
