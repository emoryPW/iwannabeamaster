import { screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import {
  createTestCore,
  expectNoAxeViolations,
  renderWithCore,
  settle
} from '@renderer/data/testing'
import { MasteryWorkspace } from './Workspace'
import { createAi, setupWorkspace } from './testkit'

function renderDemo(id: string): void {
  const core = createTestCore({ demo: true, now: Date.parse('2026-10-05T14:20:00Z') })
  renderWithCore(<MasteryWorkspace id={id} />, { core })
}

describe('MSH-01 sheet numbers', () => {
  it('prints level, hours, credited and bars from exact seconds', async () => {
    renderDemo('demo-m1')
    await settle()
    expect(screen.getByTestId('mastery-title')).toHaveTextContent('Artificial Intelligence')
    expect(screen.getByTestId('mastery-hours')).toHaveTextContent('273.0 h of 10,000 h')
    expect(screen.getByTestId('sheet-level')).toHaveTextContent('Lv 16')
    expect(screen.getByTestId('mastery-sheet')).toHaveTextContent('234.5 h count for Steam.')
    const pct = (id: string): HTMLElement =>
      within(screen.getByTestId(id)).getByText(/%$/, { selector: 'span' })
    expect(pct('sheet-bar-level')).toHaveTextContent('51.6%')
    expect(pct('sheet-bar-rank')).toHaveTextContent('9.2%')
    expect(pct('sheet-bar-master')).toHaveTextContent('2.7%')
    expect(screen.getByText('= 11.4 days of nonstop practice')).toBeInTheDocument()
    expect(screen.getByTestId('mastery-rank')).toHaveTextContent('Practitioner')
    expect(
      screen.getByRole('progressbar', { name: /^Level 16 to 17: 51\.6% \(/ })
    ).toBeInTheDocument()
  })
})

describe('MSH-02 skills', () => {
  it('lists the top-level goals with levels and a total of 38', async () => {
    renderDemo('demo-m1')
    await settle()
    expect(screen.getByTestId('skills-total')).toHaveTextContent('38')
    const math = screen.getByRole('button', { name: 'Select Math in the goal tree' })
    expect(within(math).getByText('Lv 7')).toBeInTheDocument()
    expect(within(math).getByText('51.7 h', { selector: 'span' })).toBeInTheDocument()
    expect(within(math).getByText('Math', { selector: 'b' })).toBeInTheDocument()
    expect(within(screen.getByTestId('skills-window')).getAllByRole('button')).toHaveLength(6)
  })
})

describe('MSH-03 skill rows', () => {
  it('rove with the arrow keys and Enter selects the node in the Outline', async () => {
    const user = userEvent.setup()
    const h = await setupWorkspace()
    await user.click(screen.getByRole('tab', { name: 'Graph' }))
    const kids = h
      .nodes()
      .filter((n) => n.parentId === h.rootId)
      .sort((a, b) => a.sortKey - b.sortKey)
    const first = screen.getByTestId(`skill-row-${kids[0]?.id}`)
    const second = screen.getByTestId(`skill-row-${kids[1]?.id}`)
    expect(first).toHaveAttribute('tabindex', '0')
    expect(second).toHaveAttribute('tabindex', '-1')
    first.focus()
    await user.keyboard('{ArrowDown}')
    expect(second).toHaveFocus()
    expect(second).toHaveAttribute('tabindex', '0')
    await user.keyboard('{End}')
    const last = screen.getByTestId(`skill-row-${kids[kids.length - 1]?.id}`)
    expect(last).toHaveFocus()
    await user.keyboard('{Home}')
    expect(first).toHaveFocus()
    await user.keyboard('{ArrowDown}{Enter}')
    await settle()
    expect(screen.getByRole('tab', { name: 'Outline' })).toHaveAttribute('aria-selected', 'true')
    expect(screen.getByTestId(`node-row-${kids[1]?.id}`)).toHaveFocus()
    expect(screen.getByTestId('node-title')).toHaveValue(kids[1]?.title ?? '')
  })
})

describe('MSH-04 states', () => {
  it('shows the archived sentence and hides the rank bar at Master', async () => {
    const core = createTestCore()
    const rootId = await createAi(core)
    await core.dispatch({ t: 'node.archive', id: rootId, archived: true })
    renderWithCore(<MasteryWorkspace id={rootId} />, { core })
    await settle()
    expect(screen.getByText('Archived. The hours still count; no new timers.')).toBeInTheDocument()
    expect(screen.queryByText(/nonstop practice/)).toBeNull()
  })

  it('a new mastery reads Lv 0, empty bars and eight skill rows', async () => {
    const h = await setupWorkspace()
    expect(screen.getByTestId('sheet-level')).toHaveTextContent('Lv 0')
    expect(screen.getByTestId('mastery-hours')).toHaveTextContent('0.0 h of 10,000 h')
    expect(screen.getByTestId('mastery-sheet')).toHaveTextContent('0.0 h count for Steam.')
    expect(screen.getByTestId('skills-total')).toHaveTextContent('0')
    expect(screen.getByTestId('sheet-bar-rank')).toBeInTheDocument()
    expect(within(screen.getByTestId('skills-window')).getAllByRole('button')).toHaveLength(
      h.nodes().filter((n) => n.parentId === h.rootId).length
    )
    await expectNoAxeViolations(h.container)
  })

  it('a blank mastery shows the skills empty state', async () => {
    const core = createTestCore()
    const r = await core.dispatch({ t: 'mastery.create', title: 'Blank', lang: 'en' })
    if (!r.ok) throw new Error(r.code)
    const root = r.value.applied?.patch.nodes?.find((n) => n.parentId === null)
    renderWithCore(<MasteryWorkspace id={root?.id ?? ''} />, { core })
    await settle()
    expect(screen.getByTestId('skills-empty')).toHaveTextContent(
      'Add a sub-goal and it shows up here as a skill.'
    )
  })
})

describe('MSH-05 layout', () => {
  it('lays the four windows in slot regions', async () => {
    const h = await setupWorkspace()
    const page = screen.getByTestId('page-mastery')
    for (const slot of ['mastery-sheet', 'mastery-skills', 'mastery-tree', 'mastery-edit']) {
      expect(page.querySelector(`[data-slot="${slot}"]`)).not.toBeNull()
    }
    expect(screen.getByTestId('node-panel')).toBeInTheDocument()
    expect(screen.getByRole('heading', { level: 2 })).toHaveTextContent('AI')
    h.unmount()
  })
})

describe('MSH-G19 fold the sheet', () => {
  it('folds the sheet and Skills into one line and back, with aria-expanded', async () => {
    renderDemo('demo-m1')
    await settle()
    const user = userEvent.setup()
    const toggle = screen.getByTestId('sheet-toggle')
    expect(toggle).toHaveAttribute('aria-expanded', 'true')
    toggle.focus()
    await user.keyboard('{Enter}')
    expect(screen.getByTestId('sheet-toggle')).toHaveAttribute('aria-expanded', 'false')
    expect(screen.queryByTestId('skills-window')).toBeNull()
    expect(screen.getByTestId('sheet-summary')).toHaveTextContent(
      'Artificial Intelligence: Practitioner, Lv 16, 273.0 h of 10,000 h. Skill total 38.'
    )
    expect(screen.getByTestId('node-row-demo-m1')).toBeInTheDocument()
    await user.click(screen.getByTestId('sheet-toggle'))
    expect(screen.getByTestId('sheet-toggle')).toHaveAttribute('aria-expanded', 'true')
    expect(screen.getByTestId('skills-window')).toBeInTheDocument()
  })
})
