// LOG-02..08: Log page, manual entry, prior experience (PLAN 8.1).
import { describe, expect, it } from 'vitest'
import { fireEvent, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { RULES, type Rules } from '@shared/constants'
import { at } from '@shared/testing'
import type { Session } from '@shared/types'
import {
  createTestCore,
  expectNoAxeViolations,
  renderWithCore,
  settle,
  type TestCore
} from '@renderer/data/testing'
import { BaselineDialog } from './BaselineDialog'
import LogHost from './host'
import LogPage from './index'
import { ManualDialog } from './ManualDialog'

async function freshCore(now?: number): Promise<TestCore> {
  const core = createTestCore(now === undefined ? {} : { now })
  const r = await core.dispatch({ t: 'mastery.create', title: 'Piano', lang: 'en' })
  expect(r.ok).toBe(true)
  return core
}
const sessions = (core: TestCore): Session[] => core.store.toSaveData().sessions
const rulesOf = (w: number | null): Rules => ({
  ...RULES,
  credit: { manualWindowH: w, manualMaxH: 12 }
})
const utc = (): number => 0
const setField = (testId: string, value: string): void => {
  const el = screen.getByTestId(testId)
  fireEvent.change(el.matches('input') ? el : (el.querySelector('input') as HTMLElement), {
    target: { value }
  })
}

describe('LOG-02 manual entry', () => {
  it('saves a session through the host and has the test ids', async () => {
    const core = await freshCore()
    renderWithCore(
      <>
        <LogPage />
        <LogHost />
      </>,
      { core }
    )
    await userEvent.click(screen.getByTestId('manual-entry-open'))
    await userEvent.click(screen.getByTestId('manual-entry-save'))
    await waitFor(() => expect(sessions(core)).toHaveLength(1))
    const s = sessions(core)[0]
    expect(s.source).toBe('manual')
    expect(s.credit).toBe('full')
    expect(s.durationSec).toBe(1800)
    expect(screen.queryByTestId('manual-entry-dialog')).toBeNull()
    expect(screen.getByTestId(`log-badge-${s.id}`)).toHaveAttribute('href', '#/honest')
  })

  it('localizes OVERLAP, FUTURE, TOO_SHORT and TOO_LONG', async () => {
    const core = await freshCore()
    renderWithCore(<ManualDialog open onClose={() => undefined} offsetAt={utc} />, { core })
    const save = screen.getByTestId('manual-entry-save')
    await userEvent.click(save)
    await waitFor(() => expect(sessions(core)).toHaveLength(1))
    // the dialog closes on success only through onClose; the test keeps it open
    await userEvent.click(save)
    await waitFor(() =>
      expect(screen.getByTestId('entry-error')).toHaveTextContent(
        'That overlaps time you already logged.'
      )
    )
    setField('manual-entry-time', '13:00')
    await userEvent.click(save)
    await waitFor(() =>
      expect(screen.getByTestId('entry-error')).toHaveTextContent("That time hasn't happened yet.")
    )
    setField('manual-entry-time', '08:00')
    setField('manual-entry-duration', '0')
    await userEvent.click(save)
    await waitFor(() =>
      expect(screen.getByTestId('entry-error')).toHaveTextContent("That's too short to save.")
    )
    setField('manual-entry-duration', '13h')
    await userEvent.click(save)
    await waitFor(() =>
      expect(screen.getByTestId('entry-error')).toHaveTextContent(
        "That's longer than a single entry can be."
      )
    )
  })

  it('shows the zh-CN error text', async () => {
    const core = createTestCore({ lang: 'zh-CN' })
    await core.dispatch({ t: 'mastery.create', title: '钢琴', lang: 'zh-CN' })
    renderWithCore(<ManualDialog open onClose={() => undefined} offsetAt={utc} />, { core })
    setField('manual-entry-time', '13:00')
    await userEvent.click(screen.getByTestId('manual-entry-save'))
    await waitFor(() => expect(screen.getByTestId('entry-error')).toHaveTextContent('还没到呢'))
  })

  it('warns by RULES, with the hours as a parameter', async () => {
    const core = await freshCore()
    const view = renderWithCore(
      <ManualDialog open onClose={() => undefined} rules={rulesOf(24)} offsetAt={utc} />,
      {
        core
      }
    )
    expect(screen.queryByTestId('manual-entry-warning')).toBeNull()
    setField('manual-entry-date', '2026-03-08')
    expect(screen.getByTestId('manual-entry-warning')).toHaveTextContent(
      'ended more than 24 hours ago'
    )
    view.unmount()
    renderWithCore(
      <ManualDialog open onClose={() => undefined} rules={rulesOf(1)} offsetAt={utc} />,
      { core }
    )
    setField('manual-entry-time', '09:00')
    expect(screen.getByTestId('manual-entry-warning')).toHaveTextContent('more than 1 hour ago')
  })

  it('warns always for a timer-only rule and never when every entry counts', async () => {
    const core = await freshCore()
    const view = renderWithCore(
      <ManualDialog open onClose={() => undefined} rules={rulesOf(0)} offsetAt={utc} />,
      {
        core
      }
    )
    expect(screen.getByTestId('manual-entry-warning')).toHaveTextContent('progress only')
    view.unmount()
    renderWithCore(
      <ManualDialog open onClose={() => undefined} rules={rulesOf(null)} offsetAt={utc} />,
      { core }
    )
    setField('manual-entry-date', '2026-01-01')
    expect(screen.queryByTestId('manual-entry-warning')).toBeNull()
  })

  it('resolves a nonexistent spring-forward time forward with an explicit offset provider', async () => {
    const core = await freshCore(at('2026-03-09T12:00'))
    const newYork = (t: number): number => (t < Date.UTC(2026, 2, 8, 7, 0) ? -300 : -240)
    renderWithCore(<ManualDialog open onClose={() => undefined} offsetAt={newYork} />, { core })
    setField('manual-entry-date', '2026-03-08')
    setField('manual-entry-time', '02:30')
    await userEvent.click(screen.getByTestId('manual-entry-save'))
    await waitFor(() => expect(sessions(core)).toHaveLength(1))
    expect(sessions(core)[0].startedAt).toBe(Date.UTC(2026, 2, 8, 7, 30))
  })
})

describe('LOG-03 edit and delete', () => {
  async function withSession(): Promise<{ core: TestCore; id: string }> {
    const core = await freshCore()
    const goal =
      [...core.store.toSaveData().nodes].find((n) => n.parentId !== null) ??
      core.store.toSaveData().nodes[0]
    const r = await core.dispatch({
      t: 'session.addManual',
      nodeId: goal.id,
      startedAt: at('2026-03-10T11:00'),
      durationSec: 3600
    })
    expect(r.ok).toBe(true)
    return { core, id: sessions(core)[0].id }
  }

  it('deletes with Undo', async () => {
    const { core, id } = await withSession()
    renderWithCore(<LogPage />, { core })
    await userEvent.click(screen.getByTestId(`log-delete-${id}`))
    await waitFor(() => expect(screen.queryByTestId(`log-row-${id}`)).toBeNull())
    await userEvent.click(await screen.findByTestId('toast-undo'))
    await waitFor(() => expect(screen.getByTestId(`log-row-${id}`)).toBeInTheDocument())
  })

  it('edits the duration and note', async () => {
    const { core, id } = await withSession()
    renderWithCore(<LogPage />, { core })
    await userEvent.click(screen.getByTestId(`log-edit-${id}`))
    setField('manual-entry-duration', '20')
    await userEvent.type(screen.getByLabelText('Note'), 'scales')
    await userEvent.click(screen.getByTestId('manual-entry-save'))
    await waitFor(() => expect(sessions(core)[0].durationSec).toBe(1200))
    expect(sessions(core)[0].note).toBe('scales')
    expect(screen.queryByTestId('manual-entry-dialog')).toBeNull()
  })
})

describe('LOG-04 prior experience', () => {
  it('adds a baseline session and says it raises rank only', async () => {
    const core = await freshCore()
    renderWithCore(
      <>
        <LogPage />
        <LogHost />
      </>,
      { core }
    )
    await userEvent.click(screen.getByTestId('baseline-open'))
    expect(screen.getByTestId('baseline-caption')).toHaveTextContent(
      'They raise your rank and level, nothing else.'
    )
    setField('baseline-duration', '5')
    await userEvent.click(screen.getByTestId('baseline-save'))
    await waitFor(() => expect(sessions(core)).toHaveLength(1))
    const s = sessions(core)[0]
    expect(s.source).toBe('baseline')
    expect(s.durationSec).toBe(5 * 3600)
    expect(screen.getByTestId(`log-badge-${s.id}`)).toHaveAttribute('data-badge', 'progress')
  })

  it('shows TOO_LONG for more than a baseline can hold', async () => {
    const core = await freshCore()
    renderWithCore(<BaselineDialog open onClose={() => undefined} />, { core })
    setField('baseline-duration', '10001h')
    await userEvent.click(screen.getByTestId('baseline-save'))
    await waitFor(() => expect(screen.getByTestId('entry-error')).toBeInTheDocument())
  })
})

describe('LOG-05 accessibility', () => {
  it('has no axe violations on the page or with a dialog open', async () => {
    const core = await freshCore()
    await core.dispatch({
      t: 'session.addBaseline',
      nodeId: (core.store.toSaveData().nodes[1] ?? core.store.toSaveData().nodes[0]).id,
      durationSec: 3600
    })
    const view = renderWithCore(
      <>
        <LogPage />
        <LogHost />
      </>,
      { core }
    )
    await settle()
    await expectNoAxeViolations(view.container)
    await userEvent.click(screen.getByTestId('manual-entry-open'))
    await expectNoAxeViolations(screen.getByTestId('manual-entry-dialog'))
  })
})

describe('LOG cleanup regressions', () => {
  it('shows the logged time in the session own zone, and the reason as visible text', async () => {
    const core = await freshCore()
    const goal = core.store.toSaveData().nodes[1] ?? core.store.toSaveData().nodes[0]
    // 00:30 on 2026-03-10 in Shanghai (+480) is 16:30Z on 03-09: the date differs from the UTC date
    await core.dispatch({
      t: 'session.addManual',
      nodeId: goal.id,
      startedAt: Date.UTC(2026, 2, 9, 16, 30),
      durationSec: 1800
    })
    const s = core.store.toSaveData().sessions[0]
    s.tzOffsetMin = 480
    renderWithCore(<LogPage />, { core })
    await settle()
    const row = screen.getByTestId(`log-row-${s.id}`)
    expect(row).toHaveTextContent('00:30')
    const badge = screen.getByTestId(`log-badge-${s.id}`)
    expect(badge.getAttribute('aria-label')).not.toContain('..')
    expect(row.textContent).toContain(badge.getAttribute('title'))
    await userEvent.click(screen.getByTestId(`log-edit-${s.id}`))
    expect(screen.getByTestId<HTMLInputElement>('manual-entry-date').value).toBe('2026-03-10')
    expect(screen.getByTestId<HTMLInputElement>('manual-entry-time').value).toBe('00:30')
  })

  it('reads an edited start in the session stored zone and keeps that zone on save', async () => {
    const core = await freshCore()
    const goal = core.store.toSaveData().nodes[1] ?? core.store.toSaveData().nodes[0]
    await core.dispatch({
      t: 'session.addManual',
      nodeId: goal.id,
      startedAt: Date.UTC(2026, 2, 9, 16, 30),
      durationSec: 1800
    })
    const s = core.store.toSaveData().sessions[0]
    s.tzOffsetMin = 480 // stored zone +480, host zone differs
    renderWithCore(<LogPage />, { core })
    await settle()
    await userEvent.click(screen.getByTestId(`log-edit-${s.id}`))
    expect(screen.getByTestId<HTMLInputElement>('manual-entry-time').value).toBe('00:30')
    expect(screen.queryByTestId('manual-entry-zone-note')).toBeNull()
    setField('manual-entry-time', '00:00')
    await userEvent.click(screen.getByTestId('manual-entry-save'))
    await waitFor(() => expect(sessions(core)[0].startedAt).toBe(Date.UTC(2026, 2, 9, 16, 0)))
    expect(sessions(core)[0].tzOffsetMin).toBe(480)
    await settle()
    expect(screen.getByTestId(`log-row-${s.id}`)).toHaveTextContent('00:00')
  })

  it('says prior experience was updated, not added, when editing', async () => {
    const core = await freshCore()
    const goal = core.store.toSaveData().nodes[1] ?? core.store.toSaveData().nodes[0]
    await core.dispatch({ t: 'session.addBaseline', nodeId: goal.id, durationSec: 3600 })
    const s = core.store.toSaveData().sessions[0]
    // core gives no undo for an edit today; supply one so the toast message is observable
    const real = core.transport.invoke.bind(core.transport)
    core.transport.invoke = (async (ch: string, req: { t?: string }) => {
      const r = (await (real as (c: string, r: unknown) => Promise<unknown>)(ch, req)) as {
        ok: boolean
        value: object
      }
      if (r.ok && req.t === 'session.update') {
        return {
          ...r,
          value: { ...r.value, applied: { undo: { t: 'session.restore', id: s.id } } }
        }
      }
      return r
    }) as typeof core.transport.invoke
    renderWithCore(<LogPage />, { core })
    await userEvent.click(screen.getByTestId(`log-edit-${s.id}`))
    setField('baseline-duration', '5')
    await userEvent.click(screen.getByTestId('baseline-save'))
    await waitFor(() => expect(sessions(core)[0].durationSec).toBe(5 * 3600))
    expect(await screen.findByText('Prior experience updated.')).toBeInTheDocument()
  })
})
