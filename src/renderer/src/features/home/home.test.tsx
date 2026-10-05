// HOM-01..05: Home on `homeView`, the Today's plan strip, the first-run redirect, zh-CN and axe.
import { act, fireEvent, screen, waitFor, within } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { RULES } from '@shared/constants'
import type { Id } from '@shared/types'
import { useIntent } from '@renderer/data'
import {
  createTestCore,
  expectNoAxeViolations,
  renderWithCore,
  settle,
  type TestCore
} from '@renderer/data/testing'
import HomePage from './index'
import HomeHeaderSlot from './header'

const TODAY = '2026-03-10'

beforeEach(() => {
  window.location.hash = '#/home'
})
afterEach(() => {
  window.location.hash = ''
})

function leafIds(core: TestCore): { a: Id; b: Id; archived: Id | null } {
  const nodes = [...core.store.state().nodes.values()].filter(
    (n) => n.parentId !== null && n.deletedAt === null
  )
  return { a: nodes[0]?.id ?? '', b: nodes[1]?.id ?? '', archived: nodes[2]?.id ?? null }
}

/** An empty world with one AI mastery and no plan blocks, first run done. */
async function planCore(lang: 'en' | 'zh-CN' = 'en'): Promise<TestCore> {
  const core = createTestCore({ lang })
  await core.dispatch({ t: 'mastery.create', title: 'AI', lang, templateId: 'ai' })
  await core.dispatch({ t: 'meta.mark', key: 'firstRunDone' })
  return core
}

async function addBlock(core: TestCore, nodeId: Id, startMin: number | null, plannedMin: number) {
  const r = await core.dispatch({
    t: 'plan.create',
    nodeId,
    day: TODAY,
    startMin,
    plannedMin
  })
  expect(r.ok).toBe(true)
  if (!r.ok) throw new Error('plan.create failed')
  const id = r.value.applied?.patch.planBlocks?.[0]?.id
  if (!id) throw new Error('no block id')
  return id
}

describe('HOM-01 home content', () => {
  it('shows the chain, pips, ring, Continue, a card per mastery and next achievements', () => {
    renderWithCore(<HomePage />, { demo: true })
    expect(screen.getByTestId('page-home')).toBeInTheDocument()
    expect(screen.getByTestId('home-chain')).toBeInTheDocument()
    expect(screen.getByTestId('home-ring')).toBeInTheDocument()
    expect(screen.getByTestId('mastery-card-demo-m1')).toBeInTheDocument()
    expect(screen.getByTestId('continue-start')).toBeEnabled()
    expect(screen.getAllByTestId('rest-pip')).toHaveLength(RULES.restTokens.cap)
    expect(screen.getByTestId('home-achievements')).toBeInTheDocument()
  })

  it('the header slot renders the chain badge with pips', () => {
    renderWithCore(<HomeHeaderSlot />, { demo: true })
    const badge = screen.getByTestId('chain-badge')
    expect(within(badge).getAllByTestId('rest-pip')).toHaveLength(RULES.restTokens.cap)
  })

  it('Continue starts the timer on the last node', async () => {
    const core = createTestCore({ demo: true })
    renderWithCore(<HomePage />, { core })
    fireEvent.click(screen.getByTestId('continue-start'))
    await waitFor(() => expect(core.transport.timer.view().kind).toBe('running'))
  })

  it('an empty profile that finished first run shows a Continue invitation on the first leaf', async () => {
    const core = createTestCore()
    await core.dispatch({ t: 'mastery.create', title: 'Piano', lang: 'en', templateId: 'music' })
    renderWithCore(<HomePage />, { core })
    expect(screen.getByTestId('continue-start')).toBeEnabled()
    expect(window.location.hash).toBe('#/home')
  })

  it('the at-risk hint is an invitation', async () => {
    const core = await planCore()
    const { a } = leafIds(core)
    for (const days of [1, 2, 3]) {
      await core.dispatch({
        t: 'session.addManual',
        nodeId: a,
        startedAt: core.clock.wallNow() - days * 86_400_000,
        durationSec: 3600
      })
    }
    renderWithCore(<HomePage />, { core })
    expect(screen.getByTestId('at-risk-hint')).toHaveTextContent(
      'Practise 15 minutes today and the flame stays lit'
    )
  })
})

describe('HOM-02 first-run redirect', () => {
  it('goes to onboarding when no mastery exists and firstRunDone is unset', async () => {
    renderWithCore(<HomePage />)
    await waitFor(() => expect(window.location.hash).toBe('#/onboarding'))
  })

  it('stays on Home once firstRunDone is marked', async () => {
    const core = createTestCore()
    await core.dispatch({ t: 'meta.mark', key: 'firstRunDone' })
    renderWithCore(<HomePage />, { core })
    expect(window.location.hash).toBe('#/home')
    expect(screen.getByTestId('home-continue')).toBeInTheDocument()
    expect(screen.queryByTestId('home-masteries')).toBeNull()
  })
})

describe("HOM-03 Today's plan strip", () => {
  it('shows the invitation when the day has no blocks and opens the editor intent', async () => {
    const core = await planCore()
    const seen: unknown[] = []
    function Spy(): null {
      useIntent('planEditor', (p) => seen.push(p))
      return null
    }
    renderWithCore(
      <>
        <Spy />
        <HomePage />
      </>,
      { core }
    )
    const strip = screen.getByTestId('today-plan')
    expect(within(strip).getByTestId('plan-empty')).toHaveTextContent(
      'Nothing planned today. Add a block if it helps.'
    )
    fireEvent.click(screen.getByTestId('plan-add'))
    expect(seen).toEqual([{ day: TODAY }])
  })

  it('lists blocks in start order, checks one off, starts the timer and follows it', async () => {
    const core = await planCore()
    const { a, b } = leafIds(core)
    const late = await addBlock(core, a, 14 * 60, 30)
    const early = await addBlock(core, b, 9 * 60, 20)
    renderWithCore(<HomePage />, { core })
    const strip = screen.getByTestId('today-plan')
    const rows = within(strip).getAllByTestId(/^plan-block-/)
    expect(rows.map((r) => r.getAttribute('data-testid'))).toEqual([
      `plan-block-${early}`,
      `plan-block-${late}`
    ])
    expect(within(rows[0]).getByText('Planned')).toBeInTheDocument()

    // check off the early one
    fireEvent.click(screen.getByTestId(`plan-done-${early}`))
    await waitFor(() =>
      expect(screen.getByTestId(`plan-status-${early}`)).toHaveTextContent('Done')
    )

    // start the timer on the late block's node; its bar follows the running timer
    const bar = (): number =>
      Number(
        within(screen.getByTestId(`plan-block-${late}`))
          .getByRole('progressbar')
          .getAttribute('aria-valuenow')
      )
    expect(bar()).toBe(0)
    fireEvent.click(screen.getByTestId(`plan-start-${late}`))
    await waitFor(() => expect(core.transport.timer.view().kind).toBe('running'))
    for (let i = 0; i < 90; i++) {
      await settle(() => {
        core.clock.advance(1000)
        core.transport.tick()
      })
    }
    await waitFor(() => expect(bar()).toBeGreaterThan(0))
    expect(screen.getByTestId(`plan-status-${late}`)).toHaveTextContent('In progress')
    expect(bar()).toBeLessThan(1)
  })

  it('shows the done line when all blocks are met', async () => {
    const core = await planCore()
    const { a } = leafIds(core)
    const id = await addBlock(core, a, null, 15)
    renderWithCore(<HomePage />, { core })
    fireEvent.click(screen.getByTestId(`plan-done-${id}`))
    await waitFor(() => expect(screen.getByTestId('plan-all-done')).toBeInTheDocument())
  })

  it('disables Start for an archived node with a reason', async () => {
    const core = await planCore()
    const { a } = leafIds(core)
    const id = await addBlock(core, a, null, 15)
    await core.dispatch({ t: 'node.archive', id: a, archived: true })
    renderWithCore(<HomePage />, { core })
    const start = screen.getByTestId(`plan-start-${id}`)
    expect(start).toBeDisabled()
    expect(start).toHaveAccessibleDescription(/archived/i)
  })
})

describe('HOM-04 zh-CN and axe', () => {
  it('card and progress-bar labels come from interpolated keys (no glued punctuation)', () => {
    renderWithCore(<HomePage />, { demo: true, lang: 'zh-CN' })
    const card = screen.getByTestId('mastery-card-demo-m1')
    const cardLabel = card.getAttribute('aria-label') ?? ''
    expect(cardLabel).toMatch(/^打开.+：.+，.+$/)
    expect(cardLabel).not.toMatch(/: |, |\{\{/)
    const bars = within(screen.getByTestId('home-achievements')).getAllByRole('progressbar')
    expect(bars.length).toBeGreaterThan(0)
    for (const bar of bars) {
      const label = bar.getAttribute('aria-label') ?? ''
      expect(label).toMatch(/^.+：已完成 .+$/)
      expect(label).not.toMatch(/: |, |\{\{/)
    }
  })

  it('renders zh-CN without raw keys', async () => {
    const core = await planCore('zh-CN')
    const { a } = leafIds(core)
    await addBlock(core, a, 600, 20)
    const { container } = renderWithCore(<HomePage />, { core, lang: 'zh-CN' })
    expect(container.textContent ?? '').not.toMatch(/\bhome\.[a-z]/i)
    expect(screen.getByText('今日计划')).toBeInTheDocument()
    expect(screen.getByText('已计划')).toBeInTheDocument()
  })

  it('has no axe violations (demo with a block)', async () => {
    const core = createTestCore({ demo: true })
    const { a } = leafIds(core)
    await addBlock(core, a, 600, 20)
    const { container } = renderWithCore(<HomePage />, { core })
    await act(() => Promise.resolve())
    await expectNoAxeViolations(container)
  })
})
