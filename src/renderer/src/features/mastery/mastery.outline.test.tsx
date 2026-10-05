import { act, fireEvent, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import { expectNoAxeViolations, settle } from '@renderer/data/testing'
import { setupWorkspace } from './testkit'

const childrenOf = (h: Awaited<ReturnType<typeof setupWorkspace>>, parent: string): string[] =>
  h
    .nodes()
    .filter((n) => n.parentId === h.node(parent).id)
    .sort((a, b) => a.sortKey - b.sortKey)
    .map((n) => n.title)

describe('MST-01 outline editing', () => {
  it('adds a sub-goal under the selected node and focuses its title', async () => {
    const user = userEvent.setup()
    const h = await setupWorkspace()
    await user.click(h.row('Math'))
    await user.click(screen.getByTestId('node-add'))
    await settle()
    expect(childrenOf(h, 'Math')).toContain('New goal')
    expect(screen.getByTestId('node-title')).toHaveFocus()
    expect(screen.getByTestId('node-title')).toHaveValue('New goal')
  })

  it('renames on Enter and ignores Enter while an IME composes', async () => {
    const user = userEvent.setup()
    const h = await setupWorkspace()
    const math = h.row('Math')
    await user.click(math)
    fireEvent.keyDown(math, { key: 'Enter' })
    const input = screen.getByTestId('node-title')
    expect(input).toHaveFocus()
    fireEvent.change(input, { target: { value: '数学基础' } })
    fireEvent.keyDown(input, { key: 'Enter', isComposing: true })
    fireEvent.keyDown(input, { key: 'Enter', keyCode: 229 })
    await settle()
    expect(h.nodes().some((n) => n.title === '数学基础')).toBe(false)
    fireEvent.keyDown(input, { key: 'Enter' })
    await settle()
    expect(h.nodes().some((n) => n.title === '数学基础')).toBe(true)
    expect(screen.getByTestId(`node-row-${h.node('数学基础').id}`)).toHaveFocus()
  })

  it('retargets with 1h30 and reads 1000 as hours under the AI root', async () => {
    const user = userEvent.setup()
    const h = await setupWorkspace()
    await user.click(h.row('Linear algebra'))
    let field = within(screen.getByTestId('node-target'))
    await user.clear(field.getByTestId('duration-input'))
    await user.type(field.getByTestId('duration-input'), '1h30{Enter}')
    await settle()
    expect(h.node('Linear algebra').targetMin).toBe(90)

    await user.click(h.row('Applied projects'))
    field = within(screen.getByTestId('node-target'))
    expect(field.getByTestId('duration-unit')).toHaveValue('h')
    await user.clear(field.getByTestId('duration-input'))
    await user.type(field.getByTestId('duration-input'), '1000')
    await user.click(screen.getByTestId('node-target-save'))
    await settle()
    expect(h.node('Applied projects').targetMin).toBe(60_000)
  })

  it('shows the CHILD_EXCEEDS_PARENT message when a target is too big', async () => {
    const user = userEvent.setup()
    const h = await setupWorkspace()
    await user.click(h.row('Linear algebra'))
    await user.click(h.row('Linear algebra'))
    fireEvent.keyDown(h.row('Linear algebra'), { key: 'ArrowRight' })
    await settle()
    await user.click(h.row('Chapter 3 exercises'))
    const field = within(screen.getByTestId('node-target'))
    await user.clear(field.getByTestId('duration-input'))
    await user.type(field.getByTestId('duration-input'), '300h{Enter}')
    await settle()
    expect(screen.getByTestId('toast')).toHaveTextContent(
      "A goal can't be bigger than the goal it sits under."
    )
    expect(h.node('Chapter 3 exercises').targetMin).toBe(90)
  })

  it('reorders with Alt+Down and Alt+Up and keeps focus', async () => {
    const h = await setupWorkspace()
    const math = h.row('Math')
    act(() => math.focus())
    fireEvent.keyDown(math, { key: 'ArrowDown', altKey: true })
    await settle()
    expect(childrenOf(h, 'AI').slice(0, 2)).toEqual(['Computer Science', 'Math'])
    expect(h.row('Math')).toHaveFocus()
    fireEvent.keyDown(h.row('Math'), { key: 'ArrowUp', altKey: true })
    await settle()
    expect(childrenOf(h, 'AI').slice(0, 2)).toEqual(['Math', 'Computer Science'])
  })

  it('archives and unarchives; an archived node cannot start a timer or be scheduled', async () => {
    const user = userEvent.setup()
    const h = await setupWorkspace()
    await user.click(h.row('Math'))
    expect(screen.getByTestId('schedule-this')).toBeInTheDocument()
    await user.click(screen.getByTestId('node-archive'))
    await settle()
    expect(h.node('Math').archivedAt).not.toBeNull()
    expect(screen.getByTestId('node-archive')).toHaveTextContent('Unarchive')
    expect(screen.getByTestId('node-start-timer')).toBeDisabled()
    expect(screen.queryByTestId('schedule-this')).toBeNull()
    await user.click(screen.getByTestId('node-archive'))
    await settle()
    expect(h.node('Math').archivedAt).toBeNull()
  })

  it('marks a goal done and saves a note and a colour', async () => {
    const user = userEvent.setup()
    const h = await setupWorkspace()
    await user.click(h.row('Math'))
    await user.click(screen.getByTestId('node-done'))
    await user.click(screen.getByTestId('node-color-2'))
    fireEvent.change(screen.getByTestId('node-note'), { target: { value: 'start with proofs' } })
    fireEvent.blur(screen.getByTestId('node-note'))
    await settle()
    const n = h.node('Math')
    expect(n.doneAt).not.toBeNull()
    expect(n.color).toBe('#56b4e9')
    expect(n.note).toBe('start with proofs')
  })

  it('edits the mastery title and why on the root', async () => {
    const user = userEvent.setup()
    const h = await setupWorkspace()
    await user.click(h.row('AI'))
    expect(screen.getByTestId('node-target-fixed')).toBeInTheDocument()
    const title = screen.getByTestId('node-title')
    await user.clear(title)
    await user.type(title, 'Deep learning{Enter}')
    fireEvent.change(screen.getByTestId('node-note'), { target: { value: 'because' } })
    fireEvent.blur(screen.getByTestId('node-note'))
    await settle()
    expect(h.node('Deep learning').note).toBe('because')
    expect(screen.getByTestId('mastery-title')).toHaveTextContent('Deep learning')
  })

  it('has no axe violations', async () => {
    const h = await setupWorkspace()
    await expectNoAxeViolations(h.container)
  })
})
