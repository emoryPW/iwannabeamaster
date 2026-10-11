// QRW-01: the HOM-03, HOM-04 and PLN-UI-03..06 assertions replayed against QuestRow.
import { describe, expect, it, vi } from 'vitest'
import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { expectNoAxeViolations } from '@renderer/data/testing'
import type { PlanRowView, PlanStatus } from '@shared/views'
import { QuestRow, type QuestRowLabels } from './QuestRow'

const WORDS: Record<PlanStatus, string> = {
  planned: 'Planned',
  inProgress: 'In progress',
  done: 'Done',
  notDone: 'Not done'
}

const mk = (over: Partial<PlanRowView> = {}): PlanRowView => ({
  id: 'b1',
  nodeId: 'n1',
  day: '2026-03-10',
  path: ['AI', 'Maths'],
  startMin: 600,
  plannedMin: 30,
  allocatedSec: 900,
  fraction: 0.5,
  met: false,
  checked: false,
  status: 'planned',
  overlaps: [],
  nodeArchived: false,
  batchId: null,
  note: '',
  ...over
})

const labels = (row: PlanRowView): QuestRowLabels => ({
  anyTime: 'Any time',
  planned: '30 min',
  logged: 'Logged 15 min of 30 min',
  status: WORDS[row.status],
  overlap: 'Overlaps another block',
  progress: `Progress of ${row.path.join(' › ')}`,
  start: 'Start',
  startName: 'Start timer',
  done: 'Done',
  doneName: row.checked ? 'Mark not done' : 'Mark done',
  move: 'Move to today',
  moveLabel: 'Move to today: AI',
  edit: 'Edit',
  editLabel: 'Edit: AI',
  delete: 'Delete',
  deleteLabel: 'Delete: AI',
  archived: 'This goal is archived. Restore it to start a timer.',
  series: 'Part of a repeating series'
})

const show = (row: PlanRowView, variant: 'compact' | 'page', extra = {}) =>
  render(
    <ul>
      <QuestRow row={row} variant={variant} labels={labels(row)} {...extra} />
    </ul>
  )

describe.each(['compact', 'page'] as const)('QRW-01 QuestRow %s', (variant) => {
  it.each(Object.keys(WORDS) as PlanStatus[])('shows the %s word and one progressbar', (s) => {
    const row = mk({ status: s, checked: s === 'done' })
    show(row, variant)
    expect(screen.getByTestId('plan-block-b1')).toHaveAttribute('data-status', s)
    expect(screen.getByTestId('plan-status-b1')).toHaveTextContent(WORDS[s])
    expect(screen.getAllByRole('progressbar')).toHaveLength(1)
    expect(screen.getByTestId('plan-time-b1')).toHaveTextContent('10:00')
    expect(screen.getByTestId('plan-logged-b1')).toHaveTextContent('Logged 15 min of 30 min')
  })

  it('disables Start for an archived goal with a reason', () => {
    show(mk({ nodeArchived: true }), variant)
    const start = screen.getByTestId('plan-start-b1')
    expect(start).toBeDisabled()
    expect(start).toHaveAccessibleDescription(/archived/i)
  })

  it('done is aria-pressed and calls back', async () => {
    const onToggleDone = vi.fn()
    const onStart = vi.fn()
    show(mk({ checked: true, status: 'done' }), variant, { onToggleDone, onStart })
    const done = screen.getByTestId('plan-done-b1')
    expect(done).toHaveAttribute('aria-pressed', 'true')
    await userEvent.setup().click(done)
    await userEvent.setup().click(screen.getByTestId('plan-start-b1'))
    expect(onToggleDone).toHaveBeenCalledOnce()
    expect(onStart).toHaveBeenCalledOnce()
  })

  it('shows the overlap badge', () => {
    show(mk({ overlaps: ['x'] }), variant)
    expect(screen.getByTestId('plan-overlap-b1')).toHaveTextContent('Overlaps')
  })

  it('read-only disables every action', () => {
    show(mk({ status: 'notDone' }), variant, { readonly: true })
    for (const b of within(screen.getByTestId('plan-block-b1')).getAllByRole('button'))
      expect(b).toBeDisabled()
  })

  it('is axe clean', async () => {
    const { container } = show(mk(), variant)
    await expectNoAxeViolations(container)
  })
})

describe('QRW-01 page-only actions', () => {
  it('page has move (not done), edit and delete; compact has none', async () => {
    const onMove = vi.fn()
    const onEdit = vi.fn()
    const onDelete = vi.fn()
    const row = mk({ status: 'notDone' })
    const { unmount } = show(row, 'page', { onMove, onEdit, onDelete, canStart: false })
    const user = userEvent.setup()
    await user.click(screen.getByTestId('plan-move-b1'))
    await user.click(screen.getByTestId('plan-edit-b1'))
    await user.click(screen.getByTestId('plan-delete-b1'))
    expect([onMove, onEdit, onDelete].every((f) => f.mock.calls.length === 1)).toBe(true)
    expect(screen.queryByTestId('plan-start-b1')).toBeNull()
    unmount()
    show(row, 'compact')
    for (const k of ['move', 'edit', 'delete'])
      expect(screen.queryByTestId(`plan-${k}-b1`)).toBeNull()
  })

  it('marks a series block', () => {
    show(mk({ batchId: 's1' }), 'page')
    expect(screen.getByLabelText('Part of a repeating series')).toBeInTheDocument()
  })
})

describe('QRW-01 more states', () => {
  it('page planned row has no plan-move', () => {
    show(mk(), 'page')
    expect(screen.queryByTestId('plan-move-b1')).toBeNull()
  })

  it('compact Start shows the word and has its own accessible name', () => {
    show(mk(), 'compact')
    const start = screen.getByTestId('plan-start-b1')
    expect(start).toHaveTextContent('Start')
    expect(start).toHaveAccessibleName('Start timer')
    expect(screen.getByTestId('plan-done-b1')).toHaveAccessibleName('Mark done')
  })

  it('compact archived reason is sr-only yet still the description', () => {
    show(mk({ nodeArchived: true }), 'compact')
    const reason = document.getElementById('plan-reason-b1')
    expect(reason).toHaveClass('sr-only')
    expect(screen.getByTestId('plan-start-b1')).toHaveAccessibleDescription(/archived/i)
  })

  it('note shows in page only', () => {
    const row = mk({ note: 'Bring the book' })
    const { unmount } = show(row, 'page')
    expect(screen.getByText('Bring the book')).toBeInTheDocument()
    unmount()
    show(row, 'compact')
    expect(screen.queryByText('Bring the book')).toBeNull()
  })

  it.each(['compact', 'page'] as const)(
    '%s archived overlap series row is axe clean',
    async (v) => {
      const { container } = show(
        mk({ nodeArchived: true, overlaps: ['x'], batchId: 's1', note: 'n' }),
        v
      )
      await expectNoAxeViolations(container)
    }
  )
})

describe('QRW-02 compact structure', () => {
  it('has one status line, one path line and one meter line, with Start and Done on the right', () => {
    show(mk({ batchId: 's1' }), 'compact')
    const row = screen.getByTestId('plan-block-b1')
    const text = row.querySelector('.pq-qr-text') as HTMLElement
    expect(text.children).toHaveLength(3)
    const [l1, l2, l3] = Array.from(text.children) as HTMLElement[]
    expect(l1).toHaveClass('pq-qr-l1')
    for (const id of ['plan-status-b1', 'plan-time-b1']) {
      expect(within(l1).getByTestId(id)).toBeInTheDocument()
    }
    expect(l1).toHaveTextContent('30 min')
    expect(l2.querySelector('.pq-qr-path')).toHaveAttribute('title', 'AI › Maths')
    expect(l3).toHaveClass('pq-qr-meter')
    expect(within(l3).getByRole('progressbar')).toBeInTheDocument()
    expect(within(l3).getByTestId('plan-logged-b1')).toBeInTheDocument()
    const side = row.querySelector('.pq-qr-side') as HTMLElement
    expect(within(side).getByTestId('plan-start-b1')).toBeInTheDocument()
    expect(within(side).getByTestId('plan-done-b1')).toBeInTheDocument()
    expect(within(row).queryByTestId('plan-edit-b1')).toBeNull()
  })
})

describe('G-33 short planned text keeps the full sentence for screen readers', () => {
  it.each(['compact', 'page'] as const)(
    '%s row: sr-only full sentence, short text hidden',
    (variant) => {
      const row = mk()
      render(
        <ul>
          <QuestRow
            row={row}
            variant={variant}
            labels={{ ...labels(row), plannedTitle: '30 min planned' }}
          />
        </ul>
      )
      const el = screen.getByTestId('plan-block-b1').querySelector('.pq-qr-planned') as HTMLElement
      expect(el.querySelector('.sr-only')).toHaveTextContent('30 min planned')
      expect(el.querySelector('[aria-hidden="true"]')).toHaveTextContent('30 min')
    }
  )
})
