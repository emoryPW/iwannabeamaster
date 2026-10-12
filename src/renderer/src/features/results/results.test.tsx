// RES-01..04: the Results screen (before and after, plan line, beats, empty state, axe).
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { act, cleanup, screen, within } from '@testing-library/react'
import { planCelebration } from '@core/celebration'
import { createTestCore, expectNoAxeViolations, renderWithCore } from '@renderer/data/testing'
import { setResultsSession } from '../celebrations/session'
import { makeSummary } from '../celebrations/testkit'
import ResultsPage from './index'

const plan = {
  day: '2026-03-10',
  blocks: 3,
  metBefore: 1,
  metAfter: 2,
  plannedSec: 5400,
  doneBeforeSec: 1800,
  doneAfterSec: 3600
}

function show(over: Parameters<typeof makeSummary>[0] = {}, withBeat = false) {
  const beats = withBeat
    ? planCelebration([{ t: 'DailyTargetMet', day: '2026-03-10' }], {
        reduceMotion: false,
        quiet: false
      })
    : []
  act(() => setResultsSession({ summary: makeSummary(over), beats }))
}

beforeEach(() => setResultsSession(null))
afterEach(cleanup)

describe('RES-01 content', () => {
  it('shows minutes added, before and after, the day ring and the chain change', () => {
    show({ rank: { before: 1, after: 2 } })
    renderWithCore(<ResultsPage />)
    expect(screen.getByTestId('results-screen')).toBeInTheDocument()
    expect(screen.getByTestId('results-line')).toHaveTextContent(
      'Nice. 47 min closer to ten thousand hours.'
    )
    const path = screen.getByTestId('results-path-n1')
    expect(path).toHaveTextContent('1 h to 1 h 47 min')
    expect(within(path).getByRole('progressbar')).toHaveAttribute('aria-valuenow', String(6420))
    expect(screen.getByRole('img', { name: '57 min of 30 min' })).toBeInTheDocument()
    expect(screen.getByTestId('results-chain')).toHaveTextContent('Chain: day 3 to day 4')
    expect(screen.getByTestId('results-rank')).toHaveTextContent('Learner')
  })

  it('says progress only for an uncredited session', () => {
    show({ creditedSec: 0 })
    renderWithCore(<ResultsPage />)
    expect(screen.getByText(/Progress only:/)).toBeInTheDocument()
    expect(screen.getByText('Progress only')).toBeInTheDocument()
  })
})

describe('RES-02 plan line', () => {
  it('reads "Today\'s plan" for today and is absent without blocks', () => {
    show({ plan })
    const first = renderWithCore(<ResultsPage />)
    expect(screen.getByTestId('results-plan')).toHaveTextContent("Today's plan: 2 of 3 blocks done")
    first.unmount()
    show({ plan: null })
    renderWithCore(<ResultsPage />)
    expect(screen.queryByTestId('results-plan')).toBeNull()
  })

  it('reads "Plan for <date>" for another day', () => {
    show({ plan: { ...plan, day: '2026-03-09' } })
    renderWithCore(<ResultsPage />)
    expect(screen.getByTestId('results-plan')).toHaveTextContent(
      'Plan for Mar 9, 2026: 2 of 3 blocks done'
    )
  })

  it('speaks zh-CN', () => {
    show({ plan })
    renderWithCore(<ResultsPage />, { lang: 'zh-CN' })
    expect(screen.getByTestId('results-plan')).toHaveTextContent('今日计划：已完成 2 / 3 个计划块')
    expect(screen.getByTestId('results-line')).toHaveTextContent('不错。离一万小时又近了 47 分钟。')
  })
})

describe('RES-03 queued beats and empty state', () => {
  it('lists the beats that came with the change', () => {
    show({}, true)
    renderWithCore(<ResultsPage />)
    expect(screen.getByTestId('results-moment')).toHaveTextContent('Daily target reached')
  })

  it('shows an empty state before any session', () => {
    renderWithCore(<ResultsPage />)
    expect(screen.getByTestId('results-screen')).toHaveTextContent('Nothing to show yet')
    expect(screen.getByTestId('results-screen').querySelector('[data-empty-icon]')).not.toBeNull()
  })
})

describe('RES-04 accessibility', () => {
  it('has no axe violations', async () => {
    show({ plan }, true)
    const { container } = renderWithCore(<ResultsPage />, { core: createTestCore() })
    await expectNoAxeViolations(container)
  })
})
