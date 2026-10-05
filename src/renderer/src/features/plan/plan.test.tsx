// PLN-UI: the Plan page and the block editor (T27) on the memory transport.
import { describe, expect, it } from 'vitest'
import { fireEvent, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import type { Id, PlanBlock } from '@shared/types'
import { emitIntent } from '@renderer/data'
import {
  createTestCore,
  expectNoAxeViolations,
  renderWithCore,
  settle,
  type TestCore
} from '@renderer/data/testing'
import PlanHost from './host'
import PlanPage from './index'

const MIN = 60_000
const TODAY = '2026-03-10'
const YESTERDAY = '2026-03-09' // a Monday

async function world(lang: 'en' | 'zh-CN' = 'en'): Promise<{ core: TestCore; a: Id; b: Id }> {
  const core = createTestCore({ lang })
  await core.dispatch({ t: 'mastery.create', title: 'AI', lang, templateId: 'ai' })
  await core.dispatch({ t: 'meta.mark', key: 'firstRunDone' })
  const leaves = [...core.store.state().nodes.values()].filter(
    (n) => n.parentId !== null && n.deletedAt === null
  )
  return { core, a: leaves[0]?.id ?? '', b: leaves[1]?.id ?? '' }
}

const mount = (core: TestCore) =>
  renderWithCore(
    <main>
      <PlanPage />
      <PlanHost />
    </main>,
    { core }
  )

const blocks = (core: TestCore): PlanBlock[] =>
  [...core.store.state().planBlocks.values()].filter((b) => b.deletedAt === null)

async function addBlock(
  core: TestCore,
  nodeId: Id,
  day: string,
  plannedMin: number,
  startMin: number | null = null
) {
  const r = await core.dispatch({ t: 'plan.create', nodeId, day, startMin, plannedMin })
  if (!r.ok) throw new Error(`plan.create ${r.code}`)
  const id = r.value.applied?.patch.planBlocks?.[0]?.id
  if (!id) throw new Error('no block id')
  return id
}

/** Minute by minute, as the timer bar tests do (a big jump reads as sleep). */
async function run(core: TestCore, minutes: number): Promise<void> {
  for (let i = 0; i < minutes; i++) {
    core.clock.advance(MIN)
    await settle(() => core.transport.tick())
  }
}

async function openEditor(nodeId: Id, day?: string): Promise<void> {
  await settle(() => emitIntent('planEditor', { nodeId, ...(day ? { day } : {}) }))
}
const setDate = (day: string): void => {
  fireEvent.change(screen.getByLabelText('Date'), { target: { value: day } })
}
const save = async (): Promise<void> => {
  await userEvent.setup().click(screen.getByTestId('plan-editor-save'))
  await settle()
}
const chip = (n: number) => screen.getByTestId(`plan-weekday-${n}`)

describe('PLN-UI-01 editor creates blocks', () => {
  it('creates a block for today and one for tomorrow', async () => {
    const { core, a } = await world()
    mount(core)
    await openEditor(a)
    await save()
    await openEditor(a)
    setDate('2026-03-11')
    fireEvent.change(screen.getByLabelText('Start time (optional)'), { target: { value: '09:30' } })
    await save()
    const days = blocks(core)
      .map((b) => b.day)
      .sort()
    expect(days).toEqual([TODAY, '2026-03-11'])
    expect(blocks(core).find((b) => b.day === '2026-03-11')?.startMin).toBe(570)
    expect(screen.getByTestId('plan-day-2026-03-11')).toBeInTheDocument()
  })

  it('edits a block through the editor', async () => {
    const { core, a, b } = await world()
    const id = await addBlock(core, a, TODAY, 30)
    mount(core)
    await settle(() => emitIntent('planEditor', { blockId: id }))
    expect(screen.queryByTestId('plan-repeat')).toBeNull()
    const user = userEvent.setup()
    await user.type(screen.getByLabelText('Note (optional)'), 'scales')
    await save()
    expect(blocks(core)[0]?.note).toBe('scales')
    expect(blocks(core)[0]?.nodeId).toBe(a)
    expect(b).toBeTruthy()
  })
})

describe('PLN-UI-02 repeat', () => {
  async function repeat(startDay: string, weeks: string) {
    const { core, a } = await world()
    mount(core)
    await openEditor(a, startDay)
    for (const d of [1, 3, 5]) fireEvent.click(chip(d))
    fireEvent.change(screen.getByTestId('plan-weeks'), { target: { value: weeks } })
    return core
  }

  it('Mon/Wed/Fri for 4 weeks makes 12 blocks that share a batch; Undo removes them', async () => {
    const core = await repeat(YESTERDAY, '4')
    expect(screen.getByTestId('plan-repeat-count')).toHaveTextContent('12 blocks')
    await save()
    const all = blocks(core)
    expect(all).toHaveLength(12)
    expect(new Set(all.map((b) => b.batchId)).size).toBe(1)
    expect(all[0]?.batchId).not.toBeNull()
    await userEvent.setup().click(screen.getByRole('button', { name: 'Undo' }))
    await settle()
    expect(blocks(core)).toHaveLength(0)
  })

  it('a Wednesday start gives 11', async () => {
    const core = await repeat('2026-03-11', '4')
    expect(screen.getByTestId('plan-repeat-count')).toHaveTextContent('11 blocks')
    await save()
    expect(blocks(core)).toHaveLength(11)
  })

  it('more than 100 blocks is refused with the localized text, before any dispatch', async () => {
    const { core, a } = await world()
    mount(core)
    await openEditor(a, YESTERDAY)
    for (const d of [1, 2, 3, 4, 5, 6, 7]) fireEvent.click(chip(d))
    fireEvent.change(screen.getByTestId('plan-weeks'), { target: { value: '15' } })
    expect(screen.getByTestId('plan-repeat-error')).toHaveTextContent(
      'That would be 105 blocks. Pick up to 100.'
    )
    const button = screen.getByTestId<HTMLButtonElement>('plan-editor-save')
    expect(button.disabled).toBe(true)
    fireEvent.click(button)
    await settle()
    expect(blocks(core)).toHaveLength(0)
  })
})

describe('PLN-UI-03 overlap warning', () => {
  it('warns and still saves', async () => {
    const { core, a, b } = await world()
    await addBlock(core, b, TODAY, 60, 600)
    mount(core)
    await openEditor(a)
    fireEvent.change(screen.getByLabelText('Start time (optional)'), { target: { value: '10:30' } })
    expect(screen.getByTestId('plan-overlap-warning')).toBeInTheDocument()
    await save()
    expect(blocks(core)).toHaveLength(2)
    const rows = screen.getAllByTestId(/^plan-overlap-(?!warning)/)
    expect(rows).toHaveLength(2)
  })
})

describe('PLN-UI-04 progress follows logged time', () => {
  it('a running timer moves the bar, a stopped one fills it, a check-off keeps the minutes', async () => {
    const { core, a } = await world()
    const id = await addBlock(core, a, TODAY, 60, 540)
    const other = await addBlock(core, a, TODAY, 60, 600)
    mount(core)
    const bar = (blockId: Id): HTMLElement =>
      within(screen.getByTestId(`plan-block-${blockId}`)).getByRole('progressbar')
    expect(bar(id)).toHaveAttribute('aria-valuenow', '0')
    const started = await core.dispatch({ t: 'timer.start', nodeId: a, mode: 'stopwatch' })
    expect(started.ok).toBe(true)
    await settle()
    await run(core, 30)
    expect(Number(bar(id).getAttribute('aria-valuenow'))).toBeCloseTo(0.5, 1)
    expect(screen.getByTestId(`plan-status-${id}`)).toHaveTextContent('In progress')
    await run(core, 31)
    await settle(() => core.dispatch({ t: 'timer.stop' }))
    expect(bar(id)).toHaveAttribute('aria-valuenow', '1')
    expect(screen.getByTestId(`plan-status-${id}`)).toHaveTextContent('Done')
    // The second block got the remaining minute only; checking it off keeps the logged minutes.
    const before = screen.getByTestId(`plan-logged-${other}`).textContent
    await userEvent.setup().click(screen.getByTestId(`plan-done-${other}`))
    await settle()
    expect(screen.getByTestId(`plan-status-${other}`)).toHaveTextContent('Done')
    expect(screen.getByTestId(`plan-logged-${other}`).textContent).toBe(before)
    expect(screen.getByTestId(`plan-start-${id}`)).toBeInTheDocument()
  })

  it('a check-off does not take time from an open block', async () => {
    const { core, a } = await world()
    const first = await addBlock(core, a, TODAY, 30, 540)
    const second = await addBlock(core, a, TODAY, 30, 600)
    await core.dispatch({ t: 'timer.start', nodeId: a, mode: 'stopwatch' })
    await run(core, 30)
    await core.dispatch({ t: 'timer.stop' })
    mount(core)
    expect(screen.getByTestId(`plan-status-${first}`)).toHaveTextContent('Done')
    await userEvent.setup().click(screen.getByTestId(`plan-done-${second}`))
    await settle()
    expect(screen.getByTestId(`plan-status-${first}`)).toHaveTextContent('Done')
    expect(
      within(screen.getByTestId(`plan-block-${first}`)).getByRole('progressbar')
    ).toHaveAttribute('aria-valuenow', '1')
  })
})

describe('PLN-UI-05 status words and Move to today', () => {
  it('reads Planned today and Not done earlier; Move to today moves it', async () => {
    const { core, a } = await world()
    const now = await addBlock(core, a, TODAY, 30, 600)
    const past = await addBlock(core, a, YESTERDAY, 30, 600)
    mount(core)
    expect(screen.getByTestId(`plan-status-${now}`)).toHaveTextContent('Planned')
    expect(screen.getByTestId(`plan-status-${past}`)).toHaveTextContent('Not done')
    expect(screen.getByText('Earlier')).toBeInTheDocument()
    expect(screen.queryByTestId(`plan-start-${past}`)).toBeNull()
    expect(screen.getByTestId(`plan-start-${now}`)).toBeInTheDocument()
    await userEvent.setup().click(screen.getByTestId(`plan-move-${past}`))
    await settle()
    expect(core.store.state().planBlocks.get(past)?.day).toBe(TODAY)
    expect(screen.getByTestId(`plan-status-${past}`)).toHaveTextContent('Planned')
    expect(screen.queryByTestId(`plan-move-${past}`)).toBeNull()
  })

  it('moves a week at a time', async () => {
    const { core, a } = await world()
    await addBlock(core, a, TODAY, 30)
    mount(core)
    const user = userEvent.setup()
    expect(screen.getByTestId('plan-day-2026-03-10')).toBeInTheDocument()
    await user.click(screen.getByTestId('plan-next'))
    expect(screen.queryByTestId('plan-day-2026-03-10')).toBeInTheDocument()
    expect(screen.getByTestId('plan-day-2026-03-31')).toBeInTheDocument()
    await user.click(screen.getByTestId('plan-prev'))
    await user.click(screen.getByTestId('plan-prev'))
    expect(screen.getByTestId('plan-day-2026-03-03')).toBeInTheDocument()
    await user.click(screen.getByTestId('plan-today'))
    expect(screen.getByTestId('plan-day-2026-03-24')).toBeInTheDocument()
  })

  it('disables Start timer with a reason for an archived goal', async () => {
    const { core, a } = await world()
    const id = await addBlock(core, a, TODAY, 30)
    await core.dispatch({ t: 'node.archive', id: a, archived: true })
    mount(core)
    expect(screen.getByTestId(`plan-start-${id}`)).toBeDisabled()
    expect(
      screen.getByText('This goal is archived. Restore it to start a timer.')
    ).toBeInTheDocument()
  })
})

describe('PLN-UI-06 delete', () => {
  it('shows Undo and brings the block back', async () => {
    const { core, a } = await world()
    const id = await addBlock(core, a, TODAY, 30)
    mount(core)
    const user = userEvent.setup()
    await user.click(screen.getByTestId(`plan-delete-${id}`))
    await settle()
    expect(blocks(core)).toHaveLength(0)
    await user.click(screen.getByRole('button', { name: 'Undo' }))
    await settle()
    expect(blocks(core)).toHaveLength(1)
  })

  it('"This and the following" keeps past blocks', async () => {
    const { core, a } = await world()
    const r = await core.dispatch({
      t: 'plan.createRepeated',
      nodeId: a,
      fromDay: YESTERDAY,
      weekdays: [1, 3, 5],
      weeks: 2,
      plannedMin: 30
    })
    expect(r.ok).toBe(true)
    expect(blocks(core)).toHaveLength(6)
    mount(core)
    const wed = blocks(core).find((b) => b.day === '2026-03-11')
    const user = userEvent.setup()
    await user.click(screen.getByTestId(`plan-delete-${wed?.id}`))
    await user.click(screen.getByTestId('plan-delete-following'))
    await settle()
    expect(blocks(core).map((b) => b.day)).toEqual([YESTERDAY])
  })

  it('"This block only" deletes one block of a series', async () => {
    const { core, a } = await world()
    await core.dispatch({
      t: 'plan.createRepeated',
      nodeId: a,
      fromDay: YESTERDAY,
      weekdays: [1, 3],
      weeks: 1,
      plannedMin: 30
    })
    mount(core)
    const wed = blocks(core).find((b) => b.day === '2026-03-11')
    const user = userEvent.setup()
    await user.click(screen.getByTestId(`plan-delete-${wed?.id}`))
    await user.click(screen.getByTestId('plan-delete-only'))
    await settle()
    expect(blocks(core)).toHaveLength(1)
  })
})

describe('PLN-UI-07 IME, zh-CN, axe', () => {
  it('Enter during IME composition does not save the note', async () => {
    const { core, a } = await world()
    mount(core)
    await openEditor(a)
    const note = screen.getByLabelText('Note (optional)')
    fireEvent.change(note, { target: { value: '练习' } })
    fireEvent.keyDown(note, { key: 'Enter', isComposing: true, keyCode: 229 })
    await settle()
    expect(blocks(core)).toHaveLength(0)
    fireEvent.keyDown(note, { key: 'Enter' })
    await settle()
    expect(blocks(core)).toHaveLength(1)
    expect(blocks(core)[0]?.note).toBe('练习')
  })

  it('renders in zh-CN with no missing keys', async () => {
    const { core, a } = await world('zh-CN')
    await addBlock(core, a, TODAY, 30, 600)
    await addBlock(core, a, YESTERDAY, 30)
    const { container } = mount(core)
    await openEditor(a)
    fireEvent.click(chip(1))
    const text = `${container.textContent}${document.body.textContent}`
    expect(text).toContain('已计划')
    expect(text).toContain('未完成')
    expect(text).toContain('移到今天')
    expect(text).toContain('更早')
    expect(text).toContain('重复')
    expect(text).toMatch(/\d+ 个计划块/)
    expect(text).not.toMatch(/\b(?:block|status|nav|group|editor|repeat)\.[a-zA-Z]+/)
  })

  it('has no axe violations on the page or the dialog', async () => {
    const { core, a } = await world()
    await addBlock(core, a, TODAY, 30, 600)
    await addBlock(core, a, YESTERDAY, 30)
    const { container } = mount(core)
    await expectNoAxeViolations(container)
    await openEditor(a)
    fireEvent.click(chip(2))
    await expectNoAxeViolations(document.body)
  })
})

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
