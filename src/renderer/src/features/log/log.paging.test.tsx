// LOG-06 paging text and announcement; LOG-07 decorative trail and badge label (scr/log 2, 3, 5).
import { describe, expect, it } from 'vitest'
import { screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { at } from '@shared/testing'
import { createTestCore, renderWithCore, settle, type TestCore } from '@renderer/data/testing'
import LogPage from './index'

async function coreWith(count: number): Promise<TestCore> {
  const core = createTestCore({})
  await core.dispatch({ t: 'mastery.create', title: 'Piano', lang: 'en' })
  const nodes = core.store.toSaveData().nodes
  const goal = nodes.find((n) => n.parentId !== null) ?? nodes[0]
  const start = at('2020-01-01T10:00')
  for (let i = 0; i < count; i++) {
    const r = await core.dispatch({
      t: 'session.addManual',
      nodeId: goal.id,
      startedAt: start + i * 86_400_000,
      durationSec: 600
    })
    expect(r.ok).toBe(true)
  }
  return core
}

describe('LOG-06 paging', () => {
  it('shows the count, adds a page, announces politely and keeps the button', async () => {
    const core = await coreWith(205)
    renderWithCore(<LogPage />, { core })
    await settle()
    expect(screen.getByTestId('log-paging')).toHaveTextContent('Showing 200 of 205 sessions')
    const more = screen.getByTestId('log-more')
    more.focus()
    await userEvent.click(more)
    await waitFor(() =>
      expect(screen.getByTestId('log-paging')).toHaveTextContent('Showing 205 of 205 sessions')
    )
    expect(screen.getByTestId('live-polite')).toHaveTextContent('Showing 205 of 205 sessions')
    expect(screen.queryByTestId('log-more')).toBeNull()
  })

  it('uses the singular for one session and no paging line when empty', async () => {
    const one = await coreWith(1)
    const view = renderWithCore(<LogPage />, { core: one })
    await settle()
    expect(screen.getByTestId('log-paging')).toHaveTextContent('Showing 1 of 1 session')
    expect(screen.queryByTestId('log-more')).toBeNull()
    view.unmount()
    renderWithCore(<LogPage />, { core: await coreWith(0) })
    await settle()
    expect(screen.queryByTestId('log-paging')).toBeNull()
    expect(screen.getByTestId('log-empty')).toBeInTheDocument()
    expect(screen.getByTestId('log-empty').querySelector('[data-empty-icon]')).not.toBeNull()
  })
})

describe('LOG-07 trail and badge', () => {
  it('hides the trail from assistive tech and keeps the badge label clean', async () => {
    const core = await coreWith(2)
    renderWithCore(<LogPage />, { core })
    await settle()
    for (const trail of screen.getAllByTestId('log-trail')) {
      expect(trail).toHaveAttribute('aria-hidden', 'true')
      expect(trail).toBeEmptyDOMElement()
    }
    for (const badge of screen.getAllByTestId(/^log-badge-/)) {
      expect(badge).toHaveAttribute('href', '#/honest')
      expect(badge).toHaveAttribute('data-badge')
      expect(badge.getAttribute('aria-label')).not.toContain('..')
    }
  })
})

describe('LOG-03 focus after delete', () => {
  it('moves focus to the row that took the place, then to Add time when empty', async () => {
    const core = await coreWith(3)
    renderWithCore(<LogPage />, { core })
    await settle()
    const ids = (): string[] =>
      screen.getAllByTestId(/^log-badge-/).map((b) => b.dataset.testid ?? '')
    const [first, second, third] = ids()
    const del = (badge: string): HTMLElement =>
      screen.getByTestId(badge.replace('log-badge-', 'log-delete-'))
    await userEvent.click(del(second))
    await waitFor(() => expect(document.activeElement).toBe(screen.getByTestId(third)))
    await userEvent.click(del(third))
    await waitFor(() => expect(document.activeElement).toBe(screen.getByTestId(first)))
    await userEvent.click(del(first))
    await waitFor(() =>
      expect(document.activeElement).toBe(screen.getByTestId('manual-entry-open'))
    )
  })
})
