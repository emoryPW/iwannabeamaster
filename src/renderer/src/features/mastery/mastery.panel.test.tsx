import { act, fireEvent, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { useIntent } from '@renderer/data'
import { TEST_NOW, expectNoAxeViolations, settle } from '@renderer/data/testing'
import { TitleInput } from './TitleInput'
import { MasteryWorkspace } from './Workspace'
import { setupWorkspace, type Harness } from './testkit'

const sessions = (h: Harness): { nodeId: string; durationSec: number }[] =>
  h.core.store.toSaveData().sessions.filter((s) => s.deletedAt === null)

async function addHours(h: Harness, title: string): Promise<void> {
  const r = await h.core.dispatch({
    t: 'session.addManual',
    nodeId: h.node(title).id,
    startedAt: TEST_NOW - 3 * 3600_000,
    durationSec: 3600
  })
  if (!r.ok) throw new Error(r.code)
  await settle()
}

describe('MST-02 delete', () => {
  it('reassign is the default, keeps the hours and Undo returns them to the original nodes', async () => {
    const user = userEvent.setup()
    const h = await setupWorkspace()
    fireEvent.keyDown(h.row('Linear algebra'), { key: 'ArrowRight' })
    await addHours(h, 'Chapter 3 exercises')
    await user.click(h.row('Linear algebra'))
    await user.click(screen.getByTestId('node-delete'))
    expect(screen.getByTestId('delete-mode-reassign')).toBeChecked()
    await user.click(screen.getByTestId('delete-confirm'))
    await settle()
    expect(h.nodes().some((n) => n.title === 'Linear algebra')).toBe(false)
    expect(sessions(h).map((s) => s.nodeId)).toEqual([h.node('Math').id])
    expect(sessions(h)[0]?.durationSec).toBe(3600)
    await user.click(screen.getByTestId('toast-undo'))
    await settle()
    expect(sessions(h).map((s) => s.nodeId)).toEqual([h.node('Chapter 3 exercises').id])
    expect(h.nodes().some((n) => n.title === 'Linear algebra')).toBe(true)
  })

  it('cascade needs the typed title', async () => {
    const user = userEvent.setup()
    const h = await setupWorkspace()
    await addHours(h, 'Calculus and optimization')
    await user.click(h.row('Calculus and optimization'))
    await user.click(screen.getByTestId('node-delete'))
    await user.click(screen.getByTestId('delete-mode-cascade'))
    expect(screen.getByTestId('delete-confirm')).toBeDisabled()
    await user.type(screen.getByTestId('delete-confirm-input'), 'Calculus')
    expect(screen.getByTestId('delete-confirm')).toBeDisabled()
    await user.type(screen.getByTestId('delete-confirm-input'), ' and optimization')
    expect(screen.getByTestId('delete-confirm')).toBeEnabled()
    await user.click(screen.getByTestId('delete-confirm'))
    await settle()
    expect(h.nodes().some((n) => n.title === 'Calculus and optimization')).toBe(false)
    expect(sessions(h)).toHaveLength(0)
    expect(screen.getByTestId(`node-row-${h.node('Math').id}`)).toBeInTheDocument()
  })

  it('a mastery root can only be cascade-deleted, with its title', async () => {
    const user = userEvent.setup()
    const h = await setupWorkspace()
    await user.click(h.row('AI'))
    await user.click(screen.getByTestId('node-delete'))
    expect(screen.queryByTestId('delete-mode-reassign')).toBeNull()
    expect(screen.getByTestId('delete-confirm')).toBeDisabled()
    await user.click(screen.getByTestId('delete-cancel'))
    expect(screen.queryByTestId('delete-dialog')).toBeNull()
  })
})

describe('MST-03 keyboard map', () => {
  it('moves, expands, collapses and jumps', async () => {
    const h = await setupWorkspace()
    const math = h.row('Math')
    act(() => math.focus())
    fireEvent.keyDown(math, { key: 'ArrowDown' })
    expect(h.row('Linear algebra')).toHaveFocus()
    fireEvent.keyDown(h.row('Linear algebra'), { key: 'ArrowUp' })
    expect(h.row('Math')).toHaveFocus()
    // Math is open by default: Right enters the first child, Left goes back to the parent.
    fireEvent.keyDown(h.row('Math'), { key: 'ArrowRight' })
    expect(h.row('Linear algebra')).toHaveFocus()
    fireEvent.keyDown(h.row('Linear algebra'), { key: 'ArrowLeft' })
    expect(h.row('Math')).toHaveFocus()
    // Left on an open branch collapses it: its children are not rendered.
    fireEvent.keyDown(h.row('Math'), { key: 'ArrowLeft' })
    await settle()
    expect(screen.queryByText('Linear algebra', { selector: 'span' })).toBeNull()
    expect(h.row('Math')).toHaveAttribute('aria-expanded', 'false')
    fireEvent.keyDown(h.row('Math'), { key: 'ArrowDown' })
    expect(h.row('Computer Science')).toHaveFocus()
    fireEvent.keyDown(h.row('Computer Science'), { key: 'ArrowUp' })
    fireEvent.keyDown(h.row('Math'), { key: 'ArrowRight' })
    await settle()
    expect(h.row('Math')).toHaveAttribute('aria-expanded', 'true')
    fireEvent.keyDown(h.row('Math'), { key: 'End' })
    expect(document.activeElement).toBe(screen.getAllByRole('treeitem').at(-1))
    fireEvent.keyDown(document.activeElement as Element, { key: 'Home' })
    expect(h.row('AI')).toHaveFocus()
  })

  it('Enter edits the title and Delete opens the delete dialog', async () => {
    const h = await setupWorkspace()
    const cs = h.row('Computer Science')
    act(() => cs.focus())
    fireEvent.keyDown(cs, { key: 'Enter' })
    expect(screen.getByTestId('node-title')).toHaveFocus()
    expect(screen.getByTestId('node-title')).toHaveValue('Computer Science')
    fireEvent.keyDown(screen.getByTestId('node-title'), { key: 'Escape' })
    expect(cs).toHaveFocus()
    fireEvent.keyDown(cs, { key: 'Enter' })
    const input = screen.getByTestId('node-title')
    fireEvent.change(input, { target: { value: 'Oops typo' } })
    fireEvent.keyDown(input, { key: 'Escape' })
    await settle()
    expect(cs).toHaveFocus()
    expect(h.node('Computer Science').title).toBe('Computer Science')
    fireEvent.keyDown(cs, { key: 'Delete' })
    expect(screen.getByRole('dialog')).toHaveTextContent('Computer Science')
  })
})

describe('MST-04 move', () => {
  it('moves a goal under another and explains CYCLE and CROSS_MASTERY', async () => {
    const user = userEvent.setup()
    const h = await setupWorkspace()
    const other = await h.core.dispatch({
      t: 'mastery.create',
      title: 'Piano',
      lang: 'en'
    })
    expect(other.ok).toBe(true)
    await settle()
    await user.click(h.row('Linear algebra'))
    await user.selectOptions(screen.getByTestId('node-move'), h.node('Computer Science').id)
    await user.click(screen.getByTestId('node-move-go'))
    await settle()
    expect(h.node('Linear algebra').parentId).toBe(h.node('Computer Science').id)

    await user.click(h.row('Computer Science'))
    await user.selectOptions(screen.getByTestId('node-move'), h.node('Linear algebra').id)
    await user.click(screen.getByTestId('node-move-go'))
    await settle()
    expect(screen.getAllByTestId('toast').at(-1)).toHaveTextContent(
      "A goal can't be moved inside itself."
    )

    await user.click(h.row('Math'))
    await user.selectOptions(screen.getByTestId('node-move'), h.node('Piano').id)
    await user.click(screen.getByTestId('node-move-go'))
    await settle()
    expect(screen.getAllByTestId('toast').at(-1)).toHaveTextContent(
      "Goals can't move to a different mastery."
    )
    expect(h.node('Math').parentId).toBe(h.rootId)
  })

  it('explains DEPTH_LIMIT', async () => {
    const user = userEvent.setup()
    const h = await setupWorkspace()
    let parent = h.rootId
    for (let i = 0; i < 6; i++) {
      const r = await h.core.dispatch({
        t: 'node.create',
        parentId: parent,
        title: `Deep ${i}`,
        targetMin: 60
      })
      if (!r.ok) throw new Error(r.code)
      parent = r.value.applied?.patch.nodes?.[0]?.id ?? parent
    }
    await settle()
    await user.click(h.row('Math'))
    await user.selectOptions(screen.getByTestId('node-move'), parent)
    await user.click(screen.getByTestId('node-move-go'))
    await settle()
    expect(screen.getAllByTestId('toast').at(-1)).toHaveTextContent("That's as deep as goals go.")
  })
})

describe('MST-05 allocation', () => {
  it('flags over-allocation', async () => {
    const user = userEvent.setup()
    const h = await setupWorkspace()
    await user.click(h.row('Linear algebra'))
    const field = within(screen.getByTestId('node-target'))
    await user.clear(field.getByTestId('duration-input'))
    await user.type(field.getByTestId('duration-input'), '300h{Enter}')
    await settle()
    await user.click(h.row('Math'))
    expect(screen.getByTestId('alloc-over')).toHaveTextContent('50 h')
    expect(screen.getByTestId(`node-over-${h.node('Math').id}`)).toBeInTheDocument()
  })

  it('fills unplanned with a child and distributes evenly, with Undo', async () => {
    const user = userEvent.setup()
    const h = await setupWorkspace()
    await user.click(h.row('Linear algebra'))
    expect(screen.getByTestId('bar-segment-unplanned')).toHaveAttribute('data-hatched', 'true')
    await user.click(screen.getByTestId('alloc-fill'))
    await settle()
    const kids = h.nodes().filter((n) => n.parentId === h.node('Linear algebra').id)
    expect(kids.map((k) => k.targetMin).sort((a, b) => a - b)).toEqual([90, 14_910])
    await user.click(h.row('Linear algebra'))
    await user.click(screen.getByTestId('alloc-distribute'))
    await settle()
    const after = h.nodes().filter((n) => n.parentId === h.node('Linear algebra').id)
    expect(after.map((k) => k.targetMin)).toEqual([7500, 7500])
    await user.click(screen.getAllByTestId('toast-undo').at(-1) as HTMLElement)
    await settle()
    const undone = h.nodes().filter((n) => n.parentId === h.node('Linear algebra').id)
    expect(undone.map((k) => k.targetMin).sort((a, b) => a - b)).toEqual([90, 14_910])
  })
})

describe('MST-06 panel actions and plan', () => {
  it('Schedule this emits the intent with the node and the panel lists its next blocks', async () => {
    const user = userEvent.setup()
    const got = vi.fn()
    function Probe(): null {
      useIntent('planEditor', got)
      useIntent('manualEntry', got)
      useIntent('benchmarkEditor', got)
      return null
    }
    const h = await setupWorkspace((_c, id) => (
      <>
        <Probe />
        <MasteryWorkspace id={id} />
      </>
    ))
    const day = '2026-03-10'
    for (const startMin of [540, 600, 660, 720]) {
      await h.core.dispatch({
        t: 'plan.create',
        nodeId: h.node('Math').id,
        day,
        startMin,
        plannedMin: 30
      })
    }
    await settle()
    await user.click(h.row('Math'))
    const list = within(screen.getByTestId('node-plan'))
    expect(list.getAllByRole('listitem')).toHaveLength(3)
    expect(list.getByText('09:00', { exact: false })).toBeInTheDocument()
    expect(list.getAllByText('Planned')).toHaveLength(3)
    expect(list.getByText('and 1 more block')).toBeInTheDocument()
    await user.click(screen.getByTestId('schedule-this'))
    expect(got).toHaveBeenLastCalledWith({ nodeId: h.node('Math').id })
    await user.click(screen.getByTestId('manual-entry-open'))
    expect(got).toHaveBeenLastCalledWith({ nodeId: h.node('Math').id })
    await user.click(screen.getByTestId('benchmark-add'))
    expect(got).toHaveBeenCalledTimes(3)
  })

  it('starts the timer on the node', async () => {
    const user = userEvent.setup()
    const h = await setupWorkspace()
    await user.click(h.row('Math'))
    await user.click(screen.getByTestId('node-start-timer'))
    await settle()
    expect(h.core.transport.timer.view()).toMatchObject({
      kind: 'running',
      nodeId: h.node('Math').id
    })
  })

  it('shows benchmark flags on the row and in the panel', async () => {
    const user = userEvent.setup()
    const h = await setupWorkspace()
    await h.core.dispatch({
      t: 'benchmark.create',
      nodeId: h.node('Math').id,
      label: 'First 100',
      thresholdMin: 6000
    })
    await settle()
    await user.click(h.row('Math'))
    expect(
      within(h.row('Math')).getByRole('img', { name: 'Benchmark: First 100' })
    ).toBeInTheDocument()
    expect(screen.getByText('First 100 (100 h)', { exact: false })).toBeInTheDocument()
    await expectNoAxeViolations(h.container)
  })
})

describe('title Escape without a focus hand-off', () => {
  it('commits the next edit even though the cancelling Escape never blurred', async () => {
    const onCommit = vi.fn(() => Promise.resolve(true))
    render(<TitleInput label="Title" value="Old" onCommit={onCommit} />)
    const input = screen.getByTestId('node-title')
    act(() => input.focus())
    fireEvent.keyDown(input, { key: 'Escape' })
    fireEvent.change(input, { target: { value: 'New name' } })
    fireEvent.blur(input)
    await settle()
    expect(onCommit).toHaveBeenCalledWith('New name')
  })
})
